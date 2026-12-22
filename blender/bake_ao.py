"""Bake ambient occlusion into assets/engine.glb (run after build_engine.py).

For every vertex of the Blender castings, rays are cast over the hemisphere
above the surface. The share that escapes without hitting another part of the
engine is stored as one byte per vertex. Crevices, the joins between castings
and the gaps under the manifolds come out darker; open faces stay at 1.

The bytes go in their own accessor (one per primitive), named in the
primitive's extras as "ao". src/castings.js reads it and the trainer's
material uses it to darken indirect light in those spots. No textures or UV
maps are needed and the file grows by about 75 KB.

Run from the repo root with Python 3 where `pip install bpy numpy` works:
  python blender/bake_ao.py                       (assets/engine.glb)
  python blender/bake_ao.py assets/internals.glb --each
It reads and rewrites the file in place. Running it twice is safe:
an older AO bake in the file is dropped first.
"""
import json, math, os, struct, sys
import numpy as np
import bpy  # noqa: F401  (loads mathutils when bpy runs as a Python module)
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
GLB = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith(".glb") else os.path.join(ROOT, "assets", "engine.glb")
RAYS = 48        # directions per vertex
REACH = 0.07     # metres; anything further away does not shade
EPS = 0.0006     # start rays just off the surface

data = open(GLB, "rb").read()
jlen = struct.unpack("<I", data[12:16])[0]
gj = json.loads(data[20:20 + jlen])
bstart = 20 + jlen + 8
blen = struct.unpack("<I", data[20 + jlen:24 + jlen])[0]
binbuf = bytearray(data[bstart:bstart + blen])

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read(ai):
    a = gj["accessors"][ai]
    bv = gj["bufferViews"][a["bufferView"]]
    dt = np.dtype(CT[a["componentType"]])
    n = NC[a["type"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", dt.itemsize * n)
    raw = np.frombuffer(bytes(binbuf), dtype=np.uint8)
    rows = np.lib.stride_tricks.as_strided(raw[off:], shape=(a["count"], dt.itemsize * n), strides=(stride, 1))
    return np.ascontiguousarray(rows).view(dt).reshape(a["count"], n)


def node_matrix(nd):
    if "matrix" in nd:
        return np.array(nd["matrix"], dtype=np.float64).reshape(4, 4).T
    t = nd.get("translation", [0, 0, 0]); r = nd.get("rotation", [0, 0, 0, 1]); s = nd.get("scale", [1, 1, 1])
    x, y, z, w = r
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t
    return M


# drop an older bake: its accessors and views are left unreferenced, so rebuild cleanly instead
for m in gj["meshes"]:
    for p in m["primitives"]:
        if "extras" in p and "ao" in p["extras"]:
            raise SystemExit("engine.glb already has AO; rebuild it with build_engine.py first")

EACH = "--each" in sys.argv   # parts are modelled round their own axes, so each only shades itself
prims = []   # (primitive dict, world positions, world normals, index of the tree that shades it)
allv, allf, base, groups = [], [], 0, []


def walk(ni, parent):
    global base
    nd = gj["nodes"][ni]
    M = parent @ node_matrix(nd)
    if "mesh" in nd:
        for p in gj["meshes"][nd["mesh"]]["primitives"]:
            pos = read(p["attributes"]["POSITION"]).astype(np.float64)
            nor = read(p["attributes"]["NORMAL"]).astype(np.float64)
            wp = (M[:3, :3] @ pos.T).T + M[:3, 3]
            nm = np.linalg.inv(M[:3, :3]).T
            wn = (nm @ nor.T).T
            wn /= np.linalg.norm(wn, axis=1, keepdims=True) + 1e-12
            idx = read(p["indices"]).reshape(-1, 3) if "indices" in p else np.arange(len(pos)).reshape(-1, 3)
            prims.append((p, wp, wn, len(groups) if EACH else 0))
            allv.append(wp); allf.append(idx.astype(np.int64) + base); base += len(wp)
    for c in nd.get("children", []):
        walk(c, M)


for ni in gj["scenes"][gj.get("scene", 0)]["nodes"]:
    walk(ni, np.eye(4))
    if EACH:
        groups.append((allv, allf)); allv, allf, base = [], [], 0
if not EACH:
    groups.append((allv, allf))
TREES = [BVHTree.FromPolygons([Vector(v) for v in np.concatenate(gv)], np.concatenate(gf).tolist(), all_triangles=True) if gv else None
         for gv, gf in groups]

# fixed cosine-weighted directions on a hemisphere around +Z (Fibonacci spiral)
k = np.arange(RAYS) + 0.5
r = np.sqrt(k / RAYS); th = k * math.pi * (3 - math.sqrt(5))
DIRS = np.stack([r * np.cos(th), r * np.sin(th), np.sqrt(1 - r * r)], 1)


def frame(n):
    a = np.array([1.0, 0, 0]) if abs(n[0]) < 0.9 else np.array([0, 1.0, 0])
    t = np.cross(n, a); t /= np.linalg.norm(t)
    return t, np.cross(n, t)


for p, wp, wn, ti in prims:
    tree = TREES[ti]
    ao = np.empty(len(wp))
    for i in range(len(wp)):
        n = wn[i]; t, b = frame(n)
        o = Vector(wp[i] + n * EPS)
        dirs = DIRS[:, :1] * t + DIRS[:, 1:2] * b + DIRS[:, 2:] * n
        occ = 0.0
        for d in dirs:
            hit = tree.ray_cast(o, Vector(d), REACH)
            if hit[0] is not None:
                occ += 1.0 - hit[3] / REACH
        ao[i] = 1.0 - occ / RAYS
    q = np.clip(np.round(ao * 255), 0, 255).astype(np.uint8).tobytes()
    while len(binbuf) % 4:
        binbuf.append(0)
    gj["bufferViews"].append({"buffer": 0, "byteOffset": len(binbuf), "byteLength": len(q)})
    binbuf.extend(q)
    gj["accessors"].append({"bufferView": len(gj["bufferViews"]) - 1, "componentType": 5121,
                            "normalized": True, "count": len(q), "type": "SCALAR"})
    p.setdefault("extras", {})["ao"] = len(gj["accessors"]) - 1
    print("ao", len(q), "verts, mean", round(float(ao.mean()), 3))

while len(binbuf) % 4:
    binbuf.append(0)
gj["buffers"][0]["byteLength"] = len(binbuf)
js = json.dumps(gj, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binbuf))
out += struct.pack("<I", len(js)) + b"JSON" + js + struct.pack("<I", len(binbuf)) + b"BIN\x00" + bytes(binbuf)
open(GLB, "wb").write(out)
print("WROTE", GLB, len(out))

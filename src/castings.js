/* Main castings built in Blender (blender/build_engine.py -> assets/engine.glb).
   Each GLB node is named after a part id. When the file loads, the part's
   code-drawn shapes are swapped for the Blender meshes. Labels (meshes with a
   texture) and moving sub-groups stay as they are. If the file cannot load,
   the code-drawn engine simply stays. */
import {withAO} from "./finish.js";

export function loadCastings(T, {groups, mat, palette, done}) {
  import("three/examples/jsm/loaders/GLTFLoader.js")
    .then(({GLTFLoader}) => new GLTFLoader().loadAsync("assets/engine.glb"))
    .then(async gltf => {
      gltf.scene.updateMatrixWorld(true);
      /* ambient occlusion baked per vertex by blender/bake_ao.py */
      const aoGeos = [];
      gltf.scene.traverse(o => { if (o.isMesh && o.geometry.userData.ao !== undefined) aoGeos.push(o.geometry); });
      await Promise.all([...new Set(aoGeos)].map(g =>
        gltf.parser.getDependency("accessor", g.userData.ao).then(a => g.setAttribute("_ao", a))));
      for (const node of gltf.scene.children) {
        const g = groups[node.name];
        if (!g) continue;
        const meshes = [];
        node.traverse(o => { if (o.isMesh) meshes.push(o); });
        if (!meshes.length) continue;
        for (const o of g.children.slice()) {
          if (o.isMesh && !o.material.map) { g.remove(o); o.geometry.dispose(); o.material.dispose(); }
        }
        for (const o of meshes) {
          const p = palette[o.material.name] || palette.GREEN;
          const m = new T.Mesh(o.geometry, mat(p));
          if (o.geometry.attributes._ao) withAO(m.material);
          o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
          m.userData.c = p.c; m.castShadow = true; m.receiveShadow = true;
          g.add(m);
        }
      }
      done();
    })
    .catch(e => console.warn("Blender castings not loaded, keeping the drawn engine", e));
}

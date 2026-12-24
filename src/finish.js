/* Surface finishes for the engine materials.
   No image textures are downloaded: each finish is a small piece of shader
   code that adds fine surface detail (sand-cast grain, orange-peel paint,
   machining marks, bronze mottling, rubber grain) worked out from the
   part's own shape. It needs no UV maps, so it works on the Blender
   castings as well as the code-drawn parts, and it fades out with distance
   so it never shimmers.

   finish(T, material, kind) changes the material in place and returns it.
   withAO(material) makes it use a baked "_ao" vertex attribute when the
   mesh has one (see blender/bake_ao.py).
   kind: "paint" | "cast" | "alloy" | "plates" | "winding" | "metal" | "bronze" | "rubber" | "plain" */

const NOISE = `
float fn_h(vec3 p){p=fract(p*0.3183099+vec3(0.71,0.113,0.419));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fn_n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(fn_h(i),fn_h(i+vec3(1,0,0)),f.x),mix(fn_h(i+vec3(0,1,0)),fn_h(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(fn_h(i+vec3(0,0,1)),fn_h(i+vec3(1,0,1)),f.x),mix(fn_h(i+vec3(0,1,1)),fn_h(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

/* per finish: height (metres of relief), roughness change and colour change.
   p = position in metres, fw = how many metres one pixel covers there */
const KINDS = {
  /* engine enamel over sand-cast iron: the casting's soft pebbling shows through the gloss */
  paint: `
    float big=fn_n(p*38.0),mid=fn_n(p*190.0);
    float peel=fn_n(p*560.0)*smoothstep(0.0011,0.0003,fw);
    fh=peel*0.00016+mid*0.00016*smoothstep(0.003,0.0008,fw);
    fr=(big-0.5)*0.16+(mid-0.5)*0.08;
    fc=1.0+(big-0.5)*0.12;`,
  /* bare cast aluminium: fine even grain, dull in patches */
  alloy: `
    float big=fn_n(p*32.0),mid=fn_n(p*210.0),g=fn_n(p*1100.0);
    float fade=smoothstep(0.0008,0.00025,fw);
    fh=g*0.00011*fade+mid*0.00010*smoothstep(0.003,0.0009,fw);
    fr=(big-0.5)*0.2+(g-0.5)*0.12*fade;
    fc=0.88+big*0.2+(mid-0.5)*0.06;`,
  /* alternator core: a stack of thin steel plates lying across the shaft */
  plates: `
    float s=0.5+0.5*sin(p.x*5200.0),fade=smoothstep(0.0006,0.0002,fw),big=fn_n(p*60.0);
    fh=s*0.00010*fade;
    fr=(big-0.5)*0.2;
    fc=mix(0.86,0.62+0.48*s,fade)*(0.86+big*0.28);`,
  /* alternator windings: enamelled copper wires laid side by side, slightly uneven */
  winding: `
    vec2 q=p.yz-vec2(0.36,0.22);float a=atan(q.y,q.x);
    float s=0.5+0.5*sin(a*150.0+p.x*900.0+fn_n(p*260.0)*2.0),fade=smoothstep(0.0009,0.0003,fw);
    fh=s*0.00022*fade;
    fr=(s-0.5)*-0.12*fade;
    fc=mix(0.8,0.45+0.7*s,fade);`,
  /* sand-cast iron under paint or bare: coarse grain, blotchy roughness */
  cast: `
    float big=fn_n(p*26.0);
    float g1=fn_n(p*900.0),g2=fn_n(p*2100.0);
    float mid=fn_n(p*140.0);
    float fade=smoothstep(0.0009,0.00025,fw);
    fh=(g1*0.7+g2*0.3)*0.00015*fade+mid*0.00012*smoothstep(0.004,0.0012,fw);
    fr=(big-0.5)*0.26+(mid-0.5)*0.12+(g1-0.5)*0.12*fade;
    fc=0.82+big*0.26+(mid-0.5)*0.08;`,
  /* machined / brushed steel and alloy: fine streaks along one axis */
  metal: `
    vec3 q=vec3(p.x*30.0,p.y*1400.0,p.z*1400.0);
    float s=fn_n(q),big=fn_n(p*45.0);
    float fade=smoothstep(0.0007,0.0002,fw);
    float s2=fn_n(vec3(p.x*8.0,p.y*260.0,p.z*260.0));
    fh=s*0.00004*fade;
    fr=(s-0.5)*0.18*fade+(s2-0.5)*0.12+(big-0.5)*0.12;
    fc=0.94+big*0.12;`,
  /* cast bronze / brass: mottled tarnish, softer in the low spots */
  bronze: `
    float big=fn_n(p*60.0),mid=fn_n(p*240.0),g=fn_n(p*1300.0);
    float fade=smoothstep(0.0008,0.00025,fw);
    fh=(mid*0.6+g*0.4)*0.00008*fade;
    fr=(big-0.45)*0.3;
    fc=0.78+big*0.32;`,
  /* rubber and foam: fine matte grain */
  rubber: `
    float g=fn_n(p*1500.0),big=fn_n(p*30.0);
    float fade=smoothstep(0.0008,0.0002,fw);
    fh=g*0.00004*fade;
    fr=(g-0.5)*0.08*fade;
    fc=0.93+big*0.1;`
};

const cache = {};
export function finish(T, m, kind) {
  const body = KINDS[kind];
  if (!body) return m;
  m.userData.finish = kind;
  if (!m.isMeshPhysicalMaterial) m.extensions = {derivatives: true};
  m.customProgramCacheKey = () => "fin-" + kind + (m.defines && "FIN_AO" in m.defines ? "-ao" : "");
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFinP;\n#ifdef FIN_AO\nattribute float _ao;\nvarying float vFinAO;\n#endif")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef FIN_AO\nvFinAO=_ao;\n#endif\nvFinP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFinP;\n#ifdef FIN_AO\nvarying float vFinAO;\n#endif\n" + NOISE +
        "void finSurf(vec3 p,float fw,out float fh,out float fr,out float fc){" + body + "}\n")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float finH,finR,finC,finW=length(fwidth(vFinP));
        finSurf(vFinP,finW,finH,finR,finC);
        diffuseColor.rgb*=finC;
        #ifdef FIN_AO
        /* a little grime where the baked shading says air and cloths do not reach */
        float finDirt=(1.0-smoothstep(0.15,0.75,vFinAO))*finC;
        diffuseColor.rgb*=mix(vec3(1.0),vec3(0.46,0.42,0.38),clamp(finDirt,0.0,1.0)*0.75);
        #endif`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+finR,0.04,1.0);\n#ifdef FIN_AO\nroughnessFactor=mix(roughnessFactor,0.85,clamp(finDirt,0.0,1.0)*0.6);\n#endif")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {vec3 finDx=dFdx(-vViewPosition),finDy=dFdy(-vViewPosition);
         float finHx=dFdx(finH),finHy=dFdy(finH);
         vec3 finR1=cross(finDy,normal),finR2=cross(normal,finDx);float finDet=dot(finDx,finR1);
         normal=normalize(abs(finDet)*normal-sign(finDet)*(finHx*finR1+finHy*finR2));}`)
      /* baked occlusion (Blender castings only): crevices get less of the studio light */
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        #ifdef FIN_AO
        {float finAO=mix(0.12,1.0,smoothstep(0.05,0.95,vFinAO));
         reflectedLight.indirectDiffuse*=finAO;
         reflectedLight.indirectSpecular*=mix(1.0,finAO,0.8);
         reflectedLight.directDiffuse*=mix(1.0,finAO,0.3);}
        #endif`);
  };
  return m;
}

/* which finish a palette entry gets, unless it names one with f */
export function finishFor(p) {
  if (p.f) return p.f;
  if (p.r >= 0.8 && p.m < 0.1) return "rubber";
  if (p.m >= 0.6) return "metal";
  return "paint";
}

export function withAO(m) {
  m.defines = Object.assign(m.defines || {}, {FIN_AO: ""});
  m.needsUpdate = true;
  return m;
}

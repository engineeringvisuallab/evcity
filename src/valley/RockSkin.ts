import type * as THREE from 'three';

/** পাহাড়ের গায়ে প্রতি পিক্সেলে পাথরের স্তর, ফাটল ও উঁচু-নিচু (রাস্তার অংশ বাদে)। */
export function rockSkin(m: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = transformed;');
    sh.fragmentShader = `varying vec3 vW;
float hs(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x), mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x), mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x), f.y), f.z); }
float rockH(vec3 p){ return vn(p*vec3(.09,.04,.09))*4.0 + (1.0-abs(vn(p*vec3(.3,.12,.3))*2.0-1.0))*1.8 + vn(p*.8)*.2; }
` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rh = rockH(vW);
        float band = vn(vec3(vW.x*.012, (vW.y + vW.z*.35 + vn(vW*.03)*25.0)*.09, vW.z*.012));
        diffuseColor.rgb *= mix(vec3(.55,.55,.6), vec3(1.4,1.12,.82), smoothstep(.3,.72,band)) * (.45 + rh*.17);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        float hh = rockH(vW);
        normal = normalize(abs(det)*normal - sign(det)*(dFdx(hh)*r1 + dFdy(hh)*r2)*.8);`);
  };
  return m;
}


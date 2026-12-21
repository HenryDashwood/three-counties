import { $, THREE, world, view, draw } from "./scene.js";
import { heights, geography, elevations } from "./data.js";
import { blend } from "./camera.js";

// Draw the land from broadest to finest before the opaque survey lines.
// Custom blending lets nested edges feather without writing into the cave depth buffer.
const background = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  depthTest: false,
  depthWrite: false,
};
const landscapes = [
  ["atlantic", Infinity],
  ["britain", Infinity],
  ["north", 235000],
  ["dales", 40000],
].map(([name, fadeAt], index) => {
  const { width, height, west, north, span, metres } = elevations[name];
  const depth = (span * (height - 1)) / (width - 1);
  const grid = new THREE.PlaneGeometry(span, depth, width - 1, height - 1);
  metres.forEach((z, i) => grid.attributes.position.setZ(i, z));
  const image = $("reliefMaps").children[index];
  const tex = new THREE.Texture(image);
  function ready() {
    tex.needsUpdate = true;
    draw();
  }
  if (image.naturalWidth) ready();
  else image.addEventListener("load", ready, { once: true });
  const material = new THREE.ShaderMaterial({
    ...background,
    side: THREE.DoubleSide,
    uniforms: {
      relief: { value: tex },
      strength: { value: 0 },
      edgeWidth: { value: [0.18, 0.055, 0.105, 0.105][index] },
    },
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform sampler2D relief;uniform float strength,edgeWidth;
      void main(){
        vec2 edge=min(st,1.-st);
        float fade=smoothstep(0.,edgeWidth,min(edge.x,edge.y));
        gl_FragColor=vec4(texture2D(relief,st).rgb,strength*fade);
      }`,
  });
  const layer = new THREE.Mesh(grid, material);
  layer.position.set(west + span / 2 - 367000, north - depth / 2 - 479000, 0);
  layer.renderOrder = index - 10;
  world.add(layer);
  return { layer, fadeAt };
});

function ground(x, y) {
  let a = Math.min(255.999, Math.max(0, (x + 3200) / 25)),
    b = Math.min(255.999, Math.max(0, (y + 3200) / 25)),
    i = Math.floor(b) * 257 + Math.floor(a);
  a %= 1;
  b %= 1;
  return (
    (1 - b) * (heights[i] * (1 - a) + heights[i + 1] * a) +
    b * (heights[i + 257] * (1 - a) + heights[i + 258] * a)
  );
}
const mesh = new THREE.PlaneGeometry(6400, 6400, 256, 256),
  pos = mesh.attributes.position;
for (let i = 0; i < pos.count; i++)
  pos.setZ(i, heights[(256 - Math.floor(i / 257)) * 257 + (i % 257)]);
mesh.computeVertexNormals();
let terrain = new THREE.Mesh(
  mesh,
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { opacity1: { value: 0.4 }, strength: { value: 1 }, context: { value: 0 } },
    vertexShader: `varying vec3 xyz,n;void main(){xyz=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
varying vec3 xyz,n;uniform float opacity1,strength,context;
void main(){
 float z=xyz.z,light=dot(normalize(n),normalize(vec3(-.85,.50,.44)));
 vec3 paper=vec3(.965,.976,.980);
 vec3 col=mix(vec3(.756,.829,.85),vec3(.947,.957,.948),smoothstep(90.,570.,z));
 col+=.39*(light-.404);
 float k=abs(fract(z/25.+.5)-.5);
 float line=1.-smoothstep(0.,max(.008,fwidth(z/25.)*.97),k);
 col-=vec3(.154,.128,.105)*line;
 float edge=smoothstep(2480.,3200.,max(abs(xyz.x),abs(xyz.y)));
 gl_FragColor=vec4(mix(paper,col,strength*(1.-edge)),opacity1*(1.-edge*context));
}`,
  }),
);
let relief = new THREE.Mesh(mesh, terrain.material.clone());
relief.material.transparent = false;
Object.assign(relief.material, background);
relief.material.uniforms.opacity1.value = 1;
relief.renderOrder = -5;
terrain.renderOrder = 3;
world.add(relief, terrain);
function strokes(arr, color, order, opacity = 1) {
  let obj = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: false,
    }),
  );
  obj.renderOrder = order;
  world.add(obj);
  return obj;
}
// Project full boundary chains before dashing, so short survey segments don't break the pattern.
const countyPoints = [];
let surface = geography.map((arr, j) => {
  let pts = [];
  for (let i = 0; i < arr.length; i += 4) {
    let [x, y, a, b] = arr.slice(i, i + 4),
      n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 20));
    if (j === 1) {
      if (!i || x !== arr[i - 2] || y !== arr[i - 1]) countyPoints.push(["M", x, y, ground(x, y)]);
      for (let k = 1; k <= n; k++) {
        const u = x + ((a - x) * k) / n,
          v = y + ((b - y) * k) / n;
        countyPoints.push(["L", u, v, ground(u, v)]);
      }
      continue;
    }
    for (let k = 0; k < n; k++) {
      for (let t of [k / n, (k + 1) / n]) {
        let u = x + (a - x) * t,
          v = y + (b - y) * t;
        pts.push(u, v, ground(u, v) + 1);
      }
    }
  }
  if (j === 1) return null;
  return strokes(pts, ["#3388ae", null, "#73888e", "#758892"][j], j == 0 ? 5 : 4);
});
function updateTerrain() {
  let opacity = $("alpha").value / 100;
  $("op").value = Math.round(opacity * 100) + "%";
  const context = blend(6500, 12200, view.span);
  const local = 1 - blend(10500, 23000, view.span);
  landscapes.forEach(({ layer, fadeAt }) => {
    const fade = Number.isFinite(fadeAt) ? blend(fadeAt, fadeAt * 2, view.span) : 0;
    const strength = context * Math.min(1, opacity / 0.16) * (1 - fade);
    layer.visible = strength > 0;
    layer.material.uniforms.strength.value = strength;
  });
  relief.material.uniforms.opacity1.value = local;
  terrain.material.uniforms.opacity1.value = opacity * local;
  relief.material.uniforms.context.value = terrain.material.uniforms.context.value = context;
  relief.visible = terrain.visible = opacity > 0 && local > 0;
  relief.material.uniforms.strength.value = Math.min(1, opacity / 0.16);
  surface.forEach((o, j) => {
    if (o) {
      o.visible = opacity > 0 && $("geo").checked;
      o.material.opacity = local * Math.min(1, opacity * 2.3 * (j == 3 ? 0.38 : j == 2 ? 0.72 : 1));
    }
  });
  return opacity;
}
function projectBorders(project) {
  const showBorders = $("borders").checked && view.span < 28000;
  $("counties").style.opacity = 1 - blend(13000, 28000, view.span);
  $("counties").style.display = showBorders ? "block" : "none";
  if (showBorders) {
    let path = "";
    for (const [cmd, x, y, z] of countyPoints) {
      const [u, v] = project(x, y, z);
      path += cmd + u.toFixed(2) + " " + v.toFixed(2);
    }
    $("countyPath").setAttribute("d", path);
  }
}

export { ground, strokes, updateTerrain, projectBorders };

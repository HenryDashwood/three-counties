import { $, THREE, world, view, draw } from "./scene.js";
import { surveys, profiles, explore, record } from "./data.js";
import { strokes } from "./terrain.js";
const colors = [
    "#143d9d",
    "#006c80",
    "#2231a0",
    "#005a8c",
    "#718297",
    "#002661",
    "#ce4014",
    "#2199cd",
    "#5c7290",
  ],
  areas = [
    "Ease Gill",
    "Pippikin & Link",
    "Lost Johns’ & Notts",
    "Ireby, Rift & Large",
    "Other area surveys",
    "Reconstructed sumps",
    "Connecting passages",
    "Alcove Sump survey",
    "Gavel dive records",
  ];
const starts = [],
  storyLines = [],
  measuredStarts = [];
for (const e of explore) {
  starts.push(storyLines.length);
  if (e[0] != 2021) storyLines.push(...e[5]);
}
const current = storyLines.slice();
const traverse = [
  ...surveys[6],
  ...profiles[0],
  ...profiles[1],
  ...profiles[3],
  ...profiles[4],
  ...profiles[5],
];
explore.at(-2)[5] = traverse;
starts[explore.length - 2] = current.length;
current.push(...traverse);
const base = current.length;
for (const e of record) {
  measuredStarts.push(storyLines.length);
  storyLines.push(...e[5]);
  current.push(...e[5]);
}
surveys.push(storyLines, current);
colors.push("#1747ac", "#ce4014");
areas.push("Earlier stages", "Current milestone");
let caves = surveys.map((g, j) => {
  let label = document.createElement("label");
  label.innerHTML =
    '<input type=checkbox checked><i style="background:' + colors[j] + '"></i>' + areas[j];
  if (j < 9) $("layers").append(label);
  const pts = [],
    other = [],
    edge = [];
  for (let i = 0; i < g.length; i += 6)
    for (let [a, b] of [
      [0, -1],
      [0, 1],
      [3, -1],
      [3, -1],
      [0, 1],
      [3, 1],
    ]) {
      pts.push(...g.slice(i + a, i + a + 3));
      other.push(...g.slice(i + 3 - a, i + 6 - a));
      edge.push(a ? -b : b);
    }
  let geometry = new THREE.BufferGeometry();
  for (let [key, val, size] of [
    ["position", pts, 3],
    ["other", other, 3],
    ["edge", edge, 1],
  ])
    geometry.setAttribute(key, new THREE.Float32BufferAttribute(val, size));
  let mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      res: { value: new THREE.Vector2() },
      width: { value: 2 },
      tint: { value: new THREE.Color(colors[j]).convertLinearToSRGB() },
    },
    vertexShader: `attribute vec3 other;attribute float edge;uniform vec2 res;uniform float width;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec4 q=projectionMatrix*modelViewMatrix*vec4(other,1.);vec2 d=(q.xy-p.xy)*res;d/=max(length(d),.0001);p.xy+=(vec2(-d.y,d.x)*edge-d*.48)*width/res;gl_Position=p;}`,
    fragmentShader: `uniform vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`,
  });
  let obj = new THREE.Mesh(geometry, mat);
  if (j >= 5) {
    mat.depthTest = false;
    mat.depthWrite = false;
    obj.renderOrder = j == 6 || j == 9 ? 1 : 2;
  }
  world.add(obj);
  label.firstChild.onchange = (e) => {
    obj.visible = e.target.checked;
    clearPick();
    draw();
  };
  return obj;
});
let marker = strokes([0, 0, 0, 0, 0, 0], "#ce4014", 8);
marker.frustumCulled = false;
marker.visible = false;
function clearPick() {
  view.selected = null;
  marker.visible = false;
  $("info").textContent = "";
}
function resizeLines() {
  caves.forEach((o, j) => {
    let u = o.material.uniforms;
    u.res.value.set(view.width, view.height);
    u.width.value =
      j == 10
        ? 4
        : j == 9
          ? 2.1
          : (j == 4 ? 1.15 : j == 5 ? 3.8 : j == 6 ? 3.1 : j == 7 ? 3.6 : 1.8) *
            Math.min(2.2, Math.max(0.9, Math.sqrt(view.pixelsPerMetre * 5)));
  });
}

export {
  caves,
  colors,
  areas,
  marker,
  clearPick,
  starts as oldStarts,
  measuredStarts,
  base,
  resizeLines,
};

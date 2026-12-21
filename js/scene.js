import * as THREE from "../vendor/three.module.min.js";
export { THREE };
export const Vector3 = THREE.Vector3;
// Distances are metres. Azimuth and tilt are radians. Vertical scale is always 1.
export const view = {
  width: 0,
  height: 0,
  span: 6620,
  azimuth: -1.28,
  tilt: 0.57,
  focus: new Vector3(),
  pixelsPerMetre: 1,
  sidebar: 0,
  centreY: 0,
  selected: null,
  dirty: true,
  photoIndex: -1,
  historical: false,
  measured: false,
};
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas"),
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }),
  scene = new THREE.Scene(),
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 50000),
  world = new THREE.Group();
scene.add(world);
camera.up.set(0, 0, 1);
function draw() {
  view.dirty = true;
}

export { $, canvas, renderer, scene, camera, world, draw };

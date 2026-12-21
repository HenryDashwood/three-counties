import { $, view, draw, Vector3, camera, renderer } from "./scene.js";
function resize() {
  view.width = innerWidth;
  view.height = innerHeight;
  view.sidebar = view.width > 780 && view.photoIndex >= 0 ? $("photoCard").offsetWidth : 0;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(view.width, view.height);
  draw();
}
function project(x, y, z) {
  let p = new Vector3(x, y, z).project(camera);
  return [((1 + p.x) * view.width) / 2, ((1 - p.y) * view.height) / 2];
}
function portrait() {
  return (
    view.width < 781 &&
    view.height - (view.historical ? $("story").offsetHeight : 0) > view.width * 1.24
  );
}
function overview() {
  view.focus = new Vector3(160, -200, 280);
  view.span = portrait()
    ? Math.max(
        3620,
        (view.width * 4380) / (view.height - 201 - (view.historical ? $("story").offsetHeight : 0)),
      )
    : 6620;
  view.azimuth = portrait() ? -0.15 : -1.28;
  view.tilt = portrait() ? 0.9 : 0.57;
  draw();
}
function pan(dx, dy) {
  view.focus.x +=
    (-dx * Math.cos(view.azimuth) - dy * Math.sin(view.azimuth) * Math.sin(view.tilt)) /
    view.pixelsPerMetre;
  view.focus.y +=
    (-dx * Math.sin(view.azimuth) + dy * Math.cos(view.azimuth) * Math.sin(view.tilt)) /
    view.pixelsPerMetre;
  view.focus.z += (dy * Math.cos(view.tilt)) / view.pixelsPerMetre;
  draw();
}
// Fit all of Great Britain, including Shetland, between the controls on any screen.
function viewport() {
  const top = document.querySelector("header").offsetHeight,
    bottom = view.historical
      ? $("story").offsetHeight
      : view.photoIndex >= 0 && view.width <= 780
        ? $("photoCard").offsetHeight
        : 0;
  const available = view.height - top - bottom;
  const width = view.width - view.sidebar;
  const scale = Math.min(width, available / 0.53);
  const maximum =
    scale * Math.max(910000 / Math.max(100, width - 24), 1320000 / Math.max(120, available - 180));
  return { top, bottom, scale, maximum };
}
export function fitBritain() {
  view.span = viewport().maximum;
  view.focus.set(0, 0, 280);
  view.azimuth = 0;
  view.tilt = Math.PI / 2 - 0.00001;
  draw();
}
export function blend(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}
// Remember the cave angle so retracing a zoom also restores the local orientation.
let localAngle;
export function resetAngle() {
  localAngle = null;
}
function zoom(f, x = (view.width + view.sidebar) / 2, y = view.centreY) {
  const { maximum, scale } = viewport();
  const old = view.span;
  view.span = Math.max(75, Math.min(maximum, old * f));
  const ratio = view.span / old;
  if (ratio === 1) return;
  // At passage scale zoom to the pointer. At country scale keep the survey in view.
  const context = blend(7000, 28000, Math.max(old, view.span));
  const delta = (ratio - 1) * (1 - context);
  view.pixelsPerMetre = scale / old;
  pan((x - (view.width + view.sidebar) / 2) * delta, (y - view.centreY) * delta);
  const centre = 1 - Math.exp(-Math.abs(Math.log(ratio)) * context * 2);
  view.focus.lerp(new Vector3(0, 0, 280), centre);
  if (old <= 8000 && view.span > 8000) {
    localAngle = {
      azimuth: Math.atan2(Math.sin(view.azimuth), Math.cos(view.azimuth)),
      tilt: view.tilt,
    };
  }
  if (localAngle && Math.max(old, view.span) > 8000) {
    const turn = blend(0, 1, Math.log(view.span / 8000) / Math.log(16));
    view.azimuth = localAngle.azimuth * (1 - turn);
    view.tilt = localAngle.tilt * (1 - turn) + (Math.PI / 2 - 0.00001) * turn;
  }
  if (view.span === maximum) fitBritain();
  draw();
}
function updateCamera() {
  const { top, bottom, scale, maximum } = viewport();
  if (view.span === view.lastMaximum) view.span = maximum;
  view.lastMaximum = maximum;
  view.span = Math.min(view.span, maximum);
  const national = blend(0.15, 1, view.span / maximum);
  view.centreY = (view.height + top - bottom) / 2 + 12 * national;
  view.pixelsPerMetre = scale / view.span;
  // Move from the cave origin towards the centre of the national grid as Britain comes into view.
  const target = view.focus.clone().addScaledVector(new Vector3(-37000, 131000, 0), national);
  const distance = Math.max(15000, view.span * 2);
  camera.far = distance * 2 + 20000;
  camera.left = -(view.width + view.sidebar) / 2 / view.pixelsPerMetre;
  camera.right = (view.width - view.sidebar) / 2 / view.pixelsPerMetre;
  camera.top = view.centreY / view.pixelsPerMetre;
  camera.bottom = (view.centreY - view.height) / view.pixelsPerMetre;

  camera.position
    .set(
      Math.sin(view.azimuth) * Math.cos(view.tilt),
      -Math.cos(view.azimuth) * Math.cos(view.tilt),
      Math.sin(view.tilt),
    )
    .multiplyScalar(distance)
    .add(target);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  $("ob").classList.toggle(
    "on",
    (Math.abs(view.tilt - 0.57) < 0.001 && view.azimuth === -1.28) ||
      (view.azimuth === -0.15 && view.tilt === 0.9),
  );
  $("side").classList.toggle("on", view.tilt === 0);
  $("plan").classList.toggle("on", view.tilt > 1.57);
  $("north").style.transform = "rotate(" + view.azimuth + "rad)";
  let m = (view.width < 600 ? 57 : 100) / view.pixelsPerMetre,
    a = 10 ** Math.floor(Math.log10(m));
  m = a * [1, 2, 5, 10].find((x) => x >= m / a);
  $("scale").style.width = m * view.pixelsPerMetre + "px";
  $("scale").textContent = m >= 1000 ? m / 1000 + " km" : m + " m";
  return { top, bottom };
}
export { resize, project, portrait, overview, pan, zoom, updateCamera };

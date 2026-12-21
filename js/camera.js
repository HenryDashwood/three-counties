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
function zoom(f, x = (view.width + view.sidebar) / 2, y = view.centreY) {
  let d = view.span;
  view.span = Math.max(75, Math.min(25000, view.span * f));
  pan(
    (x - (view.width + view.sidebar) / 2) * (view.span / d - 1),
    (y - view.centreY) * (view.span / d - 1),
  );
  draw();
}
function updateCamera() {
  const top = document.querySelector("header").offsetHeight,
    bottom = view.historical
      ? $("story").offsetHeight
      : view.photoIndex >= 0 && view.width <= 780
        ? $("photoCard").offsetHeight
        : 0;
  const avail = view.height - top - bottom;
  view.centreY = (view.height + top - bottom) / 2;
  view.pixelsPerMetre = Math.min(
    (view.width - view.sidebar) / view.span,
    avail / (view.span * 0.53),
  );

  camera.left = -(view.width + view.sidebar) / 2 / view.pixelsPerMetre;
  camera.right = (view.width - view.sidebar) / 2 / view.pixelsPerMetre;
  camera.top = view.centreY / view.pixelsPerMetre;
  camera.bottom = (view.centreY - view.height) / view.pixelsPerMetre;
  let target = new Vector3(view.focus.x, view.focus.y, view.focus.z);
  camera.position
    .set(
      Math.sin(view.azimuth) * Math.cos(view.tilt),
      -Math.cos(view.azimuth) * Math.cos(view.tilt),
      Math.sin(view.tilt),
    )
    .multiplyScalar(15000)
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
  let m = 100 / view.pixelsPerMetre,
    a = 10 ** Math.floor(Math.log10(m));
  m = a * [1, 2, 5, 10].find((x) => x >= m / a);
  $("scale").style.width = m * view.pixelsPerMetre + "px";
  $("scale").textContent = m >= 1000 ? m / 1000 + " km" : m + " m";
  return { top, bottom };
}
export { resize, project, portrait, overview, pan, zoom, updateCamera };

import { $, view, renderer, scene, camera } from "./scene.js";
import { overview, resize, updateCamera, project, fitBritain } from "./camera.js";
import { updateTerrain, projectBorders } from "./terrain.js";
import { resizeLines } from "./caves.js";
import { placeLabels } from "./labels.js";
import { positionPhotos } from "./photos.js";
import { tick, historyMode, updateRuler } from "./history.js";
import { reset } from "./controls.js";
import { initMenus, refreshChoices } from "./menus.js";
import "./sheets.js";
import { placeContext } from "./locator.js";

function render() {
  requestAnimationFrame(render);
  tick(performance.now());
  if (!view.dirty) return;
  view.dirty = false;
  refreshChoices();
  const opacity = updateTerrain();
  const { top, bottom } = updateCamera();
  projectBorders(project);
  resizeLines();
  updateRuler();
  positionPhotos();
  placeLabels(top, bottom, opacity);
  placeContext(top, bottom);
  renderer.render(scene, camera);
}
initMenus();
window.onresize = () => {
  const full =
    view.photoIndex < 0 &&
    !$("region").selectedIndex &&
    !$("jump").value &&
    ((view.azimuth === -0.15 && view.tilt === 0.9 && view.span >= 3500) ||
      (view.azimuth === -1.28 && view.span === 6620));
  resize();
  if (full) overview();
};
resize();
reset();
historyMode(false);
function openLink() {
  if (location.hash === "#location") fitBritain();
}
window.addEventListener("hashchange", openLink);
openLink();
render();

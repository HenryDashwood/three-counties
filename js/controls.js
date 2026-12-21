import { $, view, draw, Vector3, canvas } from "./scene.js";
import { entrances, surveys } from "./data.js";
import { caves, clearPick, marker, areas, colors } from "./caves.js";
import { portrait, overview, pan, zoom, project, resetAngle } from "./camera.js";
import { events, stage, resetHistory, historyMode } from "./history.js";
import { closePhoto } from "./photos.js";
import { ground } from "./terrain.js";
const notes = [
  "Top Sink to Large Pot in orange. Blue sump traces have estimated heights.",
  "Look for the stacked passages between Lancaster Hole and Top Sink, beside the Ease Gill valley.",
  "Link Pot joins the systems across Ease Gill. The blue line continues south towards Lost Johns’ at estimated elevations.",
  "See how the entrances on Leck Fell feed into deep, branching passages. Compare Notts Pot with Notts II.",
  "The passages cross beneath the county boundary between Ireby Fell Cavern and Rift Pot.",
];
function focusRegion() {
  let n = +$("region").selectedIndex;
  let [x, y, z, d] = [
    [160, -200, 280, 6620],
    [90, 1660, 270, 2350],
    [-290, 1070, 250, 1610],
    [-260, -410, 270, 2280],
    [805, -2070, 330, 2100],
  ][n];
  view.focus = new Vector3(x, y, z);
  view.span = d;
  view.azimuth = -1.28;
  view.tilt = 0.57;
  if (!n) overview();
  clearPick();
  $("note").textContent = notes[n];
  $("jump").value = "";
  draw();
}
function isolate(on) {
  $("isolate").textContent = on ? "Show all surveys" : "Show connecting passages only";
  $("isolate").classList.toggle("on", on);
  $("trace").setAttribute("aria-pressed", on);
  $("trace").title = on ? "Show all surveys" : "Show connecting passages only";
  $("trace").textContent = on ? "Show all surveys" : "Top Sink to Large Pot";
  document.querySelectorAll("#layers input").forEach((el, i) => {
    el.checked = caves[i].visible = !on || (i >= 5 && i < 8);
  });
  clearPick();
  draw();
}
$("trace").onclick = $("isolate").onclick = () => isolate(!$("isolate").classList.contains("on"));
function reset() {
  closePhoto(false);
  isolate(false);
  $("region").selectedIndex = 0;
  $("alpha").value = 16;
  document.querySelectorAll("input[type=checkbox]").forEach((e) => (e.checked = true));
  caves.forEach((o, j) => (o.visible = j < 9));
  focusRegion();
  if (view.historical) {
    resetHistory();
  }
}
$("region").onchange = focusRegion;
$("reset").onclick = reset;
$("ob").onclick = () => {
  if (portrait() && !$("region").selectedIndex && view.photoIndex < 0) {
    overview();
    return;
  }
  if (view.span > 15000) overview();
  view.azimuth = -1.28;
  view.tilt = 0.57;
  view.span = Math.min(view.span, [6620, 2350, 1610, 2280, 2100][$("region").selectedIndex]);
  draw();
};
$("side").onclick = () => {
  if (view.span > 15000) overview();
  view.azimuth = -Math.PI / 2;
  view.tilt = 0;
  if (view.span > 15000) {
    draw();
    return;
  }
  view.span =
    portrait() && view.span >= 3300
      ? 6620
      : Math.min(view.span, [6620, 2350, 1610, 2280, 2100][$("region").selectedIndex]);
  $("alpha").value = 28;
  draw();
};
$("plan").onclick = () => {
  resetAngle();
  view.azimuth = 0;
  view.tilt = Math.PI / 2 - 0.00001;
  if (view.span > 15000) {
    draw();
    return;
  }
  view.span =
    portrait() && !$("region").selectedIndex && view.photoIndex < 0
      ? Math.max(
          3450,
          (view.width * 5600) /
            (view.height - 201 - (view.historical ? $("story").offsetHeight : 0)),
        )
      : Math.max(
          view.span,
          [6000, 1550, 1200, 2130, 1650][$("region").selectedIndex] *
            Math.max(
              1.54,
              (view.width - view.sidebar) /
                Math.max(
                  140,
                  view.height -
                    document.querySelector("header").offsetHeight -
                    (view.historical ? $("story").offsetHeight : 0),
                ),
            ),
        );
  draw();
};
$("jump").onchange = (e) => {
  if (!e.target.value) return;
  let [name, x, y, z] = entrances[+e.target.value];
  view.focus = new Vector3(x, y, z - 40);
  view.span = 930;
  clearPick();
  $("info").textContent = name + " · Survey reference " + z + " m above sea level";
  draw();
};
for (let id of ["alpha", "geo", "names", "borders"]) $(id).oninput = draw;
$("about").onclick = () => $("guide").showModal();
document.addEventListener("pointerdown", (e) => {
  if (!$("options").contains(e.target)) $("options").open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("options").open = false;
});
$("plus").onclick = () => zoom(0.72);
$("minus").onclick = () => zoom(1 / 0.72);
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom(
    Math.exp(Math.max(-0.45, Math.min(0.45, e.deltaY * (e.ctrlKey ? 0.009 : 0.002)))),
    e.clientX,
    e.clientY,
  );
};
$("caveMarker").onwheel = canvas.onwheel;
canvas.oncontextmenu = (e) => e.preventDefault();
let fingers = new Map(),
  start;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
  start = fingers.size == 1 && e.button == 0 ? e : null;
};
canvas.onpointermove = (e) => {
  let p = fingers.get(e.pointerId);
  if (!p) return;
  let dx = e.clientX - p.clientX,
    dy = e.clientY - p.clientY;
  if (start && Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 4) start = null;
  if (fingers.size > 1) {
    let q = [...fingers.values()].find((a) => a !== p),
      dist = (a) => Math.hypot(a.clientX - q.clientX, a.clientY - q.clientY);
    zoom(dist(p) / Math.max(1, dist(e)), (e.clientX + q.clientX) / 2, (e.clientY + q.clientY) / 2);
    pan(dx / 2, dy / 2);
  } else if (e.buttons == 2 || e.shiftKey || e.buttons == 4) pan(dx, dy);
  else {
    resetAngle();
    view.azimuth -= dx * 0.006;
    view.tilt = Math.max(-1.57, Math.min(1.57079, view.tilt + dy * 0.006));
    draw();
  }
  fingers.set(e.pointerId, e);
};
canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId);
  start = null;
};
canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId);
  if (!start) return;
  start = null;
  clearPick();
  if (view.span > 45000) {
    draw();
    return;
  }
  let best = 19,
    jj;
  surveys.forEach((g, j) => {
    if (!caves[j].visible) return;
    if (j >= 9) {
      let range = caves[j].geometry.drawRange;
      g = g.slice(range.start, range.start + range.count);
    }
    for (let i = 0; i < g.length; i += 3) {
      let [u, v] = project(g[i], g[i + 1], g[i + 2]),
        d = Math.hypot(u - e.clientX, v - e.clientY);
      if (d < best || (j == 5 && d < best + 0.01)) {
        view.selected = g.slice(i, i + 3);
        best = d;
        jj = j;
      }
    }
  });
  if (view.selected && (jj == 5 || jj == 8)) {
    $("info").textContent =
      areas[jj] + " · Approx. " + Math.round(view.selected[2]) + " m above sea level";
    draw();
    return;
  }
  if (view.selected && view.historical) {
    $("info").textContent =
      (view.measured ? "Survey record · " : "Historical illustration · ") +
      events[stage][0] +
      " · Approx. elevation " +
      Math.round(view.selected[2]) +
      " m";
    draw();
    return;
  }
  if (view.selected) {
    let [x, y, z] = view.selected,
      top = ground(x, y),
      a = marker.geometry.attributes.position;
    a.setXYZ(0, x, y, z);
    a.setXYZ(1, x, y, top);
    a.needsUpdate = true;
    marker.visible = true;
    $("info").innerHTML =
      '<b style="color:' +
      colors[jj] +
      '">' +
      areas[jj] +
      "</b> · " +
      (top - z > 5
        ? "≈ " + Math.round(top - z) + " m below ground"
        : "Near surface / terrain mismatch") +
      "<br>Survey " +
      Math.round(z) +
      " m · Ground ≈ " +
      Math.round(top) +
      " m<br>Grid " +
      Math.round(367000 + x) +
      " E &nbsp; " +
      Math.round(479000 + y) +
      " N";
  }
  draw();
};
document.addEventListener("click", (e) => {
  if (e.target.closest("#tabs")) $("options").open = false;
});
document
  .querySelectorAll("[data-dismiss]")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
export { reset };

$("history").onclick = () => {
  closePhoto(false);
  historyMode(true);
};
$("map").onclick = () => {
  const fromPhoto = view.photoIndex >= 0;
  closePhoto(false);
  historyMode(false);
  if (fromPhoto) overview();
};

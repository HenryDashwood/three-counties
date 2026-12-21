import { $, view, draw, Vector3 } from "./scene.js";
import { explore, record, sheetsData } from "./data.js";
import { caves, clearPick, oldStarts, measuredStarts, base } from "./caves.js";
import { spotlight, tags } from "./labels.js";
import { overview } from "./camera.js";

let events = explore,
  starts = oldStarts;
const sources = {
  nne: [
    "2024 survey files",
    "https://cave-registry.org.uk/svn/NorthernEngland/NC3-ThreeCounties/MarbleStepsAndLeckFell/survexdata/NorthNorthEndPot/",
  ],
  yrc: [
    "Yorkshire Ramblers · 1930",
    "https://www.yrc.org.uk/journal-and-image-archive/journal-selector/yrc-journal-1930-vol-6-no-19/journal-v6n19p44/",
  ],
  bca: [
    "BCA survey archive",
    "https://cave-registry.org.uk/svn/NorthernEngland/NC3-ThreeCounties/",
  ],
  w: ["Three Counties chronology", "https://en.wikipedia.org/wiki/Three_Counties_System#History"],
  r: [
    "Red Rose survey booklet",
    "https://rrcpc.org.uk/wp-content/uploads/2025/11/Lancaster-Hole-Survey-Booklet.pdf#page=10",
  ],
  c: [
    "Craven Pothole Club",
    "https://cravenpotholeclub.org/index.php/exploration/100-years-of-caving/1950-to-1959",
  ],
  p: [
    "Craven Pothole Club",
    "https://cravenpotholeclub.org/index.php/exploration/100-years-of-caving/1970-to-1979",
  ],
  t: [
    "The traverse account",
    "https://darknessbelow.co.uk/the-three-counties-traverse-showcasing-the-best-of-british-caving/",
  ],
};
let stage = 0,
  playing = false,
  elapsed = 0,
  last = 0,
  following = false;
let lastStage = events.length - 1;
$("scrub").max = lastStage;
events.forEach(([year, title], i) => $("chapter").add(new Option(year + "  " + title, i)));
const oldKey = $("key").innerHTML;
$("track").onchange = () => {
  stop();
  view.measured = $("track").selectedIndex == 1;
  events = view.measured ? record : explore;
  starts = view.measured ? measuredStarts : oldStarts;
  lastStage = events.length - 1;
  $("scrub").max = lastStage;
  $("chapter").replaceChildren();
  events.forEach(([year, title], i) => $("chapter").add(new Option(year + "  " + title, i)));
  $("from").textContent = events[0][0];
  $("to").textContent = events.at(-1)[0];
  $("key").innerHTML = view.measured
    ? "Orange shows records dated to this year. Blue shows earlier records. 8,661 undated legs are omitted. Dates can refer to later resurveys."
    : oldKey;
  moveTo(0);
};
function playIcon() {
  let t = playing ? "Pause" : stage == lastStage ? "Replay" : "Play";
  $("play").title = t;
  $("play").setAttribute("aria-label", t);
  $("play").innerHTML = playing
    ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>'
    : stage == lastStage
      ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="M4 2L16 9 4 16Z"/></svg>';
}
function stop() {
  view.dirty = true;
  playing = false;
  playIcon();
}
function frame() {
  let portion = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 1
    : Math.min(1, elapsed / 2100);
  let start = starts[stage],
    len = events[stage][5].length;
  caves[9].geometry.setDrawRange(
    view.measured ? measuredStarts[0] : 0,
    !view.measured && events[stage][0] == 2021
      ? starts[lastStage]
      : start - (view.measured ? measuredStarts[0] : 0),
  );
  caves[10].geometry.setDrawRange(
    start + (view.measured ? base - measuredStarts[0] : 0),
    Math.ceil((len / 6) * portion) * 6,
  );
  draw();
}
function enter(i, animate = false) {
  stage = Math.min(lastStage, Math.max(0, i));
  elapsed = animate ? 0 : 2100;
  const [year, title, body, pt, key] = events[stage];
  $("scrub").value = $("chapter").value = stage;
  $("year").textContent = year;
  $("headline").textContent = title;
  $("body").textContent = body.replace(/Gold/g, "Orange").replace(/gold/g, "orange");
  $("ref").href = sources[key][1];
  $("ref").textContent = sources[key][0];
  let idx = sheetsData.findIndex(
    (a) => a[0] === (!view.measured && year >= 1927 && year <= 1929 ? 1930 : year),
  );
  $("match").hidden = idx < 0;
  $("match").dataset.i = idx;
  $("prev").disabled = !stage;
  $("next").disabled = stage == lastStage;
  spotlight.textContent = title;
  Object.assign(tags[0], { x: pt[0], y: pt[1], z: pt[2] });
  if (following) zoomEvent();
  if (!playing) stop();
  clearPick();
  frame();
}
function zoomEvent() {
  const e = events[stage];
  view.focus = new Vector3(...e[3]);
  view.span = 1750;
  view.azimuth = -0.82;
  view.tilt = 0.86;
  if ([1967, 1968, 2021].includes(e[0])) overview();
  draw();
}
function moveTo(i) {
  stop();
  enter(i);
}
function tick(time) {
  if (!playing) return;
  if ($("guide").open) {
    stop();
    return;
  }
  elapsed += Math.min(150, time - last) * Number($("speed").value);
  last = time;
  if (elapsed > 6700) {
    if (stage == lastStage) stop();
    else enter(stage + 1, true);
  } else if (elapsed < 2400) frame();
}
$("play").onclick = () => {
  if (playing) {
    stop();
    return;
  }
  if (!view.historical) historyMode(true);
  if (stage === lastStage) enter(0, true);
  else if (elapsed === 2100) elapsed = 0;
  last = performance.now();
  playing = true;
  playIcon();
};
$("prev").onclick = () => moveTo(stage - 1);
$("next").onclick = () => moveTo(stage + 1);
$("scrub").oninput = (e) => moveTo(+e.target.value);
$("chapter").onchange = (e) => moveTo(+e.target.value);
$("focus").onclick = () => {
  following = !following;
  $("focus").textContent = following ? "Show whole system" : "Follow discoveries";
  if (following) zoomEvent();
  else overview();
};
function historyMode(on) {

  stop();
  view.historical = on;
  document.querySelector("aside").scrollTop = 0;
  document.body.classList.toggle("history", on);
  $("history").classList.toggle("on", on);
  $("map").classList.toggle("on", !on);
  $("history").setAttribute("aria-pressed", on);
  $("map").setAttribute("aria-pressed", !on);
  caves.forEach(
    (o, j) => (o.visible = j >= 9 ? on : !on && $("layers").children[j].firstChild.checked),
  );
  clearPick();
  if (on) {
    $("region").selectedIndex = 0;
    $("jump").value = "";
    overview();
    enter(stage);
  } else if (following) overview();
  draw();
}
document.addEventListener("keydown", (e) => {
  if (
    !view.historical ||
    $("guide").open ||
    $("sheets").open ||
    ["INPUT", "SELECT", "BUTTON"].includes(e.target.tagName)
  )
    return;
  if (e.code == "Space") $("play").click();
  else if (e.key == "ArrowRight") moveTo(stage + 1);
  else if (e.key == "ArrowLeft") moveTo(stage - 1);
  else return;
  e.preventDefault();
});
function resetHistory() {
  following = false;
  stage = 0;
  $("focus").textContent = "Follow discoveries";
  historyMode(true);
}
function updateRuler() {
  $("scrub").style.setProperty("--tick", 100 / lastStage + "%");
  $("scrub").setAttribute("aria-valuetext", events[stage][0] + " " + events[stage][1]);
}

export { sources, events, stage, tick, stop, historyMode, resetHistory, updateRuler };

import { $, view } from "./scene.js";
import { entrances } from "./data.js";
import { project, portrait } from "./camera.js";
import { ground } from "./terrain.js";
let tags = [];
function tag(text, x, y, z, cls, min = 0) {
  let el = document.createElement("span");
  el.className = cls;
  el.textContent = text;
  $("labels").append(el);
  tags.push({ el, x, y, z, min, cls });
  return el;
}
const dot = tag("◎", 0, 0, 0, "pick");
dot.style.cssText = "font-size:24px;transform:translate(-50%,-50%);padding:0";
for (let [i, [name, x, y, z]] of entrances.entries()) {
  let o = new Option(name, i);
  $("jump").add(o);
  if (i < 10 || i == 10)
    tag(name, x, y, z, "pin").dataset.dir = [1, -1, -1, 1, -1, 1, 1, -1, -1, 1, 1][i];
}
for (let [name, x, y] of [
  ["Ease Gill", -318, 1240],
  ["Leck Beck", -1510, 520],
  ["▲ Gragareth", 1785, 319],
  ["Leck Fell", 650, 30],
  ["Casterton Fell", -410, 2350],
  ["Ireby Fell", -560, -1920],
  ["Cumbria", 740, 2480],
  ["Lancashire", -1280, -620],
  ["North Yorkshire", 1460, -2600],
])
  tag(name, x, y, ground(x, y), name == "Ease Gill" || name == "Leck Beck" ? "water" : "land");
entrances.slice(11).forEach(([n, x, y, z]) => tag(n, x, y, z, "pin", 0.31));
for (let [n, x, y, z] of [
  ["Pooh’s Revenge", -466, 695, 215],
  ["Lost Johns’ sump", -455, 187, 207],
  ["Notts II sump", -77, -1101, 250],
  ["Ireby sump", 172, -1386, 272],
  ["Alcove Sump", -799, 783, 211],
]) {
  $("jump").add(new Option(n, entrances.length));
  entrances.push([n, x, y, z]);
  tag(n, x, y, z, "pin", 0.42);
}
const spotlight = tag("", 0, 0, 0, "pin");
spotlight.style.color = "#a42b07";
tags.unshift(tags.pop());
function placeLabels(top, bottom, opacity) {
  let boxes = [];
  for (let t of tags) {
    let { el, x, y, z, cls, min } = t,
      pick = cls == "pick";
    el.style.display = "none";
    if (
      (view.photoIndex >= 0 && cls == "pin") ||
      (el === spotlight && view.measured) ||
      (el === spotlight && !view.historical) ||
      (view.historical && cls == "pin" && el !== spotlight)
    )
      continue;
    if (pick) {
      if (!view.selected) continue;
      [x, y, z] = view.selected;
    } else if (
      !$("names").checked ||
      view.pixelsPerMetre < min ||
      (cls != "pin" && (!opacity || Math.abs(view.tilt) < 0.17))
    )
      continue;
    let [u, v] = project(x, y, z),
      w = el.textContent.length * 3.8 + 7;
    let shift =
      cls == "pin"
        ? +(el.dataset.dir || -1) *
          (view.width < 781 ? 26 : el.textContent == "Pippikin Pot" ? 71 : 46)
        : 0;
    if ((v < top + 68 && shift < 0) || (v > view.height - bottom - 74 && shift > 0)) shift = 0;
    let across = 0;
    if (
      el.dataset.dir &&
      portrait() &&
      view.pixelsPerMetre < 0.2 &&
      Math.abs(view.azimuth) < 0.45
    ) {
      const dir = ["Notts II", "Notts Pot", "Ireby Fell Cavern", "Rift Pot"].includes(
        el.textContent,
      )
        ? -1
        : 1;
      if (
        !["Top Sink", "Large Pot", "Lancaster Hole"].includes(el.textContent) &&
        u + dir * (2 * w + 24) > 0 &&
        u + dir * (2 * w + 24) < view.width
      ) {
        across = dir * 24;
        shift = 0;
      }
    }
    el.classList.toggle("east", across > 0);
    el.classList.toggle("west", across < 0);
    if (across) u += across + Math.sign(across) * w;
    el.style.setProperty("--leader", Math.abs(shift) + "px");
    el.classList.toggle("below", shift > 0);
    v += shift;
    if (
      el === spotlight &&
      (u < w + view.sidebar ||
        u > view.width - w ||
        u < view.sidebar ||
        u > view.width ||
        v < top + 20 ||
        v > view.height - bottom)
    )
      continue;
    if (
      el !== spotlight &&
      !pick &&
      (u < view.sidebar + w ||
        u > view.width - w ||
        v < top + 64 ||
        (v < top + 110 && u > view.width - 132) ||
        v > view.height - bottom - 44 ||
        boxes.some(([a, b, c]) => Math.abs(a - u) < w + c && Math.abs(b - v) < 26))
    )
      continue;
    boxes.push([u, v, w]);
    el.style.display = "block";
    el.style.left = u - Math.sign(across) * w + "px";
    el.style.top = v + "px";
  }
}

export { placeLabels, spotlight, tags };

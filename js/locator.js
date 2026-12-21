import { $, view } from "./scene.js";
import { project, overview, blend } from "./camera.js";
import { clearPick } from "./caves.js";

// British National Grid kilometres. Positions are projected by the same camera as the surveys.
// Labels refer to approximate town centres or landscape features.
const maps = [
  {
    id: "britain",
    towns: [
      ["London", 530, 180],
      ["Cardiff", 318, 176, -1],
      ["Edinburgh", 326, 674],
      ["Glasgow", 259, 665, -1],
      ["Birmingham", 407, 287],
      ["Manchester", 384, 398],
      ["Newcastle", 425, 564],
      ["Belfast", 146, 529, -1],
      ["Dublin", 100, 335, -1],
      ["Plymouth", 248, 55],
      ["Inverness", 267, 845],
      ["Aberdeen", 394, 806],
    ],
    regions: [
      ["Scotland", 262, 753],
      ["England", 489, 341],
      ["Wales", 285, 240],
      ["North Sea", 615, 652],
      ["Irish Sea", 228, 410],
      ["Ireland", 24, 382],
    ],
  },
  {
    id: "north",
    towns: [
      ["Manchester", 384, 398],
      ["Liverpool", 335, 390, -1],
      ["Leeds", 430, 434],
      ["Lancaster", 348, 462, -1],
      ["Kendal", 351, 493, -1],
      ["Carlisle", 340, 556],
      ["Preston", 354, 429, -1],
      ["Newcastle", 425, 564],
      ["Skipton", 399, 452],
      ["Darlington", 429, 515],
      ["Blackpool", 331, 436, -1],
      ["Keswick", 327, 523, -1],
    ],
    regions: [
      ["Lake District", 325, 510],
      ["Yorkshire Dales", 401, 501],
      ["Pennines", 393, 536],
      ["Irish Sea", 286, 463],
    ],
  },
  {
    id: "dales",
    towns: [
      ["Kirkby Lonsdale", 361.1, 478.8, -1],
      ["Ingleton", 369.5, 473.3],
      ["Dent", 370.5, 487],
      ["Sedbergh", 365.8, 492.1],
      ["Leck", 364.4, 476.8, -1],
      ["Clapham", 374.5, 469.3],
      ["Bentham", 366.7, 469.3, -1],
      ["Barbon", 362.9, 482.5, -1],
      ["Ribblehead", 376.5, 479.2],
    ],
    regions: [
      ["Ingleborough", 374.1, 474.6],
      ["Whernside", 373.8, 481.4],
      ["Lune valley", 356.7, 484.8],
      ["Dentdale", 374.2, 488.6],
    ],
  },
];

const places = [];
const known = new Set();
maps.forEach(({ towns, regions }, level) => {
  for (const [name, e, n, side] of [...towns, ...regions]) {
    if (known.has(name)) continue;
    known.add(name);
    const el = document.createElement("span");
    const region = side === undefined && regions.some((r) => r[0] === name);
    el.className = region ? "district" : side === -1 ? "town left" : "town";
    el.textContent = name;
    $("places").append(el);
    places.push({ el, level, e, n, region, side });
  }
});
const marker = $("caveMarker");
marker.onclick = () => {
  clearPick();
  $("region").selectedIndex = 0;
  $("jump").value = "";
  overview();
};
export function placeContext(top, bottom) {
  const { width, height, span, sidebar } = view;
  const national = span > 48000;
  document.body.classList.toggle("wide", national);
  $("labels").style.opacity = 1 - blend(11000, 20500, span);
  $("pins").hidden = national;
  const [mx, my] = project(0, 0, 300);
  const right = width - 10;
  const upper = top + 48,
    lower = height - bottom - 50;
  marker.hidden = !national || my < upper || my > lower || mx < sidebar + 10 || mx > right;
  marker.style.left = mx + "px";
  marker.style.top = my + "px";
  marker.classList.toggle("left", mx > width - 165);
  const boxes = [];
  if (!marker.hidden)
    boxes.push([
      mx - (mx > width - 165 ? 155 : 12),
      my - 23,
      mx + (mx > width - 165 ? 12 : 155),
      my + 11,
    ]);
  else boxes.push([mx - 65, my - 48, mx + 65, my + 48]);
  for (const { el, level, e, n, region, side } of places) {
    el.hidden = true;
    if (!$("names").checked || span < 10000 || Math.abs(view.tilt) < 0.1) continue;
    const [x, y] = project((e - 367) * 1000, (n - 479) * 1000, 0);
    const [min, max] = [
      [175000, Infinity],
      [29000, 800000],
      [11000, 135000],
    ][level];
    if (span < min || span > max) continue;
    const w = el.textContent.length * (region ? 8 : 7.3) + 10;
    const left = x - (region ? w / 2 : side === -1 ? w : 0);
    const box = [left, y - 11, left + w, y + 11];
    if (
      left < sidebar + 6 ||
      left + w > right ||
      y < upper ||
      y > lower ||
      boxes.some(([a, b, c, d]) => box[0] < c && box[2] > a && box[1] < d && box[3] > b)
    )
      continue;
    boxes.push(box);
    el.hidden = false;
    el.style.left = x + "px";
    el.style.top = y + "px";
  }
}

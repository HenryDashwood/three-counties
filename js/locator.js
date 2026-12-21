import { $ } from "./scene.js";
import { surveys } from "./data.js";
import { stop } from "./history.js";

// British National Grid kilometres. Each backdrop is north-up, with equal x and y scales.
// Labels refer to approximate town centres or landscape features.
const maps = [
  {
    id: "britain",
    west: -130,
    north: 1260,
    span: 910,
    width: 364,
    scale: 200,
    towns: [
      ["London", 530, 180],
      ["Cardiff", 318, 176, -1],
      ["Edinburgh", 326, 674],
      ["Glasgow", 259, 665, -1],
      ["Birmingham", 407, 287],
      ["Manchester", 384, 398],
      ["Newcastle", 425, 564],
      ["Belfast", 146, 529, -1],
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
    ],
  },
  {
    id: "north",
    west: 255,
    north: 591,
    span: 224,
    width: 520,
    scale: 50,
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
      ["Yorkshire Dales", 401, 498],
      ["Pennines", 393, 536],
      ["Irish Sea", 286, 463],
    ],
  },
  {
    id: "dales",
    west: 350,
    north: 496,
    span: 34,
    width: 520,
    scale: 5,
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

function drawMap({ id, west, north, span, width, scale, towns, regions }, index) {
  const svg = $(id + "Map");
  const k = width / span;
  const x = (e) => (e - west) * k,
    y = (n) => (north - n) * k;
  function add(tag, attrs, label) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (label) el.textContent = label;
    svg.append(el);
    return el;
  }
  for (const [label, e, n] of regions)
    add("text", { x: x(e), y: y(n), class: "landscape", "text-anchor": "middle" }, label);
  for (const [label, e, n, side = 1] of towns) {
    add("circle", { cx: x(e), cy: y(n), r: 2.7, class: "town" });
    add(
      "text",
      { x: x(e) + side * 6, y: y(n) + 4, "text-anchor": side === 1 ? "start" : "end" },
      label,
    );
  }
  const cx = x(367),
    cy = y(479);
  if (index === 2) {
    // The detailed 3D terrain covers a 6.4 km square centred on the same grid point.
    add("rect", {
      x: cx - 3.2 * k,
      y: cy - 3.2 * k,
      width: 6.4 * k,
      height: 6.4 * k,
      class: "extent",
    });
    // Project the same passage endpoints as the viewer, from metres to grid kilometres.
    let path = "";
    for (const layer of [0, 1, 2, 3, 5, 7, 8]) {
      const points = surveys[layer];
      for (let i = 0; i < points.length; i += 3) {
        const px = cx + (k * points[i]) / 1000,
          py = cy - (k * points[i + 1]) / 1000;
        path += (i % 6 === 0 ? "M" : "L") + px.toFixed(2) + " " + py.toFixed(2);
      }
    }
    add("path", { d: path, class: "passage" });
  } else {
    const next = maps[index + 1];
    add("rect", {
      x: x(next.west),
      y: y(next.north),
      width: k * next.span,
      height: k * next.span,
      class: "extent",
    });
    add("circle", { cx, cy, r: 5, class: "system" });
  }
  const dx = index === 0 ? 30 : index === 1 ? 53 : 43,
    dy = index === 2 ? -55 : -15;
  add("path", { d: `M${cx + 3} ${cy}l${dx} ${dy}h8`, class: "pointer" });
  add("text", { x: cx + dx + 15, y: cy + dy + 5, class: "location-name" }, "Three Counties");
  add("path", { d: `M16 500v5h${scale * k}v-5`, class: "distance" });
  add("text", { x: 16, y: 495 }, scale + " km");
}

const dialog = $("locator");
const choices = [...dialog.querySelectorAll("[data-area]")];
const narrow = matchMedia("(max-width: 780px)");
function choose(index) {
  dialog.dataset.level = index;
  $("locationHelp").textContent = [
    "Select the map to see northern England.",
    "Select the regional map to see the passages.",
    "Select the passages to open the north-up 3D plan.",
  ][index];
  choices.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
}
choices.forEach((button, i) => (button.onclick = () => choose(i)));
$("locationBtn").onclick = () => {
  stop();
  if (!$("britainMap").childElementCount) maps.forEach(drawMap);
  choose(narrow.matches ? 0 : 1);
  dialog.showModal();
};
$("national").onclick = () => choose(1);
$("regional").onclick = () => choose(2);
$("localMap").onclick = () => {
  dialog.close();
  $("map").click();
  $("reset").click();
  $("plan").click();
};
dialog.addEventListener("keydown", (e) => e.stopPropagation());
narrow.addEventListener("change", () => {
  if (!narrow.matches && dialog.dataset.level === "0") choose(1);
});

// A shared link can open the locator directly without changing the default 3D view.
function openFromLink() {
  if (window.location.hash === "#location" && !dialog.open) $("locationBtn").click();
}
window.addEventListener("hashchange", openFromLink);
openFromLink();

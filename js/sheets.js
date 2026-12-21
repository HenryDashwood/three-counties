import { $ } from "./scene.js";
import { stop, sources, events, stage } from "./history.js";
import { sheetsData } from "./data.js";
import { refreshChoices } from "./menus.js";
let sheetIndex = 0;
sheetsData.forEach(([y, n, url, img, id], i) => {
  $("sheetlist").add(new Option(y + "  " + n + " · " + id, i));
  sources[id] = ["CaveMaps · " + id, url];
});
function showSheet(i) {
  stop();
  sheetIndex = (i + sheetsData.length) % sheetsData.length;
  const [year, name, url, img, id, note] = sheetsData[sheetIndex];
  $("sheetlist").value = sheetIndex;
  $("scan").src = img;
  $("scan").alt = name;
  $("sheetnote").textContent =
    note ||
    "Catalogue year " + year + ". Check the title block for survey dates and later revisions.";
  $("original").href = url;
  $("original").textContent =
    "Open full sheet · " + (/^\d+$/.test(id) ? "CaveMaps " : "") + id + " ↗";
  refreshChoices();
  if (!$("sheets").open) $("sheets").showModal();
}
$("sheetlist").onchange = (e) => showSheet(+e.target.value);
$("prevsheet").onclick = () => showSheet(sheetIndex - 1);
$("nextsheet").onclick = () => showSheet(sheetIndex + 1);
$("plans").onclick = () => {
  const year = events[stage][0];
  let n = sheetsData.findIndex((a) => a[0] >= year);
  showSheet(n < 0 ? sheetsData.length - 1 : n);
};
$("match").onclick = () => showSheet(+$("match").dataset.i);
for (let id of ["scan", "photoImg"]) {
  let img = $(id);
  img.onerror = () => {
    img.hidden = true;
    $(id + "err").hidden = false;
  };
  img.onload = () => {
    img.hidden = false;
    $(id + "err").hidden = true;
  };
}

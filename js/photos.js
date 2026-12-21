import { $, view, draw, Vector3 } from "./scene.js";
import { overview, resize, project } from "./camera.js";
import { photos } from "./data.js";
import { caves, clearPick } from "./caves.js";
import { stop, historyMode } from "./history.js";
let photoReturn = null;
const samePoint = photos.map((photo) =>
  photos.map((p, i) => (p[7].join() == photo[7].join() ? i : -1)).filter((i) => i >= 0),
);
function anotherView() {
  const group = samePoint[view.photoIndex];
  showPhoto(group[(group.indexOf(view.photoIndex) + 1) % group.length]);
}
$("another").onclick = anotherView;
const locators = photos.map(([name, s, y, url, src, credit, note, pt], i) => {
  const pin = document.createElement("button");
  pin.className = "picpin";
  pin.textContent = i + 1;
  pin.title = name + (samePoint[i].length > 1 ? " · " + samePoint[i].length + " photos here" : "");
  pin.setAttribute("aria-label", pin.title);
  pin.hidden = true;
  pin.onclick = () =>
    view.photoIndex === i && samePoint[i].length > 1 ? anotherView() : showPhoto(i);
  $("pins").append(pin);
  $("photolist").add(new Option(i + 1 + "  " + name, i));
  return pin;
});
function positionPhotos() {
  if (view.photoIndex < 0) return;
  let taken = [];
  for (let i of [
    view.photoIndex,
    ...locators.map((_, j) => j).filter((j) => j != view.photoIndex),
  ]) {
    let b = locators[i],
      [x, y] = project(...photos[i][7]);
    b.hidden =
      x < view.sidebar + 14 ||
      x > view.width - 15 ||
      y < 80 ||
      y > view.height - (view.width <= 780 ? $("photoCard").offsetHeight : 0) - 15 ||
      taken.some(([u, v]) => Math.hypot(x - u, y - v) < 30);
    if (!b.hidden) {
      taken.push([x, y]);
      b.style.left = x + "px";
      b.style.top = y + "px";
    }
  }
}
function showPhoto(i) {
  stop();
  clearPick();
  if (view.photoIndex < 0) {
    photoReturn = {
      focus: view.focus.clone(),
      azimuth: view.azimuth,
      tilt: view.tilt,
      span: view.span,
      was: view.historical,
    };
    historyMode(false);
    caves.slice(0, 9).forEach((o) => (o.visible = true));
  }
  view.photoIndex = (i + photos.length) % photos.length;
  let [name, s, y, url, src, credit, note, pt] = photos[view.photoIndex];
  $("photolist").value = view.photoIndex;
  $("photoCard").hidden = false;
  $("photoImg").style.visibility = "hidden";
  $("photoImg").addEventListener(
    "load",
    () => {
      $("photoImg").style.visibility = "visible";
    },
    { once: true },
  );
  $("photoTitle").textContent = name;
  $("photoImg").alt = name;
  $("photoImg").src = url;
  $("photoNote").textContent = y + " · " + note;
  $("station").textContent =
    "Survey reference " + s + " · " + Math.round(pt[2]) + " m above sea level";
  $("photoSrc").href = src;
  $("photoSrc").textContent = credit + " ↗";
  document.body.classList.add("photos");
  $("pics").classList.add("on");
  $("map").classList.remove("on");
  $("map").setAttribute("aria-pressed", false);
  $("pics").setAttribute("aria-pressed", true);
  let group = samePoint[view.photoIndex];
  $("another").hidden = group.length < 2;
  $("another").textContent =
    "Next view here (" + (group.indexOf(view.photoIndex) + 1) + " of " + group.length + ")";
  $("counter").textContent = view.photoIndex + 1 + " of " + photos.length;
  $("imgCaption").textContent = name + " · " + credit;
  if ($("zoomPhoto").open) $("largeImg").src = url;
  document.querySelector("aside").scrollTop = 0;
  resize();
  locators.forEach((b, j) => b.classList.toggle("chosen", j === view.photoIndex));
  view.focus = new Vector3(...pt);
  view.span = 740;
  view.azimuth = -0.48;
  view.tilt = 0.74;

  document.querySelector("aside").classList.remove("show");
  draw();
}
function closePhoto(restore = true) {
  if (view.photoIndex < 0) return;
  document.body.classList.remove("photos");
  $("pics").classList.remove("on");
  $("pics").setAttribute("aria-pressed", false);
  $("map").classList.add("on");
  $("map").setAttribute("aria-pressed", true);
  view.photoIndex = -1;
  resize();
  locators.forEach((b) => (b.hidden = true));
  $("photoCard").hidden = true;
  caves.slice(0, 9).forEach((o, i) => (o.visible = $("layers").children[i].firstChild.checked));
  if (restore) {
    historyMode(photoReturn.was);
    ({ focus: view.focus, azimuth: view.azimuth, tilt: view.tilt, span: view.span } = photoReturn);
  }
  draw();
}
$("pics").onclick = () => (view.photoIndex < 0 ? showPhoto(0) : closePhoto());
$("photolist").onchange = (e) => showPhoto(+e.target.value);
$("prevphoto").onclick = () => showPhoto(view.photoIndex - 1);
$("nextphoto").onclick = () => showPhoto(view.photoIndex + 1);
$("exitphoto").onclick = () => {
  closePhoto(false);
  historyMode(false);
  overview();
};
$("photoLink").onclick = () => {
  $("largeImg").src = photos[view.photoIndex][3];
  $("zoomPhoto").showModal();
};
$("lclose").onclick = () => $("zoomPhoto").close();
$("lprev").onclick = () => $("prevphoto").click();
$("lnext").onclick = () => $("nextphoto").click();
document.addEventListener("keydown", (e) => {
  if (view.photoIndex < 0 || e.target.tagName == "SELECT" || $("guide").open || $("sheets").open)
    return;
  if (e.key == "ArrowLeft" || e.key == "ArrowRight") {
    e.preventDefault();
    showPhoto(view.photoIndex + (e.key == "ArrowRight" ? 1 : -1));
  }
});
$("allphotos").onclick = () => {
  overview();
  draw();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("zoomPhoto").open && !$("guide").open && !$("sheets").open)
    closePhoto();
});

export { positionPhotos, closePhoto };

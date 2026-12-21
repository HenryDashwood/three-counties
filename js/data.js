// Hosted pages load each resource independently. The offline exporter embeds the same JSON.
const embedded = document.getElementById("offline-data");
const snapshot = embedded ? JSON.parse(embedded.textContent) : null;
async function load(name) {
  if (snapshot) return snapshot[name];
  const folder = name === "elevations" ? "images/" : "data/";
  const res = await fetch(folder + name + ".json");
  if (!res.ok) throw new Error(name + " data returned HTTP " + res.status);
  return res.json();
}
export const [
  heights,
  geography,
  surveys,
  entrances,
  profiles,
  explore,
  record,
  sheetsData,
  photos,
  elevations,
] = await Promise.all(
  [
    "terrain",
    "geography",
    "surveys",
    "entrances",
    "profiles",
    "history",
    "records",
    "sheets",
    "photos",
    "elevations",
  ].map(load),
);

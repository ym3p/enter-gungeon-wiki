// Direct titles lookup for mob pages on RU wiki.
const API = "https://enter-the-gungeon.fandom.com/ru/api.php";
const NAMES = ["Bullet Kin","Keybullet Kin","Chance Kin","Veteran Bullet Kin","Veteran Shotgun Kin","Blue Bookllet","Green Bookllet","Booklet"];

async function j(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

const fs = await import("node:fs");
const prev = fs.existsSync("scripts/mobs-wiki.json") ? JSON.parse(fs.readFileSync("scripts/mobs-wiki.json", "utf8")) : {};

for (const name of NAMES) {
  try {
    const q = await j(`${API}?action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(name)}&redirects=1&format=json`);
    const page = Object.values(q.query.pages)[0];
    if (!page || page.missing !== undefined) { console.log(`${name}: MISSING`); prev[name] = { found: false }; continue; }
    const wt = page.revisions?.[0]?.slots?.main?.["*"] || "";
    const intro = wt.replace(/\[\[File:[^\]]*\]\]/gi, "").replace(/\{\{[^{}]*\}\}/g, "").split("\n").filter(l => l.trim() && !l.startsWith("{|") && !l.startsWith("|") && !l.startsWith("!")).slice(0, 8).join(" ").slice(0, 800);
    prev[name] = { found: true, title: page.title, pageid: page.pageid, url: `https://enter-the-gungeon.fandom.com/ru/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`, intro };
    console.log(`${name} -> ${page.title} (pid ${page.pageid}) :: ${intro.slice(0, 200)}`);
  } catch (e) {
    console.log(`${name}: ERROR ${e}`);
    prev[name] = { found: false, error: String(e) };
  }
}
fs.writeFileSync("scripts/mobs-wiki.json", JSON.stringify(prev, null, 2));
console.log("saved");
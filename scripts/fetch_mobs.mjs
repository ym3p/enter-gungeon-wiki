// Fetch RU wiki pages for cursed-mob examples: title, url, intro wikitext.
const API = "https://enter-the-gungeon.fandom.com/ru/api.php";
const NAMES = ["Bullet Kin","Keybullet Kin","Chance Kin","Veteran Bullet Kin","Veteran Shotgun Kin","Blue Bookllet","Green Bookllet","Bookllet"];

async function j(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

const out = {};
for (const name of NAMES) {
  try {
    const s = await j(`${API}?action=opensearch&search=${encodeURIComponent(name)}&limit=5&format=json`);
    const titles = s[1] || [];
    const hit = titles[0];
    if (!hit) { out[name] = { found: false }; console.log(`${name}: NOT FOUND`); continue; }
    const q = await j(`${API}?action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(hit)}&redirects=1&format=json`);
    const page = Object.values(q.query.pages)[0];
    const wt = page?.revisions?.[0]?.slots?.main?.["*"] || "";
    const intro = wt.replace(/\[\[File:[^\]]*\]\]\s*/g, "").replace(/\{\{[^}]*\}\}/g, "").replace(/\[\|(?:File:)?[^\]|]*\]\|(?:[^[\]|]*)\]\]/g, "").split("\n").filter(l => l.trim() && !l.startsWith("{|") && !l.startsWith("!") && !l.startsWith("|")).slice(0, 6).join(" ").slice(0, 700);
    out[name] = { found: true, title: hit, pageid: page.pageid, url: `https://enter-the-gungeon.fandom.com/ru/wiki/${encodeURIComponent(hit.replace(/ /g, "_"))}`, intro };
    console.log(`${name} -> ${hit} (pid ${page.pageid}) :: ${intro.slice(0, 160)}`);
  } catch (e) {
    out[name] = { found: false, error: String(e) };
    console.log(`${name}: ERROR ${e}`);
  }
}
const fs = await import("node:fs");
fs.writeFileSync("scripts/mobs-wiki.json", JSON.stringify(out, null, 2));
console.log("saved scripts/mobs-wiki.json");
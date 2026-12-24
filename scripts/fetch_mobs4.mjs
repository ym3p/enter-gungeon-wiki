const API = "https://enter-the-gungeon.fandom.com/ru/api.php";
const TITLES = ["Патронщик","Ключ-патронщик","Патронщик Удачи","Патронщик-Ветеран","Ветеран-Дробовщик","Синяя Книженция","Зелёная Книженция"];
const fs = await import("node:fs");

function clean(t) {
  return t
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[File:[^\]]*\]\]/gi, "")
    .replace(/<gallery>[\s\S]*?<\/gallery>/gi, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'''/g, "")
    .replace(/\[\d+\]/g, "")
    .replace(/\[\s*Прим\.[^\]]*\]/g, "")
    .split("\n").map(s => s.trim()).filter(s => s && !/^[{|!]/.test(s));
}

const out = {};
for (const t of TITLES) {
  const r = await fetch(`${API}?action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(t)}&redirects=1&format=json`);
  const d = await r.json();
  const page = Object.values(d.query.pages)[0];
  if (!page || page.missing !== undefined) { console.log(`${t}: MISSING`); continue; }
  const wt = page.revisions[0].slots.main["*"];
  // infobox fields
  const box = {};
  const boxEnd = wt.indexOf("\n==");
  const head = wt.slice(0, boxEnd > 0 ? boxEnd : wt.length);
  for (const m of head.matchAll(/\|([^=|]+)=([\s\S]*?)(?=\n\||\n$)/g)) box[m[1].trim()] = m[2].trim();
  // description section
  let desc = "";
  const dm = wt.match(/==\s*Описание\s*==([\s\S]*?)(?=\n==)/);
  if (dm) desc = clean(dm[1]).join("\n");
  else {
    const body = wt.slice(boxEnd > 0 ? boxEnd : 0);
    const firstSec = body.split("\n==")[0];
    desc = clean(firstSec).filter(l => l.length > 40).join("\n");
  }
  out[t] = {
    pageid: page.pageid,
    url: `https://enter-the-gungeon.fandom.com/ru/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    infobox: box,
    desc: desc.slice(0, 1200)
  };
  console.log(`=== ${t}`);
  console.log(desc.slice(0, 400));
  console.log("");
}
fs.writeFileSync("scripts/mobs-wiki.json", JSON.stringify(out, null, 2));
console.log("saved");
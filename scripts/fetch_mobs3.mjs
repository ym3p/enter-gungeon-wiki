const API = "https://enter-the-gungeon.fandom.com/ru/api.php";
const TITLES = ["Патронщик","Ключ-патронщик","Патронщик Удачи","Патронщик-Ветеран","Ветеран-Дробовщик","Синяя Книженция","Зелёная Книженция","Книженция"];
const fs = await import("node:fs");
const out = {};
for (const t of TITLES) {
  const r = await fetch(`${API}?action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(t)}&redirects=1&format=json`);
  const d = await r.json();
  const page = Object.values(d.query.pages)[0];
  if (!page || page.missing !== undefined) { console.log(`${t}: MISSING`); continue; }
  const wt = page.revisions?.[0]?.slots?.main?.["*"] || "";
  // intro = text before first infobox/template and before ==sections
  const introRaw = wt.split(/^==/m)[0];
  const intro = introRaw
    .replace(/\{\{Infobox[^}]*\}\}/gis, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[File:[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("{|") && !s.startsWith("|") && !s.startsWith("!")).join(" ")
    .slice(0, 900);
  out[page.title] = { pageid: page.pageid, url: `https://enter-the-gungeon.fandom.com/ru/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`, intro };
  console.log(`=== ${page.title} (pid ${page.pageid})`);
  console.log(intro.slice(0, 500));
}
fs.writeFileSync("scripts/mobs-wiki.json", JSON.stringify(out, null, 2));
console.log("saved");
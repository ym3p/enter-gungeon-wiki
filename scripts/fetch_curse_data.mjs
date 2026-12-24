// Fetches cursed item data from the RU Enter the Gungeon Fandom wiki.
// Output: scripts/curse-wiki-data.json
import { writeFileSync } from "node:fs";

const API = "https://enter-the-gungeon.fandom.com/ru/api.php";

async function getJSON(url) {
  const res = await fetch(url, { headers: { "User-Agent": "etg-wiki-builder/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

// 1. Category members
const cat = await getJSON(`${API}?action=query&list=categorymembers&cmtitle=${encodeURIComponent("Категория:Проклятые")}&cmlimit=100&format=json`);
const pages = cat.query.categorymembers.map((m) => m.title);
console.log("Category pages:", pages.length);

// 2. Batch-fetch wikitext
const items = [];
const BATCH = 8;
for (let i = 0; i < pages.length; i += BATCH) {
  const titles = pages.slice(i, i + BATCH).map(encodeURIComponent).join("|");
  const q = await getJSON(`${API}?action=query&prop=revisions&rvprop=content&rvslots=main&titles=${titles}&format=json&redirects=1`);
  for (const p of Object.values(q.query.pages)) {
    if (!p.revisions) continue;
    const wt = p.revisions[0].slots.main["*"] || "";
    const title = p.title;

    // English name from gamepedia link in body: "англ. [https://enterthegungeon.gamepedia.com/Name Name]"
    let en = "";
    const enMatch = wt.match(/gamepedia\.com\/([A-Za-z0-9_%-]+)\s+([^\]]+)\]/);
    if (enMatch) en = enMatch[2].trim();

    // Template kind (first {{...}} token)
    const tplMatch = wt.match(/^\{\{([^|}]+)/);
    const tpl = tplMatch ? tplMatch[1].trim() : "";

    // Quality letter
    const qMatch = wt.match(/Качество\s*=\s*\[\[Файл:([ABCD]) Quality Item\.png/);
    const quality = qMatch ? qMatch[1] : "";

    // In-game (Patronomicon) description
    let desc = "";
    const dMatch = wt.match(/Описание в Патроннике\s*=\s*([\s\S]*?)(?=\n\||\n\s*\|\})/);
    if (dMatch) desc = dMatch[1].replace(/\n+/g, " ").trim();

    // First prose paragraph after the infobox (== Описание == section or leading text)
    let body = "";
    const bodyMatch = wt.match(/==\s*(?:Описание|Эффект(?:ы)?)\s*==\s*\n([\s\S]*?)(?=\n==|\n\{\{Нав|\Z|$)/);
    if (bodyMatch) body = bodyMatch[1];
    body = body.replace(/\{\{[^}]*\}\}/g, "").replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
      .replace(/\[\[[^\]]+\]\]/g, "").replace(/'{2,}/g, "").replace(/https?:\/\/\S+/g, "")
      .replace(/\n{2,}/g, "\n").trim();
    const firstPara = body.split("\n").filter(Boolean).slice(0, 6).join(" ").slice(0, 600);

    // Curse value mention like "+1" / "на 1"
    const curseMatch = body.match(/прокляти[яи]\s*(?:на)?\s*([0-9]+(?:\.[0-9]+)?)/i);

    items.push({
      pageid: p.pageid, title, en, tpl, quality, desc, firstPara,
      curseHint: curseMatch ? curseMatch[1] : "",
      url: `https://enter-the-gungeon.fandom.com/ru/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
    });
  }
}

writeFileSync(new URL("./curse-wiki-data.json", import.meta.url), JSON.stringify(items, null, 2), "utf8");
console.log("Saved", items.length, "items");
for (const it of items) console.log(`${it.title} | ${it.en} | ${it.tpl} | Q:${it.quality} | +${it.curseHint}`);
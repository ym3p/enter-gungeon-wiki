// Генерирует src/data/cursedItems.js из curse-wiki-data.json (данные русской вики).
// Никаких выдуманных описаний: берём только то, что распарсено с вики.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "scripts", "curse-wiki-data.json"), "utf8"));
const byTitle = new Map(data.map((d) => [d.title, d]));

// чип -> страница русской вики
const MAP = [
  ["Big Boy +1", 'Большая "шишка"'],
  ["Blank Bullets +1.5", "Пуля-пустышка"],
  ["Blood Brooch +1", "Кровавая брошь"],
  ["Bracket Key +1", "Ключ-кронштейн"],
  ["Cursed Bullets +1", "Проклятые пули"],
  ["Elder Blank +2", "Старейшая пустышка"],
  ["Holey Grail +1", "Дырявый Грааль"],
  ["Katana Bullets +1", "Пули-катаны"],
  ["Knife Shield +1", "Ножевой щит"],
  ["Lament Configurum +1", "Жалобная песнь"],
  ["Scouter +1", "Сканер"],
  ["Shelleton Key +1", "Скелетроновый ключ"],
  ["Sixth Chamber +2", "Шестой зал (предмет)"],
  ["Yellow Chamber +2", "Жёлтый зал"],
  ["Boxing Glove +1", "Боксёрская перчатка"],
  ["Casey +2", "Кейси"],
  ["Excaliber +2.5", "Эскалибр"],
  ["Fightsabre +2", "Мечепушка"],
  ["Huntsman +1", "Егерь"],
  ["Shellegun +1", "Скелепушка"],
  ["Stone Dome +1", "Каменный купол"],
  ["Unicorn Horn +1", "Рог единорога"],
  ["Wood Beam +1", "Деревянная балка"],
  ["Finished Gun +5", null], // ручная запись ниже
];

const TYPE_MAP = {
  "Характеристики оружия": "Оружие",
  "Активный предмет2": "Активный предмет",
  "Активный предмет": "Активный предмет",
  "Пассивный_предмет": "Пассивный предмет",
  "Пассивный предмет": "Пассивный предмет",
  "Характеристики_оружия": "Оружие",
};

// Ручные уточнения типа (факты, не описания)
const TYPE_OVERRIDE = { "Скелепушка": "Оружие" };

function clean(s) {
  if (!s) return "";
  return String(s)
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/\[\[(?:Файл|File):[^\]|]*\|?([^\]]*)\]\]/gi, " ")
    .replace(/\[\[([^\]|]*)\]\]/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\*+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const items = {};
const missing = [];

for (const [chip, title] of MAP) {
  const curse = chip.match(/\+([\d.]+)$/)?.[1] ?? "+0";
  if (!title) continue; // ручная запись ниже
  const w = byTitle.get(title);
  if (!w) { missing.push(chip + " -> " + title); continue; }
  items[chip] = {
    chip,
    ru: w.title.replace(" (предмет)", ""),
    en: w.en || "",
    quality: clean(w.quality),
    type: TYPE_OVERRIDE[w.title] || TYPE_MAP[w.tpl] || clean(w.tpl).replace(/_/g, " ") || "Предмет",
    curse: "+" + curse,
    desc: clean(w.desc) || clean(w.firstPara),
    url: w.url,
  };
}

// Finished Gun — «Законченная пушка» (страница 25722, wikitext загружен вручную)
items["Finished Gun +5"] = {
  chip: "Finished Gun +5",
  ru: "Законченная пушка",
  en: "Finished Gun",
  quality: "D / S",
  type: "Оружие",
  curse: "+5",
  desc: "Одна пушка, что править всеми. Законченная пушка — мощный револьвер, стреляющий рикошетящими пулями; последний патрон в магазине является прозрачной белой сферой, которая пробивает врагов насквозь и наносит повышенный урон. При подборе увеличивает показатель проклятия на 5 единиц. После получения у игрока будет бесконечный боезапас. Чтобы открыть это оружие, нужно получить все предметы и оружие, кроме Второго номера и Мощной дракопушки.",
  url: "https://enter-the-gungeon.fandom.com/ru/wiki/%D0%97%D0%B0%D0%BA%D0%BE%D0%BD%D1%87%D0%B5%D0%BD%D0%BD%D0%B0%D1%8F_%D0%BF%D1%83%D1%88%D0%BA%D0%B0",
};

// Casey — есть запись на сайте
items["Casey +2"].site = "weapons/casey";

if (missing.length) {
  console.error("MISSING:", missing.join(", "));
  process.exit(1);
}

const lines = Object.values(items).map((it) =>
  "  " + JSON.stringify(it.chip) + ": " + JSON.stringify(it, null, 0).replace(/^\{|^\S+/, "").replace(/\}$/, "").trim(),
);
// Проще и надёжнее — выводим целиком объекты
const body = Object.values(items)
  .map((it) => "  " + JSON.stringify(it.chip) + ": " + JSON.stringify(it))
  .join(",\n");

const out = `// Данные проклятых предметов — только с русской вики (enter-the-gungeon.fandom.com/ru).
// Сгенерировано scripts/make_cursed_items.mjs из curse-wiki-data.json. Не выдумывать.
export const CURSED_ITEMS = {
${body},
};
`;

fs.writeFileSync(path.join(root, "src", "data", "cursedItems.js"), out, "utf8");
console.log("OK, wrote", Object.keys(items).length, "items -> src/data/cursedItems.js");
for (const it of Object.values(items)) console.log(it.chip, "|", it.ru, "|", it.quality, "|", it.type, "| desc:", it.desc.slice(0, 60));
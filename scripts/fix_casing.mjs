import fs from "node:fs";
const p = "src/data/gameData.js";
let s = fs.readFileSync(p, "utf8");
const before = s.length;

// shells line: unique context "summary:\"Основная валюта Ганжона"
const i = s.indexOf('image:"images/Casing.webp", summary:"Основная валюта');
if (i < 0) throw new Error("shells anchor not found");
s = s.replace('image:"images/Casing.webp", summary:"Основная валюта',
              'image:"images/casings_currency.svg", summary:"Основная валюта');

// gold-shell line
const j = s.indexOf('image:"images/Casing.webp", summary:"Особая гильза');
if (j < 0) throw new Error("gold-shell anchor not found");
s = s.replace('image:"images/Casing.webp", summary:"Особая гильза',
              'image:"images/gold_casing.svg", summary:"Особая гильза');

// ammo entry: clarify full vs partial refill, wiki-sourced from "Подбираемый предмет"
const ammoAnchor = 'description:"Полностью или частично восстанавливает патроны экипированного оружия. Важен для оружий с малым боезапасом."';
if (!s.includes(ammoAnchor)) throw new Error("ammo anchor not found");
s = s.replace(ammoAnchor,
  'description:"Коробка с патронами восстанавливает боезапас. Зелёная коробка при подборе восстанавливает боезапас текущего оружия. Красная коробка пополняет запас текущего оружия на 50%, а оставшегося оружия в инвентаре — на 20%. Нельзя подобрать, если выбрано оружие с полным либо бесконечным боезапасом."');

const ammoDescEn = 'descriptionEn:"Fully or partially restores ammo of the equipped gun. Important for low-ammo weapons."';
if (!s.includes(ammoDescEn)) throw new Error("ammo EN anchor not found");
s = s.replace(ammoDescEn,
  'descriptionEn:"The ammo box restores ammo reserve. The green box refills the current weapon\'s ammo on pickup. The red box refills the current weapon by 50% and the other weapons in inventory by 20%. You cannot pick it up while the selected weapon has full or infinite ammo."');

fs.writeFileSync(p, s, "utf8");
console.log("OK", before, "->", s.length, "| Casing.webp left:", (s.match(/Casing\.webp/g) || []).length);
import { entries } from "../src/data/gameData.js";
import fs from "fs";
const out = {};
for (const e of entries) {
  const o = {};
  for (const f of ["notes","tactics","rewards","effects","synergies","obtain","location","unlock","stats","type","rarity","floor"]) {
    const v = e[f];
    if (v != null && v !== "" && !(Array.isArray(v) && v.length === 0)) o[f] = v;
  }
  if (Object.keys(o).length) out[e.id] = o;
}
fs.writeFileSync("F:/project etg/3/scripts/ru_dump.json", JSON.stringify(out, null, 1));
console.log("entries with ru fields:", Object.keys(out).length);


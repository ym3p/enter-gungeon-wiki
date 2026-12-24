import { entries } from '../src/data/gameData.js';
import * as ef from '../src/data/enFields.js';
const maps = { notes: ef.NOTES_EN, obtain: ef.OBTAIN_EN, location: ef.LOCATION_EN, unlock: ef.UNLOCK_EN, stats: ef.STATS_EN };
const lists = { tactics: ef.TACTICS_EN, rewards: ef.REWARDS_EN, effects: ef.EFFECTS_EN, synergies: ef.SYNERGIES_EN };
for (const [f, m] of Object.entries(maps)) {
  const missing = entries.filter(e => e[f] && !(m && m[e.id])).map(e => e.id);
  console.log(f, 'RU:', entries.filter(e => e[f]).length, 'EN:', Object.keys(m || {}).length, 'MISSING:', missing.length, missing.slice(0, 12).join(', '));
}
for (const [f, m] of Object.entries(lists)) {
  const missing = entries.filter(e => e[f] && e[f].length && !(m && m[e.id] && m[e.id].length === e[f].length)).map(e => e.id);
  console.log(f, 'RU:', entries.filter(e => e[f] && e[f].length).length, 'EN:', Object.keys(m || {}).length, 'MISSING:', missing.length, missing.slice(0, 12).join(', '));
}

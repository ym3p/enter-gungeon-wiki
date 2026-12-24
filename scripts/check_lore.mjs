import { BOSS_LORE } from '../src/data/bossLore.js';
import { entries } from '../src/data/gameData.js';
const bosses = entries.filter(e => e.category === 'bosses');
const missing = bosses.filter(b => !BOSS_LORE[b.id] || !BOSS_LORE[b.id].lore || !BOSS_LORE[b.id].loreEn).map(b => b.id);
console.log('bosses:', bosses.length, 'lore entries:', Object.keys(BOSS_LORE).length, 'missing:', missing.join(', ') || 'none');
const extra = Object.keys(BOSS_LORE).filter(id => !bosses.some(b => b.id === id));
console.log('extra ids:', extra.join(', ') || 'none');

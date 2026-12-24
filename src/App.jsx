import React, { useEffect, useMemo, useState } from "react";
import { Search, Heart, Menu, X, ChevronRight, ChevronDown, ArrowLeft, Crosshair, BookOpen, Sparkles, SlidersHorizontal, Github, Info, Shield, Swords, Languages } from "lucide-react";
import { categories, categoryNames, categoryNamesEn, entries, getEntry } from "./data/gameData";
import { NOTES_EN, OBTAIN_EN, LOCATION_EN, UNLOCK_EN, STATS_EN, TACTICS_EN, REWARDS_EN, EFFECTS_EN, SYNERGIES_EN, TYPE_EN, RARITY_EN, FLOOR_EN } from "./data/enFields";
import { BOSS_LORE } from "./data/bossLore";
import { NPC_LORE } from "./data/npcLore";
import CursesPage from "./components/CursesPage";
import PastsPage from "./components/PastsPage";
import BulletPage from "./components/BulletPage";
import { PAST_ITEM, PAST_INFO } from "./data/pasts";

const readStore = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};

// Dictionaries keyed by entry id (for fields that exist only in Russian)
const EN_MAPS = { notes: NOTES_EN, obtain: OBTAIN_EN, location: LOCATION_EN, unlock: UNLOCK_EN, stats: STATS_EN };
const EN_LISTS = { tactics: TACTICS_EN, rewards: REWARDS_EN, effects: EFFECTS_EN, synergies: SYNERGIES_EN };

// lang: "ru" | "en"
// English name lives in entry.en; Russian name in entry.name
// English body text lives in field+"En" (summaryEn, descriptionEn) or in EN_MAPS/EN_LISTS keyed by id
function t(entry, field, lang) {
  if (!entry) return "";
  if (field === "name") {
    if (lang === "en") return entry.en || entry.name || "";
    return entry.name || entry.en || "";
  }
  if (lang === "en") {
    if (EN_MAPS[field] && EN_MAPS[field][entry.id]) return EN_MAPS[field][entry.id];
    return entry[field + "En"] || entry[field] || "";
  }
  // ru: prefer Russian text
  return entry[field] || entry[field + "En"] || "";
}

// List fields (tactics/rewards/effects/synergies): EN arrays keyed by entry id
function tl(entry, field, lang) {
  if (!entry) return [];
  if (lang === "en" && EN_LISTS[field] && EN_LISTS[field][entry.id]) return EN_LISTS[field][entry.id];
  return entry[field] || [];
}

// Translate a standalone Russian value (type/rarity/floor) via a lookup map
const tr = (v, map, lang) => (lang === "en" && map && map[v]) ? map[v] : v;

// --- Item mentions inside tactics text (clickable chips with mini image) ---
const MENTION_VARIANTS = (() => {
  const list = [];
  for (const e of entries) {
    if (e.category === "bosses") continue;
    if (e.id === "bullet") continue; // «Пуля» — слишком общее слово; не чипить упоминания Пули, убивающей прошлое
    const names = new Set();
    if (e.name && e.name.length >= 4) names.add(e.name);
    if (e.en && e.en.length >= 4) names.add(e.en);
    if (Array.isArray(e.aliases)) for (const a of e.aliases) if (a.length >= 4) names.add(a);
    for (const n of names) list.push({ entry: e, text: n });
  }
  list.sort((a, b) => b.text.length - a.text.length);
  return list;
})();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MENTION_RE = MENTION_VARIANTS.length
  ? new RegExp("(?<![A-Za-zА-Яа-яЁё])(" + MENTION_VARIANTS.map(v => escapeRe(v.text)).join("|") + ")(?![A-Za-zА-Яа-яЁё])", "gi")
  : null;

function MentionText({ text, lang, onMention }) {
  if (!MENTION_RE || !text) return <>{text}</>;
  const nodes = [];
  let last = 0, m, k = 0;
  MENTION_RE.lastIndex = 0;
  while ((m = MENTION_RE.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const found = MENTION_VARIANTS.find(v => v.text.toLowerCase() === m[0].toLowerCase());
    if (found) {
      nodes.push(
        <button key={k++} type="button" className="mention-chip"
          title={found.entry.en || found.entry.name}
          onClick={() => onMention(found.entry)}>
          {found.entry.image
            ? <img src={found.entry.image} alt="" onError={e => { e.target.style.display = "none"; }} />
            : <span className="mention-sym">{found.entry.symbol || "•"}</span>}
          <span>{t(found.entry, "name", lang)}</span>
        </button>
      );
    } else {
      nodes.push(m[0]);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}

function App() {
  const [route, setRoute] = useState(window.location.hash.replace("#", "") || "/");
  const [lang, setLang] = useState(() => { const v = readStore("gungeon-lang", "ru"); return v === "en" ? "en" : "ru"; });
  const [favorites, setFavorites] = useState(() => readStore("gungeon-favorites", []));
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [filter, setFilter] = useState("Все");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [dropCat, setDropCat] = useState(null);
  const [dropTab, setDropTab] = useState("chest");
  const [mention, setMention] = useState(null);

  useEffect(() => {
    const onHash = () => { setRoute(window.location.hash.replace("#", "") || "/"); setMobileOpen(false); setFavOpen(false); setDropCat(null); setMention(null); window.scrollTo(0,0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => { localStorage.setItem("gungeon-lang", JSON.stringify(lang)); }, [lang]);
  useEffect(() => { localStorage.setItem("gungeon-favorites", JSON.stringify(favorites)); }, [favorites]);

  const go = (path) => { window.location.hash = path; setMobileOpen(false); setFavOpen(false); setDropCat(null); };
  const toggleFavorite = (id) => setFavorites(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const visibleEntries = entries;
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return visibleEntries.filter(e =>
      `${e.name} ${e.en} ${e.summary || ""} ${e.summaryEn || ""} ${categoryNames[e.category]}`.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [query, visibleEntries]);

  const parts = route.split("/").filter(Boolean);
  const isDetail = parts.length === 2;
  const entry = isDetail && parts[0] !== "pasts" ? getEntry(parts[1]) : null;
  const section = parts[0] || "";
  const category = categories.find(c => c.id === section);
  const currentList = category ? visibleEntries.filter(e => e.category === category.id) : [];
  const filteredList = currentList.filter(e => {
    const matchFilter = filter === "Все" || e.rarity === filter || e.type === filter;
    const matchFavorite = !onlyFavorites || favorites.includes(e.id);
    const q = query.trim().toLowerCase();
    const matchQuery = !q || `${e.name} ${e.en} ${e.summary || ""}`.toLowerCase().includes(q);
    return matchFilter && matchFavorite && matchQuery;
  });

  useEffect(() => { setFilter("Все"); setOnlyFavorites(false); }, [route]);

  const catLabel = (c) => lang === "en" ? (c.labelEn || c.label) : c.label;

  const nav = (
    <>
      <a className={`nav-link ${route === "/" ? "active" : ""}`} href="#/">{lang === "en" ? "Home" : "Главная"}</a>
      {categories.map(c => c.dropLabel ? (
        <button
          key={c.id}
          className={`nav-link nav-drop-btn ${section === c.id ? "active" : ""}${dropCat === c.id ? " open" : ""}`}
          onClick={() => setDropCat(v => v === c.id ? null : c.id)}
        >
          {catLabel(c)}<ChevronDown size={12} className="nav-drop-caret" />
        </button>
      ) : (
        <a key={c.id} className={`nav-link ${section === c.id ? "active" : ""}`} href={`#/${c.id}`}>{catLabel(c)}</a>
      ))}
    </>
  );

  const favEntries = favorites.map(id => getEntry(id)).filter(Boolean);

  return (
    <div className="app-shell">
      <div className="topline">
        <span><span className="status-dot"/> {lang === "en" ? "PC VERSION REFERENCE" : "СПРАВОЧНИК ПО ПК-ВЕРСИИ"}</span>
        <span className="topline-right">UNOFFICIAL WIKI <span className="topline-sep">/</span> BUILD 02</span>
      </div>

      <header className="header">
        <a href="#/" className="brand">
          <div className="brand-mark"><span>G</span><i>✦</i></div>
          <div>
            <div className="brand-title">YOUR GUIDE<span>IN HELL</span></div>
            <div className="brand-sub">ENTER THE GUNGEON // FAN WIKI</div>
          </div>
        </a>
        <nav className="desktop-nav">{nav}</nav>
        <div className="header-actions">
          <label className="mode-switch" title="Language">
            <span className={lang === "ru" ? "selected" : ""} onClick={() => setLang("ru")}>RU</span>
            <span className={lang === "en" ? "selected" : ""} onClick={() => setLang("en")}>EN</span>
          </label>
          <button
            className={`icon-btn header-fav${favOpen ? " open" : ""}${favorites.length ? " has" : ""}`}
            onClick={() => setFavOpen(v => !v)}
            title={lang === "en" ? "Favorites" : "Избранное"}
            aria-label={lang === "en" ? "Favorites" : "Избранное"}
          >
            <Heart size={18} fill={favorites.length ? "currentColor" : "none"} />
            {favorites.length > 0 && <span className="fav-count">{favorites.length}</span>}
          </button>
          <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {mobileOpen && <nav className="mobile-nav">{nav}</nav>}

      {dropCat && (() => {
        const c = categories.find(x => x.id === dropCat);
        if (!c) return null;
        const isMisc = dropCat === "misc";
        const L = lang === "en";
        const shown = isMisc ? [] : entries.filter(e => e.category === dropCat).slice(0, 6);
        const miscShown = isMisc && MISC_GROUPS.some(g => g.id === dropTab)
          ? entries.filter(e => e.category === "misc" && (e.group || "chest") === dropTab)
          : [];
        return (
          <>
            <div className="nav-drop-backdrop" onClick={() => setDropCat(null)} />
            <div className={`nav-drop-panel${isMisc ? " nav-drop-panel-wide" : ""}`}>
              <div className="nav-drop-head">{c.icon} {L ? (c.dropLabelEn || c.labelEn) : (c.dropLabel || c.label)}</div>
              {isMisc && (
                <div className="nav-drop-tabs">
                  {MISC_GROUPS.map(g => (
                    <button key={g.id} className={`nav-drop-tab${dropTab === g.id ? " active" : ""}`} onClick={() => setDropTab(g.id)}>{L ? g.en : g.ru}</button>
                  ))}
                  <button className={`nav-drop-tab${dropTab === "bullet" ? " active" : ""}`} onClick={() => setDropTab("bullet")}>{L ? "Bullet" : "Пуля"}</button>
                  <button className={`nav-drop-tab${dropTab === "pasts" ? " active" : ""}`} onClick={() => setDropTab("pasts")}>{L ? "Pasts" : "Прошлое"}</button>
                </div>
              )}
              {(isMisc ? miscShown : shown).map(e => (
                <button key={e.id} className="nav-drop-item" onClick={() => go(`/${dropCat}/${e.id}`)}>
                  {e.image ? <img className="mini-img" src={e.image} alt="" loading="lazy" /> : <span className={`mini-symbol ${e.accent}`}>{e.symbol}</span>}
                  <span className="nav-drop-text">
                    <b>{t(e, "name", lang)}</b>
                    <small>{t(e, "summary", lang)}</small>
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
              {isMisc && dropTab === "bullet" && (
                <div className="nav-drop-info">
                  <img className="nav-drop-info-img" src={PAST_ITEM.image} alt="" />
                  <b>{L ? PAST_ITEM.nameEn : PAST_ITEM.name}</b>
                  <p>{L ? PAST_ITEM.textEn : PAST_ITEM.text}</p>
                  <p>{L ? PAST_ITEM.notesEn : PAST_ITEM.notes}</p>
                  <button className="nav-drop-all" onClick={() => go("/bullet")}>{L ? "Open the bullet page" : "Открыть страницу Пули"}<ChevronRight size={15} /></button>
                </div>
              )}
              {isMisc && dropTab === "pasts" && (
                <>
                  {PAST_ORDER.filter(id => PAST_INFO[id]).map(id => {
                    const p = PAST_INFO[id];
                    const ch = getEntry(id);
                    return (
                      <button key={id} className="nav-drop-item" onClick={() => go(`/pasts/${id}`)}>
                        {p.image ? <img className="mini-img" src={p.image} alt="" loading="lazy" /> : <span className="mini-symbol">☠</span>}
                        <span className="nav-drop-text">
                          <b>{ch ? t(ch, "name", lang) : (L ? p.bossEn : p.boss)}</b>
                          <small>{p.noPast ? (L ? "No past" : "Нет прошлого") : (L ? p.bossEn : p.boss)}</small>
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    );
                  })}
                  <button className="nav-drop-all" onClick={() => go("/pasts")}>{L ? "All pasts" : "Все прошлые"}<ChevronRight size={15} /></button>
                </>
              )}
              <button className="nav-drop-all" onClick={() => go(`/${dropCat}`)}>
                {L ? (c.allLabelEn || "All entries") : (c.allLabel || "Все записи")}<ChevronRight size={15} />
              </button>
            </div>
          </>
        );
      })()}

      <main>
        <div className="global-search-wrap">
          <div className="global-search">
            <Search size={18} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={lang === "en" ? "Find boss, gun, item..." : "Найти босса, оружие, предмет..."}
            />
            <kbd>⌕</kbd>
            {query && <button className="clear-search" onClick={() => setQuery("")}><X size={15} /></button>}
          </div>
          {query.trim() && (
            <div className="search-popover">
              <div className="search-heading">
                {lang === "en" ? "SEARCH RESULTS" : "РЕЗУЛЬТАТЫ ПОИСКА"} <span>{searchResults.length}</span>
              </div>
              {searchResults.length ? searchResults.map(e => (
                <button className="search-result" key={e.id} onClick={() => { go(`/${e.category}/${e.id}`); setQuery(""); }}>
                  {e.image ? <img className="mini-img" src={e.image} alt="" loading="lazy" /> : <span className={`mini-symbol ${e.accent}`}>{e.symbol}</span>}
                  <span>
                    <b>{t(e, "name", lang)}</b>
                    <small>{(lang === "en" ? categoryNamesEn : categoryNames)[e.category]} · {t(e, "summary", lang)}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              )) : (
                <div className="no-search">{lang === "en" ? "Nothing found." : "Ничего не найдено."}</div>
              )}
            </div>
          )}
        </div>

        {entry ? (
          <DetailPage entry={entry} favorites={favorites} onFavorite={toggleFavorite} go={go} lang={lang} onMention={setMention} />
        ) : category && category.id === "curses" ? (
          <CursesPage go={go} lang={lang} />
        ) : section === "pasts" ? (
          <PastsPage go={go} lang={lang} id={isDetail ? parts[1] : null} />
        ) : section === "bullet" ? (
          <BulletPage go={go} lang={lang} />
        ) : category ? (
          <CatalogPage
            category={category}
            items={filteredList}
            filter={filter}
            setFilter={setFilter}
            onlyFavorites={onlyFavorites}
            setOnlyFavorites={setOnlyFavorites}
            favorites={favorites}
            onFavorite={toggleFavorite}
            query={query}
            go={go}
            lang={lang}
          />
        ) : isDetail ? (
          <NotFound go={go} lang={lang} />
        ) : (
          <HomePage go={go} favorites={favorites} lang={lang} />
        )}
      </main>

      {favOpen && (
        <div className="fav-panel">
          <div className="fav-panel-head">
            <b>{lang === "en" ? "Favorites" : "Избранное"}</b>
            <button onClick={() => setFavOpen(false)}><X size={16} /></button>
          </div>
          {favEntries.length === 0 ? (
            <p className="fav-empty">{lang === "en" ? "No favorites yet." : "Пока пусто. Добавляйте сердечком на карточках."}</p>
          ) : (
            <div className="fav-list">
              {favEntries.map(e => (
                <button key={e.id} className="fav-item" onClick={() => go(`/${e.category}/${e.id}`)}>
                  {e.image ? <img className="mini-img" src={e.image} alt="" loading="lazy" /> : <span className={`mini-symbol ${e.accent}`}>{e.symbol}</span>}
                  <span>{t(e, "name", lang)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {mention && (
        <>
          <div className="nav-drop-backdrop" onClick={() => setMention(null)} />
          <div className="mention-pop" role="dialog" aria-label={t(mention, "name", lang)}
            onClick={() => go(`/${mention.category}/${mention.id}`)}>
            <div className="mention-pop-head">
              <span className={`detail-symbol small ${mention.accent}`}>
                {mention.image
                  ? <img src={mention.image} alt="" onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }} />
                  : null}
                <span style={{ display: mention.image ? "none" : "flex" }}>{mention.symbol || "•"}</span>
              </span>
              <span className="mention-pop-title">
                <b>{t(mention, "name", lang)}</b>
                <small>{(lang === "en" ? categoryNamesEn : categoryNames)[mention.category]}</small>
              </span>
            </div>
            <p className="mention-pop-text">{t(mention, "summary", lang)}</p>
            <span className="mention-pop-hint">{lang === "en" ? "CLICK TO OPEN FULL ENTRY" : "НАЖМИ, ЧТОБЫ ОТКРЫТЬ ПОЛНУЮ ЗАПИСЬ"}</span>
          </div>
        </>
      )}

      <footer className="footer">
        <div className="footer-brand">
          <span className="footer-emblem">G</span>
          <div><b>YOUR GUIDE IN HELL</b><small>{lang === "en" ? "UNOFFICIAL ENCYCLOPEDIA" : "НЕОФИЦИАЛЬНАЯ ЭНЦИКЛОПЕДИЯ"}</small></div>
        </div>
        <p>{lang === "en" ? "Fan learning project. Not affiliated with Dodge Roll or Devolver Digital." : "Учебный фанатский проект. Не связан с Dodge Roll или Devolver Digital."}</p>
        <span className="footer-copy">© GAME DATA // 2026</span>
      </footer>
    </div>
  );
}

function HomePage({ go, favorites, lang }) {
  const featured = entries.slice(0, 6);
  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-grid" />
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> {lang === "en" ? "FIELD RESEARCHER REFERENCE" : "ПОЛЕВОЙ СПРАВОЧНИК ИССЛЕДОВАТЕЛЯ"} <span className="eyebrow-line" /></div>
          <h1>ENTER THE<br /><em>GUNGEON</em><span className="hero-period">.</span></h1>
          <p className="hero-lead">
            {lang === "en"
              ? "Every bullet is a story. Every floor is a trial. Study the arsenal, find boss weaknesses and uncover the secrets of the Gungeon."
              : "Каждая пуля — история. Каждый этаж — испытание. Изучи арсенал, найди слабости боссов и раскрой тайны Ганжона."}
          </p>
          <div className="hero-buttons">
            <button className="primary-btn" onClick={() => go("/weapons")}>
              {lang === "en" ? "Study arsenal" : "Изучить арсенал"} <ChevronRight size={17} />
            </button>
            <button className="text-btn" onClick={() => go("/bosses")}>
              {lang === "en" ? "Bosses" : "Боссы"} <ArrowLeft size={15} />
            </button>
          </div>
          <div className="hero-meta">
            <span><i /> PC</span><span>•</span><span>{lang === "en" ? "SINGLEPLAYER" : "ОДИНОЧНОЕ"}</span><span>•</span><span>2016</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Art">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-crosshair">+</div>
          <img className="art-skull" src="images/gothic_skull_pixel.svg" alt={lang === "en" ? "Gothic skull emblem" : "Готический череп"} />
          <div className="art-gun">▰━━━━➤</div>
          <div className="art-label label-top">GUNGEON / 001</div>
          <div className="art-label label-bottom">ENTER AT YOUR OWN RISK</div>
        </div>
      </section>

      <section className="home-cats page-pad">
        <div className="section-heading">
          <div>
            <div className="eyebrow">{lang === "en" ? "SECTIONS" : "РАЗДЕЛЫ"}</div>
            <h2>{lang === "en" ? "CATALOG" : "КАТАЛОГ"} <em>{lang === "en" ? "ENTRIES" : "ЗАПИСЕЙ"}</em></h2>
          </div>
        </div>
        <div className="cat-grid">
          {categories.map(c => (
            <button key={c.id} className={`cat-card accent-${c.color}`} onClick={() => go(`/${c.id}`)}>
              <span className="cat-icon">{c.icon}</span>
              <div>
                <b>{lang === "en" ? c.labelEn : c.label}</b>
                <small>{lang === "en" ? (c.subtitleEn || c.subtitle) : c.subtitle}</small>
              </div>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      </section>

      <section className="page-pad">
        <div className="section-heading">
          <div>
            <div className="eyebrow">{lang === "en" ? "FEATURED" : "ИЗБРАННОЕ ИЗ АРХИВА"}</div>
            <h2>{lang === "en" ? "START" : "НАЧНИ"} <em>{lang === "en" ? "HERE" : "ОТСЮДА"}</em></h2>
          </div>
        </div>
        <div className="featured-grid">
          {featured.map(e => (
            <EntryCard key={e.id} entry={e} onOpen={() => go(`/${e.category}/${e.id}`)} lang={lang} />
          ))}
        </div>
      </section>
    </div>
  );
}

const PAST_ORDER = ["marine", "pilot", "hunter", "convict", "robot", "gunslinger", "bullet", "cultist", "paradox"];

const MISC_GROUPS = [
  { id: "chest", ru: "Сундуки", en: "Chests" },
  { id: "statue", ru: "Статуи", en: "Statues" },
  { id: "consumable", ru: "Расходники", en: "Consumables" }
];

const CAT_FULL_BG = {
  weapons: "images/weapons_bg.jpg",
  bosses: "images/bosses_bg.jpg",
  merchants: "images/merchants_bg.jpg",
  characters: "images/characters_bg.jpg",
  items: "images/items_bg.png"
};

const CAT_BG_ART = {
  misc: ["images/Albern_Chest.webp", "images/Rat_Chest.webp"]
};

function CatalogPage({ category, items, filter, setFilter, onlyFavorites, setOnlyFavorites, favorites, onFavorite, go, lang }) {
  const [miscGroup, setMiscGroup] = useState("chest");
  const isMisc = category.id === "misc";
  const chestTab = isMisc && miscGroup === "chest";
  const statueTab = isMisc && miscGroup === "statue";
  const isBullet = isMisc && miscGroup === "bullet";
  const isPasts = isMisc && miscGroup === "pasts";
  const consumableTab = isMisc && miscGroup === "consumable";
  const shown = isMisc
    ? (isBullet || isPasts ? [] : items.filter(e => (e.group || "chest") === miscGroup))
    : items;
  const rarities = ["Все", ...new Set(shown.map(e => e.rarity).filter(Boolean))];
  const fullBg = chestTab ? "images/chests_bg_hd.png"
    : statueTab ? "images/statues_bg.jpg"
    : consumableTab ? "images/consumables_bg.png"
    : isBullet ? "images/past_bullet_hero.png"
    : isPasts ? "images/pasts_bg.png"
    : CAT_FULL_BG[category.id];
  return (
    <div className={`catalog-page page-pad cat-page cat-${category.id}${chestTab ? " chest-tab" : ""}${statueTab ? " statue-tab" : ""}${fullBg && category.id !== "bosses" ? " cat-fullbg" : ""}`}>
      {fullBg && (
        <div className={`boss-bg${chestTab ? " chest-boss-bg" : ""}`} aria-hidden="true">
          <img src={fullBg} alt="" />
        </div>
      )}
      {CAT_BG_ART[category.id] && !chestTab && !statueTab && !consumableTab && !isBullet && !isPasts && (
        <div className="cat-bg" aria-hidden="true">
          {CAT_BG_ART[category.id].map(src => <img key={src} src={src} alt="" />)}
        </div>
      )}
      <div className="catalog-head">
        <div>
          <div className="eyebrow">{lang === "en" ? "CATALOG" : "КАТАЛОГ"}</div>
          <h1>{lang === "en" ? (category.labelEn || category.label) : category.label}</h1>
          <p>{lang === "en" ? (category.subtitleEn || category.subtitle) : category.subtitle}{!isBullet && !isPasts ? ` · ${shown.length} ${lang === "en" ? "entries" : "записей"}` : ""}</p>
        </div>
        {!isBullet && !isPasts && (
        <div className="catalog-tools">
          <button className={`chip ${onlyFavorites ? "active" : ""}`} onClick={() => setOnlyFavorites(v => !v)}>
            <Heart size={14} /> {lang === "en" ? "Favorites" : "Избранное"}
          </button>
          <div className="filter-row">
            {rarities.map(r => (
              <button key={r} className={`chip ${filter === r ? "active" : ""}`} onClick={() => setFilter(r)}>{r === "Все" ? (lang === "en" ? "All" : "Все") : tr(r, RARITY_EN, lang)}</button>
            ))}
          </div>
        </div>
        )}
      </div>
      {isMisc && (
        <div className="filter-row" style={{ margin: "4px 0 18px" }}>
          {MISC_GROUPS.map(g => (
            <button
              key={g.id}
              className={`chip ${miscGroup === g.id ? "active" : ""}`}
              onClick={() => { setMiscGroup(g.id); setFilter("Все"); }}
            >
              {lang === "en" ? g.en : g.ru}
            </button>
          ))}
          <button
            className={`chip ${isBullet ? "active" : ""}`}
            onClick={() => { setMiscGroup("bullet"); setFilter("Все"); }}
          >
            {lang === "en" ? "Bullet" : "Пуля"}
          </button>
          <button
            className={`chip ${isPasts ? "active" : ""}`}
            onClick={() => { setMiscGroup("pasts"); setFilter("Все"); }}
          >
            {lang === "en" ? "Pasts" : "Прошлое"}
          </button>
        </div>
      )}
      {isBullet && (
        <div className="misc-info-panel">
          <img src={PAST_ITEM.image} alt="" />
          <div>
            <b>{lang === "en" ? PAST_ITEM.nameEn : PAST_ITEM.name}</b>
            <p>{lang === "en" ? PAST_ITEM.textEn : PAST_ITEM.text}</p>
            <p>{lang === "en" ? PAST_ITEM.notesEn : PAST_ITEM.notes}</p>
            <button className="outline-btn" onClick={() => go("/bullet")}>
              {lang === "en" ? "Open the bullet page" : "Открыть страницу Пули"}<ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
      {isPasts && (
        <>
          <div className="featured-grid">
            {PAST_ORDER.filter(id => PAST_INFO[id]).map(id => {
              const p = PAST_INFO[id];
              const ch = getEntry(id);
              return (
                <article key={id} className="entry-card chest-card past-entry-card" onClick={() => go(`/pasts/${id}`)}>
                  <div className="card-top">
                    <span className={`card-symbol ${ch?.accent || "gold"}`}>
                      {p.image ? (
                        <>
                          <img
                            src={p.image}
                            alt=""
                            loading="lazy"
                            onError={e => { e.target.style.display = "none"; if (e.target.nextSibling) e.target.nextSibling.style.display = "block"; }}
                          />
                          <span className="card-symbol-fallback" style={{ display: "none" }}>☠</span>
                        </>
                      ) : "☠"}
                    </span>
                  </div>
                  <h3>{ch ? t(ch, "name", lang) : (lang === "en" ? p.bossEn : p.boss)}</h3>
                  <p>{p.noPast ? (lang === "en" ? "No past" : "Нет прошлого") : (lang === "en" ? p.bossEn : p.boss)}</p>
                  <div className="card-foot">
                    <span>{lang === "en" ? "Past" : "Прошлое"}</span>
                    <ChevronRight size={16} />
                  </div>
                </article>
              );
            })}
          </div>
          <button className="outline-btn pasts-all-btn" onClick={() => go("/pasts")}>
            {lang === "en" ? "All pasts" : "Все прошлые"}<ChevronRight size={15} />
          </button>
        </>
      )}
      {!isBullet && !isPasts && (shown.length === 0 ? (
        <div className="empty-state">
          <div>—</div>
          <h3>{lang === "en" ? "NO ENTRIES" : "НЕТ ЗАПИСЕЙ"}</h3>
          <p>{lang === "en" ? "Try changing filters." : "Попробуйте изменить фильтры."}</p>
        </div>
      ) : (
        <div className="featured-grid">
          {shown.map(e => (
            <EntryCard
              key={e.id}
              entry={e}
              onOpen={() => go(`/${e.category}/${e.id}`)}
              onFavorite={() => onFavorite(e.id)}
              isFavorite={favorites.includes(e.id)}
              lang={lang}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function EntryCard({ entry, onOpen, onFavorite, isFavorite, compact, lang = "ru" }) {
  const isChest = entry.category === "misc" && !entry.group;
  return (
    <article
      className={`entry-card ${compact ? "compact" : ""} accent-${entry.accent || "gold"}${isChest ? " chest-card" : ""}`}
      onClick={onOpen}
    >
      <div className="card-top">
        <span className={`card-symbol ${entry.accent}`}>
          {entry.image ? (
            <>
              <img
                src={entry.image}
                alt=""
                onError={e => { e.target.style.display = "none"; if (e.target.nextSibling) e.target.nextSibling.style.display = "block"; }}
              />
              <span className="card-symbol-fallback" style={{ display: "none" }}>{entry.symbol || "•"}</span>
            </>
          ) : (
            entry.symbol || "•"
          )}
        </span>
        <div className="card-badges">
          {entry.rarity && <span className="badge">{tr(entry.rarity, RARITY_EN, lang)}</span>}
        </div>
        {onFavorite && (
          <button
            className={`card-fav ${isFavorite ? "on" : ""}`}
            onClick={e => { e.stopPropagation(); onFavorite(); }}
            aria-label="Favorite"
          >
            <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
          </button>
        )}
      </div>
      <h3>{t(entry, "name", lang)}</h3>

      <p>{t(entry, "summary", lang)}</p>
      <div className="card-foot">
        <span>{(lang === "en" ? categoryNamesEn : categoryNames)[entry.category]}</span>
        <ChevronRight size={16} />
      </div>
    </article>
  );
}

function DetailPage({ entry, favorites, onFavorite, go, lang, onMention }) {
  const isFav = favorites.includes(entry.id);
  const related = entries.filter(e => e.category === entry.category && e.id !== entry.id).slice(0, 4);
  const isPortrait = ["bosses", "characters", "merchants"].includes(entry.category);
  const loreData = (entry.category === "bosses" ? BOSS_LORE[entry.id] : null) || NPC_LORE[entry.id];
  const isChest = entry.category === "misc" && !entry.group;
  const isStatue = entry.category === "misc" && entry.group === "statue";
  const isConsumable = entry.category === "misc" && entry.group === "consumable";
  const detailBg = isChest ? "images/chests_bg_hd.png" : isStatue ? "images/statues_bg.jpg" : isConsumable ? "images/consumables_bg.png" : CAT_FULL_BG[entry.category];

  const rows = [
    [lang === "en" ? "Type" : "Тип", tr(entry.type, TYPE_EN, lang)],
    [lang === "en" ? "Quality" : "Качество", tr(entry.rarity, RARITY_EN, lang)],
    [lang === "en" ? "Floor" : "Этаж", tr(entry.floor, FLOOR_EN, lang)],
  ].filter(([, v], i) => v && !(i === 1 && v === tr(entry.type, TYPE_EN, lang)));

  return (
    <div className={`detail-page page-pad${entry.category === "bosses" ? " cat-bosses" : detailBg ? " cat-fullbg" : ""}${isStatue ? " statue-tab" : ""}`}>
      {detailBg && (
        <div className={`boss-bg${isChest ? " chest-boss-bg" : ""}`} aria-hidden="true">
          <img src={detailBg} alt="" />
        </div>
      )}
      <button className="back-link" onClick={() => go(`/${entry.category}`)}>
        <ArrowLeft size={16} /> {(lang === "en" ? categoryNamesEn : categoryNames)[entry.category]}
      </button>

      <div className="detail-layout">
        <div className="detail-main">
          <div className="detail-hero">
            <div className={`detail-symbol ${entry.accent}${isPortrait ? " detail-symbol-lg" : ""}`}>
              {entry.image ? (
                <img src={entry.image} alt={entry.en || entry.name} onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }} />
              ) : null}
              <span style={{ display: entry.image ? "none" : "flex" }}>{entry.symbol || "•"}</span>
            </div>
            <div>
              <div className="detail-badges">
                {entry.rarity && entry.rarity !== entry.type && <span className="badge">{tr(entry.rarity, RARITY_EN, lang)}</span>}
                {entry.type && <span className="badge">{tr(entry.type, TYPE_EN, lang)}</span>}
              </div>
              <h1>{t(entry, "name", lang)}</h1>
              {lang === "ru" && entry.en && <div className="detail-en">{entry.en}</div>}
              <p className="detail-summary">{t(entry, "summary", lang)}</p>
              <button className={`fav-btn ${isFav ? "on" : ""}`} onClick={() => onFavorite(entry.id)}>
                <Heart size={16} fill={isFav ? "currentColor" : "none"} />
                {isFav ? (lang === "en" ? "In favorites" : "В избранном") : (lang === "en" ? "Add to favorites" : "В избранное")}
              </button>
            </div>
          </div>

          {(entry.description || entry.descriptionEn) && (
            <section className="detail-section">
              <div className="detail-section-title"><span>01</span><h2>{lang === "en" ? "DESCRIPTION" : "ОПИСАНИЕ"}</h2></div>
              <p><MentionText text={t(entry, "description", lang)} lang={lang} onMention={onMention} /></p>
            </section>
          )}

          {loreData && (
            <section className="detail-section">
              <div className="detail-section-title"><span>01+</span><h2>{entry.category === "bosses" ? (lang === "en" ? "BOSS LORE" : "ЛОР БОССА") : (lang === "en" ? "LORE" : "ЛОР")}</h2></div>
              {(lang === "en" ? loreData.loreEn || loreData.lore : loreData.lore)
                .split("\n\n")
                .map((p, i) => <p key={i}><MentionText text={p} lang={lang} onMention={onMention} /></p>)}
            </section>
          )}

          {entry.category === "characters" && (
            <section className="detail-section">
              <div className="detail-section-title"><span>01++</span><h2>{lang === "en" ? "PAST" : "ПРОШЛОЕ"}</h2></div>
              <p>{lang === "en"
                ? "Every Gungeoneer has a past — bosses from their history, defeated with the Bullet That Can Kill The Past. Open the full story, battle mechanics and rewards."
                : "У каждого оружельца есть прошлое — боссы из его истории, которых побеждают с Пулей, убивающей прошлое. Откройте полную историю, механики боя и награды."}</p>
              <button className="outline-btn" onClick={() => go(`/pasts/${entry.id}`)}>
                {lang === "en" ? "OPEN THE PAST →" : "ОТКРЫТЬ ПРОШЛОЕ →"}
              </button>
            </section>
          )}

          {tl(entry, "tactics", lang).length > 0 && (
            <section className="detail-section">
              <div className="detail-section-title"><span>02</span><h2>{lang === "en" ? "TACTICS" : "ТАКТИКА"}</h2></div>
              <ul className="detail-list">{tl(entry, "tactics", lang).map((x, i) => <li key={i}><MentionText text={x} lang={lang} onMention={onMention} /></li>)}</ul>
            </section>
          )}

          {t(entry, "stats", lang) && (
            <section className="detail-section">
              <div className="detail-section-title"><span>03</span><h2>{lang === "en" ? "STATS" : "ХАРАКТЕРИСТИКИ"}</h2></div>
              <p className="stats-block">{t(entry, "stats", lang)}</p>
            </section>
          )}

          {tl(entry, "effects", lang).length > 0 && (
            <section className="detail-section">
              <div className="detail-section-title"><span>03</span><h2>{lang === "en" ? "EFFECTS" : "ЭФФЕКТЫ"}</h2></div>
              <ul className="detail-list">{tl(entry, "effects", lang).map((x, i) => <li key={i}><MentionText text={x} lang={lang} onMention={onMention} /></li>)}</ul>
            </section>
          )}

          {tl(entry, "synergies", lang).length > 0 && (
            <section className="detail-section">
              <div className="detail-section-title"><span>04</span><h2>{lang === "en" ? "SYNERGIES" : "СИНЕРГИИ"}</h2></div>
              <ul className="detail-list">{tl(entry, "synergies", lang).map((x, i) => <li key={i}><MentionText text={x} lang={lang} onMention={onMention} /></li>)}</ul>
            </section>
          )}

          {t(entry, "obtain", lang) && (
            <section className="detail-section">
              <div className="detail-section-title"><span>05</span><h2>{lang === "en" ? "OBTAIN" : "ПОЛУЧЕНИЕ"}</h2></div>
              <p><MentionText text={t(entry, "obtain", lang)} lang={lang} onMention={onMention} /></p>
            </section>
          )}

          {t(entry, "location", lang) && (
            <section className="detail-section">
              <div className="detail-section-title"><span>05</span><h2>{lang === "en" ? "LOCATION" : "ЛОКАЦИЯ"}</h2></div>
              <p><MentionText text={t(entry, "location", lang)} lang={lang} onMention={onMention} /></p>
            </section>
          )}

          {tl(entry, "rewards", lang).length > 0 && (
            <section className="detail-section">
              <div className="detail-section-title"><span>06</span><h2>{lang === "en" ? "REWARDS" : "НАГРАДЫ"}</h2></div>
              <ul className="detail-list">{tl(entry, "rewards", lang).map((x, i) => <li key={i}><MentionText text={x} lang={lang} onMention={onMention} /></li>)}</ul>
            </section>
          )}

          {entry.stock && (
            <section className="detail-section">
              <div className="detail-section-title"><span>03</span><h2>{lang === "en" ? "STOCK" : "АССОРТИМЕНТ"}</h2></div>
              <p><MentionText text={entry.stock} lang={lang} onMention={onMention} /></p>
            </section>
          )}

          {t(entry, "unlock", lang) && (
            <section className="detail-section">
              <div className="detail-section-title"><span>07</span><h2>{lang === "en" ? "UNLOCK" : "РАЗБЛОКИРОВКА"}</h2></div>
              <p><MentionText text={t(entry, "unlock", lang)} lang={lang} onMention={onMention} /></p>
            </section>
          )}

          {t(entry, "notes", lang) && (
            <div className="note-box"><Info size={17} /><p>{t(entry, "notes", lang)}</p></div>
          )}
        </div>

        <aside className="detail-aside">
          <div className="aside-panel">
            <div className="aside-heading">
              {lang === "en" ? "OBJECT CARD" : "КАРТОЧКА ОБЪЕКТА"} <span>№ {entry.id.slice(0, 3).toUpperCase()}</span>
            </div>
            {rows.map(([k, v]) => (
              <div className="spec-row" key={k}><span>{k}</span><b>{v}</b></div>
            ))}
            <div className="aside-bottom">YOUR GUIDE IN HELL <span>•</span> FAN WIKI</div>
          </div>
          <div className="aside-quote">
            <Sparkles size={18} />
            <p>{lang === "en" ? "Knowledge is your best weapon. But don't forget to dodge." : "«Знание — твоё лучшее оружие. Но не забывай уклоняться.»"}</p>
            <small>{lang === "en" ? "FIELD NOTE" : "ПОЛЕВАЯ ЗАМЕТКА"}</small>
          </div>
          {isPortrait && entry.image && (
            <div className="aside-art">
              <div className="aside-heading">{lang === "en" ? "OBJECT ART" : "АРТ ОБЪЕКТА"} <span>№ {entry.id.slice(0, 3).toUpperCase()}</span></div>
              <div className="aside-art-frame" data-symbol={entry.symbol || "✦"}>
                <img src={entry.art || entry.image} alt={t(entry, "name", lang)} onError={(e) => { e.target.style.display = "none"; e.target.parentElement.classList.add("art-fallback"); }} />
              </div>
              <div className="aside-art-cap">{t(entry, "name", lang)}{lang === "ru" && entry.en && entry.en !== t(entry, "name", "ru") ? ` • ${entry.en}` : ""}</div>
            </div>
          )}
        </aside>
      </div>

      {related.length > 0 && (
        <section className="related-section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">{lang === "en" ? "CONTINUE" : "ПРОДОЛЖИТЬ ИЗУЧЕНИЕ"}</div>
              <h2>{lang === "en" ? "RELATED" : "СВЯЗАННЫЕ"} <em>{lang === "en" ? "ENTRIES" : "ЗАПИСИ"}</em></h2>
            </div>
          </div>
          <div className="featured-grid">
            {related.map(e => (
              <EntryCard key={e.id} entry={e} onOpen={() => go(`/${e.category}/${e.id}`)} compact lang={lang} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function NotFound({ go, lang }) {
  return (
    <div className="empty-state page-pad">
      <div>?</div>
      <h3>{lang === "en" ? "ENTRY NOT FOUND" : "ЗАПИСЬ НЕ НАЙДЕНА"}</h3>
      <p>{lang === "en" ? "The address is wrong or the entry does not exist." : "Адрес указан неверно или такой записи нет."}</p>
      <button className="outline-btn" onClick={() => go("/")}>{lang === "en" ? "HOME" : "НА ГЛАВНУЮ"}</button>
    </div>
  );
}

export default App;

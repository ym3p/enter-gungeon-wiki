import React, { useState } from "react";
import { ArrowLeft, ChevronRight, Heart, Swords } from "lucide-react";
import { getEntry } from "../data/gameData";
import { PAST_ITEM, PAST_INFO, REWARD_DESC, REWARD_IMG } from "../data/pasts";

const ORDER = ["marine", "pilot", "hunter", "convict", "robot", "gunslinger", "bullet", "cultist", "paradox"];

const paras = (s) => (s ? s.split("\n\n").filter(Boolean) : []);

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

// Первый смысловой кусок текста — анонс для карточки
const teaser = (t, max) => {
  if (!t || t === "—") return "";
  const end = t.search(/[.!?]/);
  const s = end > 20 ? t.slice(0, end + 1) : t;
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
};

// Орнаментальный готический разделитель
function GothDivider() {
  return (
    <div className="goth-divider" aria-hidden="true">
      <span /><i>◆</i><span />
    </div>
  );
}

function CraftSection({ lang }) {
  const L = lang === "en";
  return (
    <section className="detail-section past-craft">
      <div className="detail-section-title"><span>◆</span><h2>{L ? "THE BULLET THAT CAN KILL THE PAST" : "ПУЛЯ, УБИВАЮЩАЯ ПРОШЛОЕ"}</h2></div>
      <div className="past-craft-body">
        <div className="past-craft-frame">
          <img className="past-craft-img" src={PAST_ITEM.image} alt={L ? PAST_ITEM.nameEn : PAST_ITEM.name} />
        </div>
        <div>
          <p>{L ? PAST_ITEM.textEn : PAST_ITEM.text}</p>
          <p className="past-craft-notes">{L ? PAST_ITEM.notesEn : PAST_ITEM.notes}</p>
        </div>
      </div>
    </section>
  );
}

function PastLead({ lang, go }) {
  const L = lang === "en";
  const b = getEntry("bullet");
  const chip = (
    <button type="button" className="mention-chip" title={L ? "The Bullet" : "Пуля"} onClick={() => go("/bullet")}>
      {b && b.image
        ? <img src={b.image} alt="" onError={e => { e.target.style.display = "none"; }} />
        : <span className="mention-sym">•</span>}
      <span>{L ? "The Bullet" : "Пулей"}</span>
    </button>
  );
  return (
    <p className="past-hero-text">
      {L
        ? <>Every Gungeoneer carries a past — a boss from their history that can be defeated with {chip}, the bullet that can kill the past. Choosing this page shows you each story, each fight and its rewards.</>
        : <>У каждого оружейльца есть прошлое — боссы из их истории, которых можно победить, вооружившись {chip}, убивающей прошлое. Здесь собраны истории, бои и награды каждого персонажа.</>}
    </p>
  );
}

export default function PastsPage({ go, lang, id }) {
  const L = lang === "en";
  const [openReward, setOpenReward] = useState(null);

  // Страница конкретного прошлого
  if (id && PAST_INFO[id]) {
    const p = PAST_INFO[id];
    const entry = getEntry(id);
    return (
      <div className="past-page page-pad">
        <div className="pasts-bg" aria-hidden="true" style={{ background: 'linear-gradient(rgba(4,2,8,.38), rgba(4,2,8,.55)), url("images/pasts_bg.png")' }} />
        <button className="back-link" onClick={() => go("/pasts")}>
          <ArrowLeft size={16} /> {L ? "All pasts" : "Все прошлые"}
        </button>

        <div className="past-hero">
          <div className="past-portrait">
            {p.image ? (
              <img src={p.image} alt={L ? p.bossEn : p.boss} onError={e => { e.target.style.display = "none"; }} />
            ) : <span className="past-portrait-sym">☠</span>}
          </div>
          <div className="past-hero-info">
            <div className="detail-badges">
              {entry && <span className="badge">{L ? entry.en : entry.name}</span>}
              {!p.noPast && <span className="badge badge-accent">{L ? "PAST BOSS" : "БОСС ПРОШЛОГО"}</span>}
              {p.coopOnly && <span className="badge badge-warn">{L ? "CO-OP ONLY" : "ТОЛЬКО КООП"}</span>}
            </div>
            <h1>{L ? p.bossEn : p.boss}</h1>
            {entry && <div className="detail-en">{L ? entry.name : entry.en}</div>}
            {p.hp && p.hp !== "—" && (
              <div className="past-hp"><Swords size={16} /> {L ? "HP" : "ОЗ"}: <b>{p.hp}</b></div>
            )}
            <p className="past-sub">{L ? `Past of ${entry ? entry.en : id}` : `Прошлое: ${entry ? entry.name : id}`}</p>
            <button className="outline-btn" onClick={() => go(`/${entry ? entry.category : "characters"}/${id}`)}>
              {L ? "OPEN CHARACTER PAGE →" : "ОТКРЫТЬ КАРТОЧКУ ПЕРСОНАЖА →"}
            </button>
          </div>
        </div>

        {p.trigger && p.trigger !== "—" && (
          <section className="detail-section">
            <div className="detail-section-title"><span>01</span><h2>{L ? "THE STORY" : "ИСТОРИЯ"}</h2></div>
            {paras(L ? p.triggerEn : p.trigger).map((x, i) => <p key={i}>{x}</p>)}
          </section>
        )}

        {p.appearance && (
          <section className="detail-section">
            <div className="detail-section-title"><span>02</span><h2>{L ? "APPEARANCE" : "ВНЕШНОСТЬ"}</h2></div>
            <p>{L ? p.appearanceEn : p.appearance}</p>
          </section>
        )}

        {p.fight && p.fight !== "—" && (
          <section className="detail-section">
            <div className="detail-section-title"><span>03</span><h2>{L ? "THE FIGHT" : "БОЙ И МЕХАНИКИ"}</h2></div>
            {paras(L ? p.fightEn : p.fight).map((x, i) => <p key={i}>{x}</p>)}
          </section>
        )}

        {p.start && p.start !== "—" && (
          <section className="detail-section">
            <div className="detail-section-title"><span>04</span><h2>{L ? "GEAR" : "СНАРЯЖЕНИЕ"}</h2></div>
            <p>{L ? p.startEn : p.start}</p>
          </section>
        )}

        {(p.rewards && p.rewards.length > 0) && (
          <section className="detail-section">
            <div className="detail-section-title"><span>05</span><h2>{L ? "REWARDS" : "НАГРАДЫ"}</h2></div>
            <div className="reward-list">
              {p.rewards.map((key, i) => {
                const name = L ? ((p.rewardsEn && p.rewardsEn.length ? p.rewardsEn[i] : null) || key) : key;
                const d = REWARD_DESC[key];
                const text = d
                  ? (L ? d.en : d.ru)
                  : key.indexOf("Альтернативный костюм") === 0
                    ? (L
                        ? "Unlocks an alternate appearance for this character, selectable when picking the Gungeoneer."
                        : "Открывает альтернативный внешний вид персонажа — он доступен при выборе героя.")
                    : null;
                const open = openReward === i;
                const img = REWARD_IMG[key];
                return (
                  <div key={i} className={"reward-row" + (open ? " open" : "")}>
                    <button type="button" className="reward-head" onClick={() => setOpenReward(v => (v === i ? null : i))}>
                      {img && (
                        <img
                          className="reward-img"
                          src={img}
                          alt=""
                          loading="lazy"
                          onError={e => { e.target.style.display = "none"; }}
                        />
                      )}
                      <span className="reward-name">{name}</span>
                      {text && <span className="reward-more">{open ? (L ? "Hide" : "скрыть") : (L ? "Details" : "подробнее")}</span>}
                    </button>
                    {text && open && <p className="reward-desc">{text}</p>}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {p.repeat && p.repeat !== "—" && (
          <section className="detail-section">
            <div className="detail-section-title"><span>06</span><h2>{L ? "HOW TO REPEAT" : "КАК ПОВТОРИТЬ"}</h2></div>
            <p>{L ? p.repeatEn : p.repeat}</p>
          </section>
        )}

        {p.trivia && p.trivia !== "—" && (
          <section className="detail-section">
            <div className="detail-section-title"><span>07</span><h2>{L ? "TRIVIA" : "ИНТЕРЕСНЫЕ ФАКТЫ"}</h2></div>
            <p>{L ? p.triviaEn : p.trivia}</p>
          </section>
        )}

        <GothDivider />
        <CraftSection lang={lang} />
      </div>
    );
  }

  // Несуществующий id
  if (id) {
    return (
      <div className="empty-state page-pad">
        <div>?</div>
        <h3>{L ? "PAST NOT FOUND" : "ПРОШЛОЕ НЕ НАЙДЕНО"}</h3>
        <p>{L ? "No such character past exists." : "Такого прошлого нет."}</p>
        <button className="outline-btn" onClick={() => go("/pasts")}>{L ? "ALL PASTS" : "ВСЕ ПРОШЛЫЕ"}</button>
      </div>
    );
  }

  // Список всех прошлых
  const bossCount = ORDER.filter(x => PAST_INFO[x] && !PAST_INFO[x].noPast).length;
  return (
    <div className="pasts-page page-pad">
      <div className="pasts-bg" aria-hidden="true" style={{ background: 'linear-gradient(rgba(4,2,8,.38), rgba(4,2,8,.55)), url("images/pasts_bg.png")' }} />
      <button className="back-link" onClick={() => go("/")}>
        <ArrowLeft size={16} /> {L ? "Home" : "Главная"}
      </button>

      <section className="pasts-hero">
        <div className="pasts-hero-main">
          <div className="detail-badges"><span className="badge badge-accent">{L ? "GUNGEONEER LORE" : "ЛОР ОРУЖЕЛЬЦЕВ"}</span></div>
          <h1>{L ? "PASTS OF THE GUNGEONEERS" : "ПРОШЛОЕ ОРУЖЕЛЬЦЕВ"}</h1>
          <GothDivider />
          <PastLead lang={lang} go={go} />
          <div className="pasts-stats">
            <div className="pasts-stat"><b>{ORDER.length}</b><span>{L ? "Gungeoneers" : "Оружельцев"}</span></div>
            <div className="pasts-stat"><b>{bossCount}</b><span>{L ? "Past bosses" : "Боссов прошлого"}</span></div>
            <div className="pasts-stat"><b>1</b><span>{L ? "Bullet" : "Пуля"}</span></div>
          </div>
        </div>
        <div className="pasts-hero-img-frame">
          <img className="pasts-hero-img" src={PAST_ITEM.image} alt={L ? PAST_ITEM.nameEn : PAST_ITEM.name} />
        </div>
      </section>

      <div className="past-grid">
        {ORDER.map((id2, i) => {
          const p = PAST_INFO[id2];
          const entry = getEntry(id2);
          if (!p || !entry) return null;
          const hp = p.hp && p.hp !== "—"
            ? (p.hp.length > 26 ? p.hp.slice(0, 25).trimEnd() + "…" : p.hp)
            : null;
          const teaserText = teaser(L ? p.triggerEn : p.trigger, 110);
          return (
            <button key={id2} className="past-card" onClick={() => go(`/pasts/${id2}`)}>
              <span className="past-card-index">{ROMAN[i] || i + 1}</span>
              <div className="past-card-imgs">
                <img src={entry.image} alt={L ? entry.en : entry.name} onError={e => { e.target.style.display = "none"; }} />
                <span className="past-card-arrow"><ChevronRight size={18} /></span>
                {p.image && <img className="past-card-boss" src={p.image} alt={L ? p.bossEn : p.boss} onError={e => { e.target.style.display = "none"; }} />}
              </div>
              <div className="past-card-body">
                <div className="past-card-name">{L ? entry.en : entry.name}</div>
                <div className="past-card-bossname">
                  <Heart size={12} /> {p.noPast ? (L ? "No past" : "Нет прошлого") : (L ? p.bossEn : p.boss)}
                </div>
                {hp && (
                  <div className="past-card-hp"><Swords size={12} /> {L ? "HP" : "ОЗ"}: <b>{hp}</b></div>
                )}
                {teaserText && <p className="past-card-teaser">{teaserText}</p>}
                {p.rewards && p.rewards.length > 0 && (
                  <div className="past-card-rewards">
                    {L ? "Rewards" : "Наград"}: <b>{p.rewards.length}</b>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <GothDivider />
      <CraftSection lang={lang} />
    </div>
  );
}

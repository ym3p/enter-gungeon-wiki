import React from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getEntry } from "../data/gameData";
import { PAST_ITEM, PAST_COMPONENTS } from "../data/pasts";

export default function BulletPage({ go, lang }) {
  const L = lang === "en";
  const b = getEntry("bullet");

  return (
    <div className="pasts-page page-pad">
      <div className="pasts-bg" aria-hidden="true" style={{ background: 'linear-gradient(rgba(4,2,8,.35), rgba(4,2,8,.52)), url("images/past_bullet_hero.png")' }} />
      <button className="back-link" onClick={() => go("/")}>
        <ArrowLeft size={16} /> {L ? "Home" : "Главная"}
      </button>

      <section className="pasts-hero">
        <div className="pasts-hero-main">
          <div className="detail-badges"><span className="badge badge-accent">{L ? "ITEM LORE" : "ЛОРЕ ПРЕДМЕТА"}</span></div>
          <h1>{L ? PAST_ITEM.nameEn : PAST_ITEM.name}</h1>
          <p className="bullet-lead">{L ? PAST_ITEM.textEn : PAST_ITEM.text}</p>
          <p className="past-craft-notes">{L ? PAST_ITEM.notesEn : PAST_ITEM.notes}</p>
        </div>
        <div className="pasts-hero-img-frame">
          <img className="pasts-hero-img" src={PAST_ITEM.image} alt={L ? PAST_ITEM.nameEn : PAST_ITEM.name} />
        </div>
      </section>

      <section className="detail-section">
        <div className="detail-section-title"><span>01</span><h2>{L ? "COMPONENTS" : "КОМПОНЕНТЫ"}</h2></div>
        <p>{L
          ? "Four parts are needed to craft the Bullet. Bring them one by one to the Smith in the Forge — progress is saved between runs."
          : "Чтобы собрать Пулю, нужны четыре детали. Относите их Кузнецу в Кузне по одной — прогресс сохраняется между забегами."}</p>
        <div className="comp-grid">
          {PAST_COMPONENTS.map(c => (
            <div key={c.id} className="comp-card">
              <img src={c.image} alt={L ? c.nameEn : c.name} onError={e => { e.target.style.display = "none"; }} />
              <div className="comp-card-body">
                <h3>{L ? c.nameEn : c.name}</h3>
                <p>{L ? c.textEn : c.text}</p>
                <p className="comp-where"><ChevronRight size={12} /> {L ? c.whereEn : c.where}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="detail-section">
        <div className="detail-section-title"><span>02</span><h2>{L ? "WHAT IT UNLOCKS" : "ЧТО ОТКРЫВАЕТ"}</h2></div>
        <ul className="detail-list">
          <li>{L
            ? "Kills a Gungeoneer's past and grants that character's rewards — a starting passive, an unlockable item, and an alternate skin."
            : "Убивает прошлое оружельца и выдаёт награды этого персонажа: стартовый пассив, открываемый предмет и альтернативный костюм."}</li>
          <li>{L ? "Unlocks the Alpha Round and Omega Rounds." : "Открывает Альфа-патрон и Омега-патроны."}</li>
          <li>{L ? "Places the delivered components on the Statue in the Breach, in memory of the Great Bullet." : "Размещает отданные компоненты на Статуе в Бреши — в память о Великой Пуле."}</li>
        </ul>
      </section>

      <div className="bullet-links">
        <button className="back-link" onClick={() => go("/pasts")}>
          <ChevronRight size={16} /> {L ? "All past bosses" : "Все прошлые боссы"}
        </button>
        {b && (
          <button className="back-link" onClick={() => go(`/characters/${b.id}`)}>
            <ChevronRight size={16} /> {L ? "About the Bullet character" : "Об оружельце Пуля"}
          </button>
        )}
      </div>
    </div>
  );
}
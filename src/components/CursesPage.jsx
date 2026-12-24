import React, { useState } from "react";
import { CURSED_ITEMS } from "../data/cursedItems";

// Точные данные с официальной вики (Enter the Gungeon Wiki — Curse).
const TABLE = [
  { c: 0,  e: "0%",  b: "0%",  m: "2.25%", f: "—",       d: "—",    a: "×1.00" },
  { c: 1,  e: "1%",  b: "0%",  m: "4.35%", f: "+5%",    d: "−1%",  a: "×1.05" },
  { c: 2,  e: "1%",  b: "0%",  m: "6.45%", f: "+10%",   d: "−2%",  a: "×1.10" },
  { c: 3,  e: "2%",  b: "0%",  m: "8.55%", f: "+15%",   d: "−3%",  a: "×1.15" },
  { c: 4,  e: "2%",  b: "0%",  m: "10.65%",f: "+20%",   d: "−4%",  a: "×1.20" },
  { c: 5,  e: "5%",  b: "0%",  m: "12.75%",f: "+25%",   d: "−5%",  a: "×1.25" },
  { c: 6,  e: "5%",  b: "0%",  m: "14.85%",f: "+30%",   d: "−6%",  a: "×1.30" },
  { c: 7,  e: "10%", b: "20%", m: "16.95%",f: "+35%",   d: "−7%",  a: "×1.35" },
  { c: 8,  e: "10%", b: "20%", m: "19.05%",f: "+40%",   d: "−8%",  a: "×1.40" },
  { c: 9,  e: "25%", b: "30%", m: "21.15%",f: "+45%",   d: "−9%",  a: "×1.45" },
  { c: 10, e: "50%", b: "50%", m: "23.25%",f: "+50%",   d: "−10%", a: "×1.50" },
];

const CLEANSE = [
  { range: [0, 2],  ru: "«Призраки не тревожат тебя.»", en: "\u201CThe spectres don't disturb you.\u201D" },
  { range: [3, 4],  ru: "«Тьма тебя коснулась.»",        en: "\u201CYou are touched by darkness.\u201D" },
  { range: [5, 6],  ru: "«Тьма тебя окутала.»",          en: "\u201CYou are wreathed in darkness.\u201D" },
  { range: [7, 9],  ru: "«Не медли — они уже идут за тобой.»", en: "\u201CTarry not. They come for you.\u201D" },
  { range: [10, 99], ru: "«Никто тебе не поможет.»",     en: "\u201CNo one can help you.\u201D" },
];

// url — страница врага на RU-вики, wru — описание с этой страницы.
const MOBS = [
  { img: "images/Bullet_Kin.webp", sym: "•", ru: ["Bullet Kin", "Самый обычный боец культа Гандабов. Уже с 1 очка проклятия может появиться в Jammed-версии: красно-чёрное свечение, полный сердечко урона, +50% к скорости и перезарядке на 33% быстрее."], en: ["Bullet Kin", "The most ordinary foot soldier of the Cult of the Gundead. From just 1 curse it can appear as a Jammed variant: glowing red-black, dealing a full heart of damage, moving and shooting 50% faster with 33% shorter cooldowns."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Патронщик",
    wru: "Представляет из себя живой пистолетный патрон. Является одним из самых первых врагов в Оружелье. Существует 3 разновидности Патронщиков — вооружённые Магнумом, АК-47 и Патронщики в плаще. Патронщики могут переворачивать столы и укрываться за ними, внезапно выпрыгивая и атакуя оружельца. Также они могут использовать шахтёрские вагонетки." },
  { img: "images/Keybullet_Kin.webp", sym: "⚿", ru: ["Keybullet Kin", "Хранитель ключей. Если он становится Jammed, при смерти он роняет ДВА предмета вместо одного — риск окупается."], en: ["Keybullet Kin", "Keeper of keys. If it becomes Jammed, it drops TWO items on death instead of one — the risk pays off."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Ключ-патронщик",
    wru: "Серебристый Патронщик с улыбающимся лицом и розовыми «щёками». После гибели исчезает, а на его месте остаётся ключ." },
  { img: "images/Chance_Kin.webp", sym: "?", ru: ["Chance Kin", "Шансовый родич Keybullet Kin. Jammed-версия тоже роняет два предмета при смерти."], en: ["Chance Kin", "A luck-blessed cousin of the Keybullet Kin. Its Jammed version also drops two items on death."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Патронщик_Удачи",
    wru: "Во всём похож на Ключ-патронщика, кроме того, что вместо ключа даёт другие подбираемые предметы. Был добавлен в обновлении Advanced Gungeons & Draguns Update." },
  { img: "images/Veteran_Bullet_Kin.webp", sym: "★", ru: ["Veteran Bullet Kin", "Ветеран с утолщённым корпусом. Чем выше проклятие, тем чаще такие враги заменяют обычных Bullet Kin в комнатах."], en: ["Veteran Bullet Kin", "A hardened veteran. The higher the curse, the more often such enemies replace ordinary Bullet Kin in rooms."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Патронщик-Ветеран",
    wru: "Представляет из себя живой пистолетный патрон с суровым выражением лица, чьё тело (или же гильза) покрыто боевыми шрамами (царапинами), а на глазу висит повязка. Ветераны более опытны, чем рядовые члены Клана Патронов, и лучше владеют искусством огневого боя: предвосхищают движение мишени и целятся туда, где она скоро будет." },
  { img: "images/Veteran_Shotgun_Kin.webp", sym: "★", ru: ["Veteran Shotgun Kin", "Ветеран с дробовиком. Как и остальные ветераны, появляется всё чаще с ростом проклятия."], en: ["Veteran Shotgun Kin", "A veteran with a shotgun. Like other veterans, it shows up more often as curse rises."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Ветеран-Дробовщик",
    wru: "Патрон для гладкоствольного оружия с металлическим дном и сиреневой пластиковой верхней частью гильзы. На правом глазу есть шрам. Вооружён Обрезом. Стреляет дугой V-образной формы из 5 близко расположенных пуль в место, куда движется оружелец. После смерти он гарантированно разрывается, однако при этом выпускает множество пуль в форме звезды." },
  { img: "images/Blue_Bookllet.webp", sym: "▤", ru: ["Blue Bookllet", "Летающий книжный враг. С ростом проклятия шанс встречи с ним (и с зелёным сородичем) повышается."], en: ["Blue Bookllet", "A floating book enemy. Its encounter chance (and that of its green cousin) rises with curse."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Синяя_Книженция",
    wru: "Книженция с синей обложкой. Как и обычная Книженция, пытается «пристрелить читателя»: вызывает множество пуль, придаёт им форму буквы и пускает в оружельца. Имеет одну новую атаку — выпускает пульсирующий круг пуль. Судя по описанию в Патрономиконе, Синие Книженции служат для обучения Ружемантов." },
  { img: "images/Green_Bookllet.webp", sym: "▥", ru: ["Green Bookllet", "Зелёный Bookllet. Тоже становится встречаться чаще при высоком проклятии."], en: ["Green Bookllet", "The green Bookllet. Also encountered more often at high curse."],
    url: "https://enter-the-gungeon.fandom.com/ru/wiki/Зелёная_Книженция",
    wru: "Книженция с зелёной обложкой. Имеет те же атаки, что и обычная Книженция («пристрелить читателя» — пули в форме буквы N, R и Φ), плюс одну особую: формирует из пуль фигуру, похожую на четырёхлистный клевер, после чего пули разлетаются вокруг неё." },
];

const UP_ITEMS = ["Big Boy +1", "Blank Bullets +1.5", "Blood Brooch +1", "Bracket Key +1", "Cursed Bullets +1", "Elder Blank +2", "Holey Grail +1", "Katana Bullets +1", "Knife Shield +1", "Lament Configurum +1", "Scouter +1", "Shelleton Key +1", "Sixth Chamber +2", "Yellow Chamber +2"];
const UP_GUNS = ["Boxing Glove +1", "Casey +2", "Excaliber +2.5", "Fightsabre +2", "Huntsman +1", "Shellegun +1", "Stone Dome +1", "Unicorn Horn +1", "Wood Beam +1", "Finished Gun +5"];

export default function CursesPage({ go, lang }) {
  const L = lang === "en";
  const [pop, setPop] = useState(null);
  const chip = (x) => (
    <span
      className={"chip-up" + (CURSED_ITEMS[x] ? " chip-click" : "")}
      key={x}
      onClick={CURSED_ITEMS[x] ? () => setPop(CURSED_ITEMS[x]) : undefined}
    >{x}</span>
  );
  const sec = (n, title) => (
    <div className="detail-section-title"><span>{n}</span><h2>{title}</h2></div>
  );
  const mobName = (m) => (L ? m.en[0] : m.ru[0]);
  const mobDesc = (m) => (L ? m.en[1] : m.ru[1]);

  return (
    <div className="curse-page page-pad cat-page cat-curses">
      <div className="curse-bg" aria-hidden="true" style={{ background: 'linear-gradient(rgba(4,2,8,.45), rgba(4,2,8,.6)), url("images/curse_bg.jpg")' }} />
      <div className="breadcrumbs">
        <button className="crumb-btn" onClick={() => go("/")}>{L ? "← Back to catalog" : "← Назад в каталог"}</button>
      </div>
      {/* Hero */}
      <section className="curse-hero">
        <div className="curse-hero-art">
          <img src="images/Lord_of_the_Jammed.webp" alt="Lord of the Jammed" onError={e => { e.target.style.display = "none"; }} />
        </div>
        <div className="curse-hero-copy">
          <div className="eyebrow"><img className="curse-eyebrow-icon" src="images/Curse_Icon.webp" alt="" /> {L ? "CURSE SYSTEM" : "СИСТЕМА ПРОКЛЯТИЯ"}</div>
          <h1>{L ? "CURSE" : "ПРОКЛЯТИЕ"}</h1>
          <p className="curse-lead">
            {L
              ? "Curse is a hidden stat of every run. It is not shown on the HUD, but it changes the whole Gungeon: jammed enemies appear, mimics lurk in chests, rooms pay out less — and at 10 curse the Lord of the Jammed comes for you. In co-op the curse is shared, not tracked per character."
              : "Проклятие — скрытая характеристика каждого забега. Оно не показывается на HUD, но меняет весь Ганжон: появляются враги Jammed, в сундуках таится мимики, комнаты платят меньше — а при 10 очках за тобой приходит Lord of the Jammed. В кооперативе проклятие общее, а не считается на каждого персонажа."}
          </p>
          <div className="curse-hero-facts">
            <div><b>10</b><span>{L ? "curse summons the Lord of the Jammed" : "очков — Lord of the Jammed"}</span></div>
            <div><b>47+</b><span>{L ? "all chests become mimics" : "очки — все сундуки становятся мимиками"}</span></div>
            <div><b>50%</b><span>{L ? "jam chance for enemies & bosses at 10" : "шанс Jammed у врагов и боссов при 10"}</span></div>
          </div>
        </div>
      </section>

      {/* What is Jammed */}
      <section className="curse-block">
        {sec("01", L ? "WHAT IS \u201CJAMMED\u201D" : "ЧТО ТАКОЕ «JAMMED»")}
        <p>{L
          ? "Cursed enemies (and their attacks) are called Jammed: they glow red and black and hit much harder than normal ones — but pay out more too."
          : "Проклятых врагов (и их атаки) называют Jammed: они светятся красно-чёрным, бьют заметно сильнее обычных, но и платят больше."}</p>
        <ul className="curse-list">
          <li>{L ? "Deals 1 full heart of damage (armor still absorbs one hit as usual)." : "Наносит целое сердечко урона (броня всё так же гасит один удар)."}</li>
          <li>{L ? "Moves and shoots 50% faster; cooldowns reduced by 33%." : "Двигается и стреляет на 50% быстрее; перезарядка короче на 33%."}</li>
          <li>{L ? "Health is multiplied: health × 3.5 + 10, capped at 175 × the floor's health-scaling multiplier." : "Здоровье умножается: health × 3.5 + 10, но не более 175 × множителя масштабирования здоровья этажа."}</li>
          <li>{L ? "Drops more coins than a normal enemy." : "Роняет больше монет, чем обычный враг."}</li>
          <li>{L ? "Deals contact damage even if the normal version didn't." : "Наносит контактный урон, даже если обычная версия его не наносила."}</li>
          <li>{L ? "Keybullet Kin and Chance Kin drop two items on death when jammed." : "Keybullet Kin и Chance Kin при смерти в Jammed-виде роняют два предмета."}</li>
          <li>{L ? "Jammed bosses hit with a full heart on every attack and get health × 1.2 + 100." : "Jammed-боссы каждой атакой бьют на целое сердечко и получают здоровье × 1.2 + 100."}</li>
        </ul>
        <p className="curse-note">{L
          ? "Even normally harmless creatures can be jammed: chickens, popcorn left after Poopulons, and tiny blobulins from Blobulord — all of them will deal contact damage once cursed."
          : "Даже обычно безвредные твари могут стать Jammed: куры, попкорн после Поопулонов и крошечные блобулины после Блобулорда — все они начнут наносить контактный урон."}</p>
      </section>

      {/* Cursed mobs examples */}
      <section className="curse-block">
        {sec("02", L ? "EXAMPLES OF CURSED MOBS" : "ПРИМЕРЫ ПРОКЛЯТЫХ мобов".toUpperCase())}
        <p>{L
          ? "These enemies can appear as Jammed versions. Veterans become common at higher curse, and Keybullet/Chance Kin are the most profitable jam targets."
          : "Эти враги могут появляться в Jammed-версии. Ветераны становятся обычным делом при высоком проклятии, а Keybullet/Chance Kin — самые выгодные цели."}</p>
        <div className="curse-mob-grid">
          {MOBS.map(m => (
            <div
              className="curse-mob curse-mob-click"
              key={m.ru[0]}
              onClick={() => setPop({
                ru: mobName(m), en: L ? m.ru[0] : m.en[0],
                type: L ? "Enemy" : "Враг", curse: null,
                desc: L ? m.en[1] : m.wru,
                url: m.url,
              })}
            >
              <span className="curse-mob-img">
                <img src={m.img} alt="" loading="lazy" onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "grid"; }} />
                <span className="curse-mob-fallback" style={{ display: "none" }}>{m.sym}</span>
              </span>
              <b>{mobName(m)}</b>
              <p>{mobDesc(m)}</p>
            </div>
          ))}
        </div>
        <p className="curse-note">{L
          ? "In a few room layouts of the Abbey of the True Gun, Resourceful Rat's Lair, the Forge and Bullet Hell, certain enemies are guaranteed to be jammed regardless of curse."
          : "В нескольких схемах комнат Обители Истинного Пистолета, Логова Ресурсфелого Крыса, Кузни и Пушечного Ада некоторые враги гарантированно Jammed вне зависимости от проклятия."}</p>
      </section>

      {/* Mimics */}
      <section className="curse-block curse-mimic-block">
        {sec("03", L ? "MIMICS" : "МИМИКИ")}
        <div className="curse-mimic-row">
          <div className="curse-mimic-art"><img src="images/Mimic.webp" alt="Mimic" onError={e => { e.target.style.display = "none"; }} /></div>
          <div>
            <p>{L
              ? "Mimics are chests that bite. Every point of curse adds +2.1% to the chance a chest is a mimic (base chance at 0 curse is 2.25%). At 47+ curse every single chest in the Gungeon is a mimic."
              : "Мимики — сундуки, которые кусаются. Каждое очко проклятия добавляет +2.1% к шансу, что сундук окажется мимиком (базовый шанс при 0 проклятии — 2.25%). При 47+ проклятия каждый сундук в Ганжоне — мимик."}</p>
            <ul className="curse-list">
              <li>{L ? "A mimic looks identical to a normal chest until it opens — watch for subtle tells." : "Мимик выглядит как обычный сундук, пока не откроется — следи за тонкими признаками."}</li>
              <li>{L ? "Chests with fuses also become more common: +5% per curse point. At 20+ curse every chest has a fuse." : "Сундуки с замками-фитилем тоже встречаются чаще: +5% за очко проклятия. При 20+ проклятии у каждого сундука есть фитиль."}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Lord of the Jammed */}
      <section className="curse-block curse-lotj-block">
        {sec("04", L ? "LORD OF THE JAMMED" : "LORD OF THE JAMMED")}
        <div className="curse-lotj-row">
          <div>
            <p>{L
              ? "When the player reaches 10 curse, the Lord of the Jammed spawns. It cannot be killed, and it continually chases the player for the rest of the run — a walking punishment for greedy curse stacking. The only way to deal with it is to reduce curse (Cleanse Shrine, Dice Shrine \u201CCleansed\u201D, or dropping a cursed item) or simply outrun it."
              : "Когда игрок достигает 10 очков проклятия, появляется Lord of the Jammed. Его невозможно убить, и он бесконечно преследует игрока до конца забега — живое наказание за жадный набор проклятия. Единственный способ — снизить проклятие (алтарь очищения, кости «Cleansed» или выбросить проклятый предмет) или просто убегать от него."}</p>
            <p className="curse-note">{L
              ? "At 10+ curse the jam chance for enemies and bosses stays at 50%, but every other effect keeps growing linearly."
              : "При 10+ проклятии шанс Jammed у врагов и боссов остаётся 50%, но все остальные эффекты продолжают расти линейно."}</p>
          </div>
          <div className="curse-lotj-art"><img src="images/Lord_of_the_Jammed.webp" alt="Lord of the Jammed" onError={e => { e.target.style.display = "none"; }} /></div>
        </div>
      </section>

      {/* Table */}
      <section className="curse-block">
        {sec("05", L ? "CURSE LEVEL TABLE" : "ТАБЛИЦА УРОВНЕЙ ПРОКЛЯТИЯ")}
        <div className="curse-table-wrap">
          <table className="curse-table">
            <thead>
              <tr>
                <th>{L ? "Curse" : "Проклятие"}</th>
                <th>{L ? "Jammed enemies" : "Враги Jammed"}</th>
                <th>{L ? "Jammed bosses" : "Боссы Jammed"}</th>
                <th>{L ? "Mimic chests" : "Сундуки-мимики"}</th>
                <th>{L ? "Fuse chests" : "Сундуки с фитилём"}</th>
                <th>{L ? "Room rewards" : "Награды за комнату"}</th>
                <th>{L ? "Ammo" : "Патроны"}</th>
              </tr>
            </thead>
            <tbody>
              {TABLE.map(r => (
                <tr key={r.c} className={r.c >= 10 ? "danger" : ""}>
                  <td><b>{r.c}</b></td>
                  <td>{r.e}</td>
                  <td>{r.b}</td>
                  <td>{r.m}</td>
                  <td>{r.f}</td>
                  <td>{r.d}</td>
                  <td>{r.a}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="curse-note">{L
          ? "Room rewards start at (1 + coolness − curse)% and recover ~9% per reward-less room (up to 85% on floor 1, 80% elsewhere). Ammo drops grow ×1.05 per curse point. At 100+ curse you receive no rewards for clearing rooms at all."
          : "Шанс наград за зачищенную комнату начинается с (1 + крутость − проклятие)% и восстанавливается примерно на 9% за каждую комнату без награды (до 85% на 1 этаже, 80% на остальных). Выпадение патронов растёт ×1.05 за очко проклятия. При 100+ проклятии наград за зачистку комнат нет вовсе."}</p>
      </section>

      {/* Cleanse */}
      <section className="curse-block">
        {sec("06", L ? "CLEANSING & SHRINE TEXTS" : "ОЧИЩЕНИЕ И ТЕКСТЫ АЛТАРЕЙ")}
        <p>{L
          ? "The Cleanse Shrine sets your curse back to 0. The Dice Shrine outcome \u201CCleansed\u201D removes up to 10 curse. Before praying, the shrine whispers a line that tells you how dark you already are:"
          : "Алтарь очищения ставит проклятие в 0. Результат «Cleansed» на алтаре костей снимает до 10 очков. Перед молитвой алтарь шепчет строчку, которая подсказывает, насколько ты уже темён:"}</p>
        <div className="curse-cleanse-grid">
          {CLEANSE.map(c => (
            <div className="curse-cleanse" key={c.range[0]}>
              <b>{c.range[0]}{c.range[1] > c.range[0] ? `–${c.range[1] === 99 ? "+" : c.range[1]}` : ""}</b>
              <span>{L ? c.en : c.ru}</span>
            </div>
          ))}
        </div>
        <p className="curse-note">{L
          ? "Curse can go negative: drop a cursed item after using the Cleanse Shrine. Praying at a Cleanse Shrine while curse is below 0 pays you 5 coins for each negative point and resets curse to 0 — a small profit trick."
          : "Проклятие может уйти в минус: выброси проклятый предмет после алтаря очищения. Молитва на алтаре очищения при проклятии ниже 0 выплатит тебе 5 монет за каждое отрицательное очко и снова обнулёт проклятие — маленькая Profit-уловка."}</p>
      </section>

      {/* Increasing / decreasing */}
      <section className="curse-block">
        {sec("07", L ? "HOW CURSE CHANGES" : "КАК МЕНЯЕТСЯ ПРОКЛЯТИЕ")}
        <div className="curse-two-col">
          <div>
            <h3>{L ? "Increases curse" : "Повышают проклятие"}</h3>
            <p className="curse-sub">{L ? "Cursed items (+curse while carried):" : "Проклятые предметы (+проклятие, пока несут):"}</p>
            <div className="curse-chips">{UP_ITEMS.map(chip)}</div>
            <p className="curse-sub">{L ? "Cursed guns:" : "Проклятое оружие:"}</p>
            <div className="curse-chips">{UP_GUNS.map(chip)}</div>
            <ul className="curse-list">
              <li>{L ? "Ammo Shrine +3.5 · Angel Shrine +1.5 · Dice Shrine \u201CCursed\u201D +5 · Hero Shrine sets curse to 9." : "Алтарь патронов +3.5 · Алтарь ангела +1.5 · Кости «Cursed» +5 · Алтарь героя ставит проклятие в 9."}</li>
              <li>{L ? "Buying anything from Cursula +2.5 (plus the item's own curse). Stealing from Cursula only +1." : "Покупка чего угодно у Cursula +2.5 (плюс проклятие самого предмета). Кража у Cursula только +1."}</li>
              <li>{L ? "Giving a gun to the Witches +2 · Smashing a Mirror +3.5 · Stealing from a shop +1." : "Отдать оружие Ведьмам +2 · Разбить зеркало +3.5 · Кража в магазине +1."}</li>
              <li>{L ? "Spice: +0.5 first use, +1 each after · Transform into Cormorant +3 · Lament Configurum items +1 · Cursed pots +1." : "Spice: +0.5 при первом использовании, далее +1 · Превращение в Cormorant +3 · Предметы Lament Configurum +1 · Проклятые горшки +1."}</li>
              <li>{L ? "Get the Badge, then talk to the police officer when he dies: +2." : "Получить Badge, затем поговорить с полицейским, когда он умрёт: +2."}</li>
            </ul>
          </div>
          <div>
            <h3>{L ? "Decreases curse" : "Понижают проклятие"}</h3>
            <ul className="curse-list">
              <li>{L ? "Drop any cursed item or gun you carry." : "Выбросить любой проклятый предмет или оружие, которое несёшь."}</li>
              <li>{L ? "Cleanse Shrine — sets curse to 0 (and pays 5 coins per negative point if curse is below 0)." : "Алтарь очищения — ставит проклятие в 0 (и платит 5 монет за каждое отрицательное очко, если проклятие ниже 0)."}</li>
              <li>{L ? "Dice Shrine outcome \u201CCleansed\u201D — removes up to 10 curse." : "Результат «Cleansed» на алтаре костей — снимает до 10 очков проклятия."}</li>
            </ul>
            <h3>{L ? "Other curse facts" : "Прочие факты о проклятии"}</h3>
            <ul className="curse-list">
              <li>{L ? "Curse carries over into the Past." : "Проклятие переходит в Прошлое (Past)."}</li>
              <li>{L ? "With at least 1 curse you can enter the Black Market without the usual 100 coins." : "Хотя бы 1 очко проклятия позволяет войти в Чёрный рынок без привычных 100 монет."}</li>
              <li>{L ? "Cursed items emit black smoke before pickup — pause or use the Super Hot Watch to make the particles stack and densify." : "Проклятые предметы выпускают чёрный дым до подбора — пауза или Super Hot Watch заставляют частицы скапливаться и густеть."}</li>
              <li>{L ? "Coolness and curse do not cancel each other out (except for room rewards, where coolness adds and curse subtracts)." : "Крутость и проклятие не отменяют друг друга (кроме наград за комнаты, где крутость добавляет, а проклятие вычитает)."}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer link */}
      <section className="curse-block curse-full-entry">
        <button className="outline-btn curse-full-btn" onClick={() => go("/curses/curse")}>
          {L ? "OPEN FULL CURSE ENTRY →" : "ОТКРЫТЬ ПОЛНУЮ ЗАПИСЬ О ПРОКЛЯТИИ →"}
        </button>
      </section>

      {/* Mini popup with cursed item info (data from RU wiki) */}
      {pop && (
        <>
          <div className="nav-drop-backdrop" onClick={() => setPop(null)} />
          <div className="mention-pop curse-pop" role="dialog" aria-label={pop.ru}>
            <div className="mention-pop-head">
              <span className="detail-symbol small purple">☠</span>
              <span className="mention-pop-title">
                <b>{pop.ru}</b>
                <small>{[pop.en, pop.type, pop.quality].filter(Boolean).join(" · ")}</small>
              </span>
            </div>
            {pop.curse != null && (
              <div className="curse-pop-curse">{L ? `CURSE ${pop.curse}` : `ПРОКЛЯТИЕ ${pop.curse}`}</div>
            )}
            <p className="mention-pop-text curse-pop-text">{pop.desc}</p>
            <div className="curse-pop-actions">
              {pop.site ? (
                <button className="outline-btn curse-pop-btn" onClick={() => { go(`/${pop.site}`); setPop(null); }}>
                  {L ? "OPEN FULL ENTRY →" : "ОТКРЫТЬ ПОЛНУЮ ЗАПИСЬ →"}
                </button>
              ) : (
                <a className="outline-btn curse-pop-btn" href={pop.url} target="_blank" rel="noreferrer">
                  {L ? "OPEN FULL PAGE ON WIKI →" : "ОТКРЫТЬ ПОЛНУЮ СТРАНИЦУ НА ВИКИ →"}
                </a>
              )}
              <button className="outline-btn curse-pop-close" onClick={() => setPop(null)}>
                {L ? "CLOSE" : "ЗАКРЫТЬ"}
              </button>
            </div>
            <div className="curse-pop-src">{L ? "Source: Enter the Gungeon Wiki (RU)" : "Источник: Enter the Gungeon Wiki (RU)"}</div>
          </div>
        </>
      )}
    </div>
  );
}
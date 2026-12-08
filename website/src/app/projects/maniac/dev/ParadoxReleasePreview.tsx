import { useState } from "react";
import { BrandLogo } from "../../../shared/ui/BrandLogo";
import { ParadoxDecor } from "../changelogs/paradox/ParadoxDecor";
import s from "./ParadoxReleasePreview.module.css";

const survivors = [
  {
    name: "Течис",
    role: "ТЕРРИТОРИЯ ПОД КОНТРОЛЕМ",
    text: "Три типа мин и ручной подрыв. Каждый проход может стать частью засады. Но взрыв не разбирает, кто свой.",
  },
  {
    name: "Лесничий",
    role: "НЕЗВАНЫМ ГОСТЯМ НЕ РАДЫ",
    text: "Капкан, перцовая шашка и фонарик. Подготовь тропу, задержи преследователя и выиграй время для команды.",
  },
  {
    name: "Инженер",
    role: "ШУМ — ВООБЩЕ НЕ ОТСЮДА",
    text: "Баррикады перекрывают путь, а акустические панели имитируют бег и работу за компьютером. Пусть охотник проверит ложный след.",
  },
  {
    name: "Хельсинг",
    role: "ИЗУЧИ СВОЮ ДОБЫЧУ",
    text: "Арбалет «Джекал», четыре типа болтов и заговорённая кровь. Изучай маньяка, ослабляй его и защищай союзников.",
  },
] as const;

/** Local art direction preview, deliberately outside the published release registry. */
export function ParadoxReleasePreview() {
  const [paused, setPaused] = useState(false);
  return (
    <div className={s.page} data-chronicle="1.3">
      <a className={s.skip} href="#chronicle-content">
        К содержанию
      </a>
      <ParadoxDecor paused={paused} />
      <header className={s.header}>
        <a href="/maniac-lab.html" aria-label="NecroDwarf — лаборатория Maniac">
          <BrandLogo />
        </a>
        <span className={s.previewLabel}>ПРЕДПРОСМОТР / MANIAC 1.3</span>
        <button
          className={s.motion}
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused(!paused)}
        >
          <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
          {paused ? "Продолжить анимации" : "Пауза анимаций"}
        </button>
      </header>
      <main id="main">
        <section className={s.hero} aria-labelledby="paradox-title">
          <div className={s.eyebrow}>
            <span /> MANIAC / ОБНОВЛЕНИЕ <b>1.3</b>
          </div>
          <p className={s.overline}>ПРАВИЛА ОХОТЫ МЕНЯЮТСЯ</p>
          <h1 id="paradox-title">
            Парадокс
            <br />
            <em>хищника</em>
          </h1>
          <p className={s.subtitle}>Овцы вышли на охоту</p>
          <p className={s.intro}>
            Слушай шаги. Не отводи взгляд.
            <br />И проверяй, куда ступаешь.
          </p>
          <a className={s.readLink} href="#chronicle-content">
            Внутри обновления <span aria-hidden="true">↓</span>
          </a>
          <div className={s.coordinates} aria-hidden="true">
            <span>ЗВУК / ВЗГЛЯД / ЛОВУШКА</span>
            <span>01 — 03</span>
          </div>
        </section>
        <div className={s.body} id="chronicle-content">
          <div className={s.releaseNote}>
            <span className={s.statusDot} /> Версия готовится к выпуску. Баланс
            и список исправлений уточняются.
          </div>
          <section className={s.section} aria-labelledby="predators-heading">
            <div className={s.sectionLabel}>
              <span>01</span> НОВЫЕ МАНЬЯКИ
            </div>
            <h2 id="predators-heading">
              Не каждый хищник
              <br />
              должен тебя видеть.
            </h2>
            <article className={s.character}>
              <span className={s.characterIndex} aria-hidden="true">
                I
              </span>
              <div>
                <p className={s.role}>ОН ТЕБЯ СЛЫШИТ</p>
                <h3>Варден</h3>
                <p>
                  Обычное зрение уступает место звуку: шум проявляет окружение
                  затухающими точками. Следы помогают выследить выживших, а
                  звуковая волна встречает тех, кто оказался на пути.
                </p>
              </div>
            </article>
            <article className={s.character}>
              <span className={s.characterIndex} aria-hidden="true">
                II
              </span>
              <div>
                <p className={s.role}>НЕ ОТВОДИ ВЗГЛЯД</p>
                <h3>SCP-173</h3>
                <p>
                  Взгляд удерживает статую на месте. Но наблюдателям приходится
                  моргать, напряжение растёт, а свет может погаснуть. Каждая
                  потеря зрительного контакта становится возможностью для
                  охотника.
                </p>
              </div>
            </article>
          </section>
          <div className={s.interlude}>
            <span aria-hidden="true">↗</span>
            <p>
              Но теперь
              <br />
              <em>охотятся обе стороны.</em>
            </p>
          </div>
          <section
            className={`${s.section} ${s.survivors}`}
            aria-labelledby="survivors-heading"
          >
            <div className={s.sectionLabel}>
              <span>02</span> НОВЫЕ ВЫЖИВШИЕ
            </div>
            <h2 id="survivors-heading">
              У добычи
              <br />
              появился план.
            </h2>
            {survivors.map((survivor, i) => (
              <article className={s.character} key={survivor.name}>
                <span className={s.characterIndex} aria-hidden="true">
                  0{i + 1}
                </span>
                <div>
                  <p className={s.role}>{survivor.role}</p>
                  <h3>{survivor.name}</h3>
                  <p>{survivor.text}</p>
                </div>
              </article>
            ))}
          </section>
          <footer className={s.footer}>
            <span>MANIAC / 1.3</span>
            <a href="#paradox-title">Вернуться к началу ↑</a>
            <p>
              Предпросмотр оформления. Полная хроника появится после подготовки
              текста обновления.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}

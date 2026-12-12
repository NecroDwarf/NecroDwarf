import art from "../../assets/releases/paradox/night-tome-clean.webp";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import s from "./AnatomyDecor.module.css";

type PlateLabel = {
  text: string;
  x: number;
  y: number;
  anchor: readonly [number, number];
  right?: boolean;
  primary?: boolean;
};

// Positions and anatomical targets within each 768 × 1024 half of the artwork.
// The actual leader ends are calculated from the rendered text boxes, not the bitmap.
const wolfLabels: PlateLabel[] = [
  { text: "Шерсть", x: 477, y: 90, anchor: [395, 180], primary: true },
  { text: "Таз", x: 35, y: 222, anchor: [151, 257], primary: true },
  { text: "Позвоночник", x: 323, y: 117, anchor: [245, 195] },
  { text: "Мышцы шеи", x: 689, y: 344, anchor: [590, 310], right: true },
  { text: "Рёбра", x: 254, y: 417, anchor: [320, 305] },
  {
    text: "Передняя конечность",
    x: 623,
    y: 487,
    anchor: [535, 520],
    right: true,
  },
  { text: "Задняя конечность", x: 278, y: 517, anchor: [185, 550] },
  { text: "Череп", x: 360, y: 661, anchor: [267, 702], primary: true },
  { text: "Скуловая дуга", x: 493, y: 704, anchor: [385, 750], right: true },
  { text: "Носовая кость", x: 644, y: 772, anchor: [550, 811], right: true },
  { text: "Затылочная кость", x: 59, y: 798, anchor: [152, 830] },
  { text: "Зубы", x: 657, y: 928, anchor: [575, 904], right: true },
  { text: "Нижняя челюсть", x: 221, y: 951, anchor: [308, 909] },
];
const sheepLabels: PlateLabel[] = [
  { text: "Лобная кость", x: 266, y: 68, anchor: [370, 125], primary: true },
  { text: "Рог", x: 709, y: 69, anchor: [622, 125], right: true },
  { text: "Глазница", x: 212, y: 136, anchor: [307, 186] },
  { text: "Носовая кость", x: 122, y: 216, anchor: [235, 260] },
  { text: "Зубной ряд", x: 531, y: 306, anchor: [450, 285], right: true },
  { text: "Руно", x: 301, y: 388, anchor: [230, 430], primary: true },
  {
    text: "Рёбра",
    x: 606,
    y: 418,
    anchor: [477, 525],
    right: true,
    primary: true,
  },
  { text: "Таз", x: 752, y: 529, anchor: [660, 565], right: true },
  { text: "Грудная клетка", x: 50, y: 705, anchor: [135, 650] },
  { text: "Рёберная дуга", x: 540, y: 736, anchor: [406, 680], right: true },
  {
    text: "Задняя конечность",
    x: 752,
    y: 823,
    anchor: [655, 850],
    right: true,
  },
  { text: "Передняя конечность", x: 127, y: 855, anchor: [212, 885] },
];

function PlateArt({ labels }: { labels: PlateLabel[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [leaders, setLeaders] = useState<{ text: string; path: string }[]>([]);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    let active = true;
    const measure = () => {
      if (!active) return;
      const bounds = element.getBoundingClientRect();
      const next = labels.flatMap((label, index) => {
        const box =
          element.querySelectorAll<HTMLElement>("[data-callout]")[index];
        const rect = box.getBoundingClientRect();
        if (!bounds.width || !rect.width) return [];
        const x = (label.anchor[0] / 768) * bounds.width;
        const y = (label.anchor[1] / 1024) * bounds.height;
        const centerX = (rect.left + rect.right) / 2 - bounds.left;
        const endX = (x < centerX ? rect.left : rect.right) - bounds.left;
        const endY = rect.bottom - bounds.top - 0.5;
        return [{ text: label.text, path: `M${x},${y} L${endX},${endY}` }];
      });
      setLeaders((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element
      .querySelectorAll("[data-callout]")
      .forEach((box) => observer.observe(box));
    void document.fonts.ready.then(measure);
    measure();
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [labels]);

  return (
    <div className={s.art} ref={root}>
      <div className={s.illustration}>
        <div className={s.contour}>
          <div className={s.tracing} />
        </div>
      </div>
      <svg className={s.leaders} width="100%" height="100%" aria-hidden="true">
        {leaders.map((leader) => (
          <path key={leader.text} data-leader={leader.text} d={leader.path} />
        ))}
      </svg>
      {labels.map(({ text, x, y, right, primary }) => (
        <div
          key={text}
          className={s.callout}
          data-callout={text}
          data-align={right ? "right" : "left"}
          data-primary={primary || undefined}
          style={{ left: `${(x / 768) * 100}%`, top: `${(y / 1024) * 100}%` }}
        >
          <span className={s.label}>{text}</span>
        </div>
      ))}
    </div>
  );
}

/** Decorative plates only; these drawings are not game statistics or a medical reference. */
export function AnatomyDecor() {
  return (
    <div
      className={s.scene}
      aria-hidden="true"
      data-anatomy-decor=""
      style={{ "--plate-art": `url(${art})` } as CSSProperties}
    >
      <div className={`${s.plate} ${s.wolves}`}>
        <p>ВОЛКИ</p>
        <span className={s.number}>Табл. I — Хищник</span>
        <PlateArt labels={wolfLabels} />
        <span className={s.caption}>Рис. I. Строение охотника</span>
      </div>
      <div className={`${s.plate} ${s.sheep}`}>
        <p>ОВЦЫ</p>
        <span className={s.number}>Табл. II — Добыча</span>
        <PlateArt labels={sheepLabels} />
        <span className={s.caption}>Рис. II. У добычи появились зубы</span>
      </div>
    </div>
  );
}

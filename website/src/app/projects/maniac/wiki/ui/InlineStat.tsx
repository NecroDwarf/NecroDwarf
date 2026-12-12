import { GameGlyph } from "./GameGlyph";
import { statLabels, type StatSymbol } from "../data/stat-labels";
import s from "./InlineStat.module.css";

function positionTooltip(element: HTMLSpanElement) {
  const box = element.getBoundingClientRect();
  const half = Math.min(180, window.innerWidth - 24) / 2;
  const center = Math.max(
    12 + half,
    Math.min(window.innerWidth - 12 - half, box.left + box.width / 2),
  );
  const below = box.top < 56;
  element.style.setProperty("--stat-tip-x", `${center}px`);
  element.style.setProperty(
    "--stat-tip-y",
    `${below ? box.bottom + 8 : box.top - 8}px`,
  );
  element.style.setProperty("--stat-tip-shift", below ? "0%" : "-100%");
}

export function InlineStat({
  name,
  original,
  label,
  interactive = true,
}: {
  name: StatSymbol;
  original?: string;
  label?: string;
  interactive?: boolean;
}) {
  return (
    <span
      className={s.stat}
      role="img"
      aria-label={label ?? statLabels[name]}
      tabIndex={interactive ? 0 : undefined}
      onPointerEnter={(event) => positionTooltip(event.currentTarget)}
      onFocus={(event) => positionTooltip(event.currentTarget)}
    >
      <GameGlyph name={name} />
      {original && (
        <span className={s.original} aria-hidden="true">
          {original}
        </span>
      )}
    </span>
  );
}

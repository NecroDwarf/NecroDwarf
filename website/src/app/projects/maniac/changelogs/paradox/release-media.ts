import type { ChronicleMedia } from "../content/types";
import sources from "../../assets/releases/paradox/media/sources.json";
import wardenEcho from "../../assets/releases/paradox/media/warden-echolocation.gif";
import wardenWave from "../../assets/releases/paradox/media/warden-wave.gif";
import scp from "../../assets/releases/paradox/media/scp-173.webp";
import run from "../../assets/releases/paradox/media/run.webp";
import jump from "../../assets/releases/paradox/media/jump.webp";
import exhaustion from "../../assets/releases/paradox/media/stamina-exhaustion.webp";
import roll from "../../assets/releases/paradox/media/roll-concrete.webp";
import wardenEchoPoster from "../../assets/releases/paradox/media/warden-echolocation.poster.webp";
import wardenWavePoster from "../../assets/releases/paradox/media/warden-wave.poster.webp";
import scpPoster from "../../assets/releases/paradox/media/scp-173.poster.webp";
import runPoster from "../../assets/releases/paradox/media/run.poster.webp";
import jumpPoster from "../../assets/releases/paradox/media/jump.poster.webp";
import exhaustionPoster from "../../assets/releases/paradox/media/stamina-exhaustion.poster.webp";
import rollPoster from "../../assets/releases/paradox/media/roll-concrete.poster.webp";

const animations: Record<string, string> = {
  "warden-echolocation": wardenEcho,
  "warden-wave": wardenWave,
  "scp-173": scp,
  run,
  jump,
  "stamina-exhaustion": exhaustion,
  "roll-concrete": roll,
};
const posters: Record<string, string> = {
  "warden-echolocation": wardenEchoPoster,
  "warden-wave": wardenWavePoster,
  "scp-173": scpPoster,
  run: runPoster,
  jump: jumpPoster,
  "stamina-exhaustion": exhaustionPoster,
  "roll-concrete": rollPoster,
};
function media(id: string, title: string, description: string): ChronicleMedia {
  const source = sources.find((entry) => entry.name === id)!;
  return {
    id,
    title,
    description,
    src: animations[id],
    poster: posters[id],
    width: source.width,
    height: source.height,
  };
}

// Shared by the published chronicle and its local themed preview.
export const paradoxBlockMedia: Readonly<
  Record<string, readonly ChronicleMedia[]>
> = {
  Варден: [
    media(
      "warden-echolocation",
      "Звуковое зрение",
      "Окружение глазами Вардена: шум проявляется облаком затухающих точек.",
    ),
    media(
      "warden-wave",
      "Звуковая волна",
      "Подготовка и выстрел звуковой волной от первого лица.",
    ),
  ],
  "SCP-173": [
    media(
      "scp-173",
      "Не отводите взгляд",
      "Одна сцена глазами статуи и выжившего: наблюдение и моргание.",
    ),
  ],
  Стамина: [
    media(
      "run",
      "Бег и запас сил",
      "Спринт от первого и третьего лица; расход стамины виден на шкале.",
    ),
    media("jump", "Цена прыжка", "Прыжок с земли расходует ячейку стамины."),
    media(
      "stamina-exhaustion",
      "Когда силы на исходе",
      "Истощение запаса стамины во время бега.",
    ),
  ],
  Кувырок: [
    media(
      "roll-concrete",
      "Кувырок в движении",
      "Анимация кувырка и индикация расхода стамины.",
    ),
  ],
};

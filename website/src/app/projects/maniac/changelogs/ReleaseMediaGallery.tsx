import { useEffect, useRef, useState } from "react";
import type { ChronicleMedia } from "./content/types";
import s from "./ReleaseMediaGallery.module.css";

function ReleaseMedia({ media }: { media: ChronicleMedia }) {
  const figure = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [requestedPlay, setRequestedPlay] = useState<boolean | null>(null);
  const playing = visible && (requestedPlay ?? !reducedMotion);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(preference.matches);
      setRequestedPlay(null);
    };
    update();
    preference.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
    });
    observer.observe(figure.current!);
    return () => {
      preference.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  return (
    <figure className={s.figure} ref={figure} data-release-media={media.id}>
      <img
        className={s.image}
        src={playing ? media.src : media.poster}
        width={media.width}
        height={media.height}
        alt={media.description}
        loading="lazy"
        decoding="async"
      />
      <figcaption className={s.caption}>
        <span className={s.text}>
          <strong className={s.title}>{media.title}</strong>
          <span>{media.description}</span>
        </span>
        <button
          className={s.control}
          type="button"
          aria-label={`${playing ? "Остановить" : "Смотреть"} анимацию: ${media.title}`}
          aria-pressed={playing}
          onClick={() => setRequestedPlay(!playing)}
        >
          <span aria-hidden="true">{playing ? "Ⅱ" : "▷"}</span>
          {playing ? "Остановить" : "Смотреть"}
        </button>
      </figcaption>
    </figure>
  );
}

export function ReleaseMediaGallery({
  media,
}: {
  media: readonly ChronicleMedia[];
}) {
  if (!media.length) return null;
  return (
    <div className={s.gallery} data-release-media-gallery="">
      <div className={s.items}>
        {media.map((entry) => (
          <ReleaseMedia key={entry.id} media={entry} />
        ))}
      </div>
    </div>
  );
}

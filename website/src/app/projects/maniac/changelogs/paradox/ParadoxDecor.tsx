import { useEffect, useId, useState } from "react";
import type { CSSProperties } from "react";
import panel from "../../assets/releases/paradox/engineer_panel.webp";
import mine from "../../assets/releases/paradox/techies_mine_red.webp";
import trap from "../../assets/releases/paradox/forester_trap.webp";
import bolt from "../../assets/releases/paradox/helsing-bolt.webp";
import laboratory from "../../assets/releases/paradox/scp-lab.webp";
import blood from "../../assets/releases/paradox/blood-marks.webp";
import sculk from "../../assets/releases/paradox/sculk.png";
import sculkVein from "../../assets/releases/paradox/sculk_vein.png";
import s from "./ParadoxDecor.module.css";

const sculkVeins = [
  {
    d: "M199-22C177 31 157 85 155 140C152 201 161 258 145 307C132 340 117 351 117 397C117 441 104 472 107 518C109 568 88 598 101 649",
    width: 18,
  },
  { d: "M101 649C77 662 64 672 60 704C41 725 19 741-13 762", width: 14 },
  {
    d: "M101 649C142 653 157 673 198 674C239 675 260 702 270 739C280 770 313 754 338 750C368 743 382 755 426 728",
    width: 17,
  },
  {
    d: "M270 739C263 783 282 815 280 856C279 905 267 944 239 977L236 1024",
    width: 15,
  },
  { d: "M338 750C348 786 321 788 328 811C352 823 386 819 425 844", width: 10 },
  {
    d: "M140 305C164 287 168 260 171 229M117 397C146 385 158 365 154 346M198 674C204 650 194 628 214 609M279 856C305 839 313 841 332 842M60 704C69 724 47 736 37 748M338 750C346 731 369 731 372 710",
    width: 8,
  },
];
const sculkBeds = [
  "M-30 810C10 783 42 764 60 704C65 678 78 655 101 649C142 653 157 673 198 674C239 675 260 702 270 739C280 770 266 791 279 825C294 870 269 929 236 977L236 1040H-30Z",
  "M339-24C324 2 338 22 329 38C318 57 330 63 326 79L337 107L348 80C372 74 371 39 373-25Z",
  "M371 710C353 713 357 732 341 737C326 744 340 766 335 781C325 799 342 812 358 811L427 849V712L400 714C383 700 378 705 371 710Z",
];
const sculkSpots = [
  { x: 82, y: 881, rx: 137, ry: 115, period: 10, delay: -4 },
  { x: 347, y: 45, rx: 43, ry: 77, period: 12, delay: -7 },
  { x: 151, y: 244, rx: 55, ry: 115, period: 9, delay: -2 },
  { x: 131, y: 658, rx: 106, ry: 91, period: 11, delay: -6 },
  { x: 313, y: 796, rx: 90, ry: 110, period: 7, delay: -3 },
];
function SculkPatch() {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={s.sculk}
      viewBox="0 0 420 1000"
      fill="none"
      preserveAspectRatio="none"
      data-sculk=""
    >
      <defs>
        <pattern
          id={id + "bulk"}
          width="64"
          height="64"
          patternUnits="userSpaceOnUse"
          overflow="hidden"
        >
          <image
            href={sculk}
            width="64"
            height="256"
            className={s.pixelTexture}
          />
        </pattern>
        <pattern
          id={id + "vein"}
          width="64"
          height="64"
          patternUnits="userSpaceOnUse"
          overflow="hidden"
        >
          <image
            href={sculkVein}
            width="64"
            height="256"
            className={s.pixelTexture}
          />
        </pattern>
        <filter id={id + "edge"} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".025 .04"
            numOctaves="3"
            seed="173"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter
          id={id + "bedEdge"}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".025 .04"
            numOctaves="3"
            seed="174"
            result="bedNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="bedNoise"
            scale="13"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={id + "light"}>
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 .16  0 0 0 0 .68  0 0 0 0 .67  0 .9 .8 0 -.12"
          />
        </filter>
        <mask
          id={id + "bed"}
          maskUnits="userSpaceOnUse"
          x="-30"
          y="-20"
          width="480"
          height="1040"
        >
          <g filter={"url(#" + id + "bedEdge)"} data-sculk-beds="">
            {sculkBeds.map((bed, i) => (
              <path key={i} d={bed} fill="#fff" />
            ))}
          </g>
          <g filter={"url(#" + id + "edge)"} data-sculk-veins="">
            {sculkVeins.map((vein, i) => (
              <path
                key={i}
                d={vein.d}
                stroke="#fff"
                strokeWidth={vein.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </mask>
        <radialGradient id={id + "soft"}>
          <stop stopColor="#fff" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "spill"}>
          <stop stopColor="#458f83" stopOpacity=".12" />
          <stop offset="1" stopColor="#458f83" stopOpacity="0" />
        </radialGradient>
        {sculkSpots.map((spot, i) => (
          <mask
            key={i}
            id={id + "spot" + i}
            maskUnits="userSpaceOnUse"
            x="0"
            y="-20"
            width="420"
            height="1040"
          >
            <ellipse
              cx={spot.x}
              cy={spot.y}
              rx={spot.rx}
              ry={spot.ry}
              fill={"url(#" + id + "soft)"}
            />
          </mask>
        ))}
      </defs>
      <ellipse
        cx="106"
        cy="840"
        rx="140"
        ry="155"
        fill={"url(#" + id + "spill)"}
        className={s.sculkSpill}
      />
      <g mask={"url(#" + id + "bed)"} data-sculk-feather="">
        <g className={s.sculkMatter}>
          <path d="M-30-20h480v1040H-30z" fill="#06151a" />
          <path
            d="M-30-20h480v1040H-30z"
            fill={"url(#" + id + "bulk)"}
            opacity=".8"
          />
          <path
            d="M-30-20h480v1040H-30z"
            fill={"url(#" + id + "vein)"}
            opacity=".1"
          />
        </g>
        <g className={s.sculkEmission} data-sculk-emission="">
          <g filter={"url(#" + id + "light)"}>
            <path
              d="M-30-20h480v1040H-30z"
              fill={"url(#" + id + "bulk)"}
              opacity=".26"
            />
            {sculkSpots.map((spot, i) => (
              <path
                key={i}
                d="M-30-20h480v1040H-30z"
                fill={"url(#" + id + "bulk)"}
                mask={"url(#" + id + "spot" + i + ")"}
                className={s.sculkSpot}
                data-sculk-spot={i}
                style={
                  {
                    "--pulse-period": spot.period + "s",
                    "--pulse-delay": spot.delay + "s",
                  } as CSSProperties
                }
              />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}
function BloodMarks() {
  return (
    <img
      className={s.blood}
      src={blood}
      width="640"
      height="1440"
      alt=""
      data-blood=""
    />
  );
}
function binaryRow(index: number) {
  return (((index + 29) * 2654435761) >>> 0)
    .toString(2)
    .padStart(32, "0")
    .slice(0, 24);
}
function BinaryTerminal({ paused }: { paused: boolean }) {
  const [tick, setTick] = useState(87);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const sync = () => {
      window.clearInterval(timer);
      if (!paused && !preference.matches)
        timer = window.setInterval(
          () => setTick((value) => (value + 1) % (24 * 2048)),
          60,
        );
    };
    sync();
    preference.addEventListener("change", sync);
    return () => {
      window.clearInterval(timer);
      preference.removeEventListener("change", sync);
    };
  }, [paused]);
  const row = Math.floor(tick / 24);
  return (
    <div
      className={s.computer}
      data-equipment="computer"
      data-recessed-terminal=""
    >
      <div className={s.terminalWallGlow} />
      <div className={s.monitor}>
        <div className={s.terminalRecess} />
        <span className={s.monitorLabel}>SCP / ТЕРМИНАЛ 03</span>
        {[0, 1, 2, 3].map((corner) => (
          <i key={corner} className={s.terminalFastener} data-corner={corner} />
        ))}
        <div className={s.screen} data-screen-emission="">
          <div className={s.binary} data-binary-output="">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i}>{binaryRow(row - 5 + i)}</span>
            ))}
            <span>
              {binaryRow(row).slice(0, tick % 24)}
              <i className={s.cursor} />
            </span>
          </div>
        </div>
        <div className={s.terminalKeypad}>
          {Array.from({ length: 24 }, (_, key) => (
            <i key={key} />
          ))}
        </div>
        <span className={s.terminalCaption}>СЕКТОР / 173</span>
        <span className={s.monitorLed} />
      </div>
    </div>
  );
}

/** Shared ambient light with separate material emission for sculk flecks and the screen. */
export function ParadoxDecor({ paused = false }: { paused?: boolean }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const stopped = paused || hidden;
  return (
    <div
      className={s.scene}
      data-paradox-scene=""
      data-paused={stopped}
      aria-hidden="true"
    >
      <div className={s.room} data-room-lighting="">
        <div className={s.left} data-scene-side="predators">
          <img
            className={s.wall}
            src={laboratory}
            width="640"
            height="1440"
            alt=""
          />
          <BloodMarks />
          <SculkPatch />
          <div className={s.echo}>
            <i />
            <i />
            <i />
          </div>
          <div className={s.echoMesh} />
          <span className={s.sector}>СЕКТОР / 173</span>
        </div>
        <div className={s.right} data-scene-side="survivors">
          <img
            className={s.wall}
            src={laboratory}
            width="640"
            height="1440"
            alt=""
          />
          <div className={s.panelAssembly} data-panel-assembly="">
            <div className={s.panel} data-equipment="panel">
              <img src={panel} width="640" height="640" alt="" />
              <span className={s.panelBracket} />
              <span className={s.panelMountBolt} data-panel-bolt="" />
              <span className={s.panelIndicator} />
              <div className={s.decoyPulse}>
                <i />
                <i />
                <i />
              </div>
            </div>

            <span className={s.panelImpact} data-panel-impact="" />
            <div
              className={s.bolt}
              data-equipment="bolt"
              data-arrow-direction="predators"
              data-embedded-in="panel"
            >
              <span className={s.boltShadow} />
              <svg className={s.impact} viewBox="0 0 100 100" fill="none">
                <path
                  d="m50 50-16-9-5-17m21 26 15-15 3-23M50 50l18 11 19 1M50 50l-5 18-12 17m17-35-23 7-14-2"
                  stroke="#090e0e"
                  strokeWidth="1.5"
                />
                <path d="m50 50 9-9-2 13-7 6-7-10 4-6z" fill="#080d0e" />
                <path
                  d="m48 41 9-2 6 6m-20 8 6 10 7-2"
                  stroke="#91998a"
                  strokeOpacity=".5"
                />
              </svg>
              <img src={bolt} width="640" height="320" alt="" />
              <span className={s.insertionRim} />
              <span className={s.arrowTip} data-arrow-tip="" />
              <div
                className={s.hangingTrap}
                data-equipment="trap"
                data-attached-to="bolt"
              >
                <svg className={s.trapHanger} viewBox="0 0 40 36" fill="none">
                  <path
                    d="M16 5c0-6 10-6 10 0v9m-6-4v15"
                    stroke="#131d18"
                    strokeWidth="5"
                  />
                  <path
                    d="M16 5c0-6 10-6 10 0v9m-6-4v15"
                    stroke="#9aa48b"
                    strokeWidth="2"
                  />
                  <ellipse
                    cx="20"
                    cy="26"
                    rx="4"
                    ry="7"
                    stroke="#87937d"
                    strokeWidth="2"
                  />
                </svg>
                <img src={trap} width="640" height="640" alt="" />
              </div>
            </div>
          </div>
          <BinaryTerminal paused={stopped} />
        </div>
        <div
          className={s.mine}
          data-equipment="mine"
          data-viewport-corner="bottom-right"
        >
          <img src={mine} width="640" height="640" alt="" />
        </div>
      </div>
      <div className={s.vignette} />
    </div>
  );
}

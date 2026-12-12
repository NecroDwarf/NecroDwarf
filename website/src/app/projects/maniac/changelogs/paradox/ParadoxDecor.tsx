import { useEffect, useId, useState } from "react";
import type { CSSProperties } from "react";
import panel from "../../assets/releases/paradox/engineer_panel.webp";
import mine from "../../assets/releases/paradox/techies_mine_red.webp";
import trap from "../../assets/releases/paradox/forester_trap.webp";
import bolt from "../../assets/releases/paradox/helsing-bolt.webp";
import laboratory from "../../assets/releases/paradox/scp-lab.webp";
import blood from "../../assets/releases/paradox/blood-marks.webp";
import sculk from "../../assets/releases/paradox/sculk-colony.webp";
import sculkGlow from "../../assets/releases/paradox/sculk-emission.webp";
import s from "./ParadoxDecor.module.css";

const sculkSpots = [
  { x: 95, y: 1260, rx: 210, ry: 210, period: 10, delay: -4 },
  { x: 492, y: 200, rx: 120, ry: 130, period: 12, delay: -7 },
  { x: 210, y: 545, rx: 170, ry: 160, period: 9, delay: -2 },
  { x: 78, y: 920, rx: 190, ry: 180, period: 11, delay: -6 },
  { x: 565, y: 1050, rx: 140, ry: 210, period: 7, delay: -3 },
];
function WallLamp() {
  return (
    <div className={s.lamp} data-wall-lamp="">
      <span className={s.lampHousing} />
      <span className={s.lampTube} />
      <span className={s.lampPool} />
    </div>
  );
}
function SculkPatch() {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={s.sculk}
      viewBox="0 0 640 1440"
      preserveAspectRatio="none"
      data-sculk=""
    >
      <defs>
        <radialGradient id={id + "spot"}>
          <stop stopColor="#fff" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {sculkSpots.map((spot, i) => (
          <mask
            key={i}
            id={id + "spot" + i}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="640"
            height="1440"
          >
            <ellipse
              cx={spot.x}
              cy={spot.y}
              rx={spot.rx}
              ry={spot.ry}
              fill={"url(#" + id + "spot)"}
            />
          </mask>
        ))}
      </defs>
      <image
        className={s.sculkHalo}
        href={sculkGlow}
        width="640"
        height="1440"
      />
      <image
        className={s.sculkMatter}
        href={sculk}
        width="640"
        height="1440"
        data-sculk-material=""
      />
      <image
        className={s.sculkEmission}
        href={sculkGlow}
        width="640"
        height="1440"
        data-sculk-emission=""
      />
      {sculkSpots.map((spot, i) => (
        <image
          key={i}
          href={sculkGlow}
          width="640"
          height="1440"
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
          <WallLamp />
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
          <WallLamp />
          <div className={s.panelAssembly} data-panel-assembly="">
            <div className={s.panel} data-equipment="panel">
              <img src={panel} width="640" height="640" alt="" />
              <svg
                className={s.panelWound}
                viewBox="0 0 100 100"
                fill="none"
                data-panel-damage=""
              >
                <path
                  d="m27 35 18-13 18 7 15 14-9 23-19 10-23-14-6-15z"
                  fill="#060b08"
                />
                <path
                  d="m27 35 10 5 8-18-1 18 19-11-9 15 24-1-18 10 9 13-20-4 1 14-12-17-11 3 6-14-12-1z"
                  fill="#6f7755"
                  stroke="#a8ad7b"
                  strokeWidth="1.5"
                />
                <path d="m36 42 13-8 15 10 1 16-18 9-13-15z" fill="#070d0a" />
                <path
                  d="m31 35-12-9m45 5 11-13M72 59l15 10M39 69l-6 15"
                  stroke="#121c14"
                  strokeWidth="3"
                />
                <path
                  d="m42 45-12 8 8 13m17-26 12-9"
                  stroke="#976b43"
                  strokeWidth="1.7"
                />
              </svg>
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
              <img src={bolt} width="640" height="320" alt="" />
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
            <svg
              className={s.panelEntryLip}
              viewBox="0 0 100 100"
              fill="none"
              data-panel-entry-lip=""
            >
              <path
                d="m28 48 10-5 5 12 11 5-7 12-14-9z"
                fill="#727c56"
                stroke="#a0aa78"
                strokeWidth="2"
              />
              <path d="m28 48 9 9 10 15" stroke="#182319" strokeWidth="3" />
            </svg>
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

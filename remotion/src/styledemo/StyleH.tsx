import React from "react";
import {AbsoluteFill, OffthreadVideo, Img, Sequence, Freeze, staticFile, useCurrentFrame, interpolate, Easing} from "remotion";
import caps from "./caps_h.json";
import {loadFont as loadManrope} from "@remotion/google-fonts/Manrope";
import {loadFont as loadVibes} from "@remotion/google-fonts/GreatVibes";
import {loadFont as loadMono} from "@remotion/google-fonts/IBMPlexMono";

/* Стиль-меню v5: горизонтальная съёмка внутри вертикального рилса.
   Кадр 1078×662 стоит целиком, без приближения до вертикали. Сверху — место для заголовка, снизу — субтитры.
   Палитра Puff: вишнёвый #8E1825, голубой #C8D9EC, сливочный #FFEDAD, шоколад #3D2722.
   Шрифты: Manrope (всё, межбуквенное −4,5%) + Great Vibes (акцент) + IBM Plex Mono (машинка).
   Правила: ничего не перекрывает лицо (в кадре ≈ x 480–620, y 790–950); фото скругление 8; текст только проявляется.
   Исходник — public/sd/h (не в git). */

const IN = loadManrope("normal", {weights: ["400", "500", "600", "700", "800"], subsets: ["cyrillic", "latin"]}).fontFamily;
const SCR = loadVibes("normal", {weights: ["400"], subsets: ["cyrillic", "latin"]}).fontFamily;
const MONO = loadMono("normal", {weights: ["500"], subsets: ["cyrillic", "latin"]}).fontFamily;

export const H_LEN = 105;
const W = 1080, H = 1920;
const VW = 1078, VH = 662, K = W / VW;           // исходник и масштаб «по ширине»
const BY = 620, BH = Math.round(VH * K);         // полоса видео: y 620–1283, по центру кадра
const BB = BY + BH;
const SAFE = {l: 72, r: 893, t: 260, b: 1382};
const CX = (SAFE.l + SAFE.r) / 2;
const INK = "#3D2722", CREAM = "#FFEDAD", ACC = "#8E1825", BLUE = "#C8D9EC", GREY = "#9A7E72", PAPER = "#FFF6D9";
const SH = "0 14px 34px rgba(61,39,34,.18)";
const R = 8;
const CAP = 42, CAPY = BB + 34, TOPY = 330;

type Cap = {w: string; s: number; e: number};
const CAPS = caps as Cap[];
const sd = (n: string) => staticFile(`sd/${n}`);
const pad3 = (n: number) => String(n).padStart(3, "0");
const clampI = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clampI, easing: Easing.out(Easing.cubic)});
const nb = (s: string) => s.replace(/(^|\s)(в|во|с|со|к|ко|и|а|о|об|у|на|за|по|из|от|до|не|но|ни|что|как|я|ты|он|это)\s/gi, (m, a, w) => `${a}${w}\u00A0`);
const head = (size = 96): React.CSSProperties => ({fontFamily: IN, fontWeight: 800, fontSize: size, lineHeight: 0.98, letterSpacing: "-0.045em", textWrap: "balance" as any});
const small = (size = CAP, wt = 600): React.CSSProperties => ({fontFamily: IN, fontWeight: wt, fontSize: size, lineHeight: 1.3, letterSpacing: "-0.045em", textWrap: "balance" as any});
const inSafe: React.CSSProperties = {position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, textAlign: "center"};

const curIdx = (t: number) => CAPS.findIndex((c) => t >= c.s && t < c.e);
const phrase = (t: number, n = 3) => {
  let i = curIdx(t);
  if (i < 0) { i = CAPS.findIndex((c) => c.s > t) - 1; if (i < 0 || t - CAPS[i].e > 0.6) return null; }
  const a = Math.floor(i / n) * n;
  return {words: CAPS.slice(a, a + n), cur: i - a};
};

/** Кадр исходника в окне (x, y, w, h): точка исходника (cx, cy) — в центре окна, масштаб s поверх «по ширине». */
const geo = (x: number, y: number, w: number, h: number, cx = VW / 2, cy = VH / 2, s = 1): React.CSSProperties =>
  ({position: "absolute", left: x + w / 2 - cx * K * s, top: y + h / 2 - cy * K * s, width: VW * K * s, height: VH * K * s});
const Vid: React.FC<{t0: number; x?: number; y?: number; w?: number; h?: number; cx?: number; cy?: number; s?: number; style?: React.CSSProperties}> =
  ({t0, x = 0, y = BY, w = W, h = BH, cx, cy, s = 1, style}) => (
    <div style={{position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", ...style}}>
      <OffthreadVideo src={sd("h/vid.mp4")} startFrom={Math.round(t0 * 30)} muted style={geo(0, 0, w, h, cx, cy, s)} />
    </div>
  );
const Matte: React.FC<{name: string; f: number; g: React.CSSProperties; clip?: React.CSSProperties; filter?: string}> = ({name, f, g, clip, filter}) => (
  <div style={{position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", ...clip}}>
    <Img src={sd(`h/matte/${name}/${pad3(Math.min(f, 107))}.png`)} style={{...g, filter}} />
  </div>
);
const In: React.FC<{f: number; s: number; style?: React.CSSProperties; children: React.ReactNode}> = ({f, s, style, children}) =>
  <div style={{position: "absolute", opacity: ease(f, s, s + 5), ...style}}>{children}</div>;

/** Фон полей: сливочный по умолчанию. */
const Page: React.FC<{bg?: string; children: React.ReactNode}> = ({bg = CREAM, children}) => <AbsoluteFill style={{background: bg}}>{children}</AbsoluteFill>;

/** Субтитры под видео. */
const Cap3: React.FC<{t: number; y?: number; color?: string; size?: number; l?: number; r?: number; align?: "center" | "left"; n?: number}> =
  ({t, y = CAPY, color = INK, size = CAP, l = SAFE.l, r = W - SAFE.r, align = "center", n = 3}) => {
    const p = phrase(t, n); if (!p) return null;
    return <div style={{position: "absolute", left: l, right: r, top: y, textAlign: align, ...small(size, 700), color}}>{nb(p.words.map((w) => w.w).join(" "))}</div>;
  };
const Cap1: React.FC<{t: number; y?: number; size?: number; color?: string}> = ({t, y = CAPY, size = 56, color = INK}) => {
  const i = curIdx(t); if (i < 0) return null;
  return <div style={{...inSafe, top: y - 6, ...small(size, 700), color}}>{CAPS[i].w}</div>;
};
/** Вишнёвый прямоугольник со сливочным текстом. */
const Tag: React.FC<{f: number; s: number; x: number; y: number; align?: "left" | "center"; size?: number; children: React.ReactNode}> = ({f, s, x, y, align = "center", size = 40, children}) => (
  <In f={f} s={s} style={{left: x, top: y, transform: align === "center" ? "translateX(-50%)" : undefined}}>
    <div style={{background: ACC, color: CREAM, padding: `${size * 0.36}px ${size * 0.7}px`, ...small(size, 700), lineHeight: 1.15, whiteSpace: "nowrap"}}>{children}</div>
  </In>
);
const Kicker: React.FC<{children: React.ReactNode; color?: string; y?: number}> = ({children, color = GREY, y = TOPY - 40}) =>
  <div style={{...inSafe, top: y, ...small(28, 600), color}}>{children}</div>;

/** Уведомление в стиле телефона (без логотипов). */
const Notif: React.FC<{app: string; txt: string; col: string}> = ({app, txt, col}) => (
  <div style={{display: "flex", gap: 16, alignItems: "center", background: "#fff", borderRadius: 18, padding: "14px 18px", boxShadow: SH, width: 600}}>
    <div style={{flex: "none", width: 48, height: 48, borderRadius: 12, background: col}} />
    <div style={{flex: 1, minWidth: 0}}>
      <div style={{...small(22, 700), color: INK, lineHeight: 1.2}}>{app} <span style={{color: GREY, fontWeight: 500}}>· сейчас</span></div>
      <div style={{...small(24, 500), color: INK, lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>{txt}</div>
    </div>
  </div>
);

const Check: React.FC<{on: number}> = ({on}) => (
  <div style={{flex: "none", width: 46, height: 46, borderRadius: "50%", border: `3px solid ${on > 0 ? ACC : "#E6D49A"}`, background: on > 0 ? ACC : "transparent", display: "grid", placeItems: "center",
    color: CREAM, fontFamily: IN, fontWeight: 800, fontSize: 26}}>{on > 0 ? "↑" : ""}</div>
);
const Mark: React.FC<{ok: boolean; x?: number; y?: number}> = ({ok, x = CX - 32, y = 400}) => (
  <div style={{position: "absolute", left: x, top: y, width: 64, height: 64, borderRadius: "50%", background: ok ? BLUE : ACC, display: "grid", placeItems: "center",
    color: ok ? INK : CREAM, fontFamily: IN, fontWeight: 800, fontSize: 36}}>{ok ? "✓" : "✕"}</div>
);
const Wave: React.FC<{f: number; y?: number}> = ({f, y = BB + 40}) => (
  <div style={{position: "absolute", left: 220, right: 220, top: y, height: 70, display: "flex", gap: 8, alignItems: "center"}}>
    {Array.from({length: 26}, (_, i) => <div key={i} style={{flex: 1, borderRadius: 4, background: ACC, opacity: 0.85, height: `${18 + 82 * Math.abs(Math.sin(f / 4 + i * 0.7) * Math.sin(i * 1.7 + 1))}%`}} />)}
  </div>
);
const Stripes: React.FC = () => <div style={{position: "absolute", inset: 0, background: `repeating-linear-gradient(90deg, ${ACC} 0 96px, ${BLUE} 96px 192px)`}} />;

/** Телефон с главным экраном. */
const Phone: React.FC<{f: number; x: number; y: number; w: number; gone: number}> = ({f, x, y, w, gone}) => {
  const h = w * 2; const cols = ["#C8D9EC", "#E8B4A0", "#B9D3B0", "#F2D37A", "#D9C6E8", "#A9C7D6", "#EFC8C8", "#CFE0A8", "#F0DDB0", "#BFD9D2", "#E4C9A8", "#C9CDE8"];
  const apps = cols.map((c, i) => ({c, name: i === 4 ? "TikTok" : i === 7 ? "Instagram" : ""}));
  return (
    <div style={{position: "absolute", left: x, top: y, width: w, height: h, borderRadius: w * 0.14, background: INK, padding: w * 0.045, boxShadow: SH}}>
      <div style={{width: "100%", height: "100%", borderRadius: w * 0.1, background: PAPER, padding: `${w * 0.16}px ${w * 0.07}px`, display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: w * 0.07, alignContent: "start"}}>
        {apps.map((a, i) => (
          <div key={i} style={{display: "flex", flexDirection: "column", alignItems: "center", gap: 4, opacity: a.name ? 1 - gone : 1, transform: a.name ? `scale(${1 - 0.3 * gone})` : undefined}}>
            <div style={{width: w * 0.2, height: w * 0.2, borderRadius: w * 0.05, background: a.name ? ACC : a.c}} />
            <div style={{fontFamily: IN, fontWeight: 600, fontSize: w * 0.055, color: INK, height: w * 0.07, letterSpacing: "-0.03em"}}>{a.name}</div>
          </div>))}
      </div>
    </div>
  );
};

export const StyleH: React.FC<{kind: string; t0: number}> = ({kind, t0}) => {
  const f = useCurrentFrame();
  const t = t0 + f / 30;
  const band = <Vid t0={t0} />;
  const ok = f >= 52;

  switch (kind) {
    /* ---------- Раскладка ---------- */
    case "R1": return <Page>{band}<Cap3 t={t} /></Page>;
    case "R2": return <Page bg={INK}>{band}<Cap3 t={t} color={CREAM} /></Page>;
    case "R3": return (
      <Page bg={INK}>
        <div style={{position: "absolute", inset: 0, filter: "blur(40px) brightness(.8)", transform: "scale(1.15)"}}><Vid t0={t0} y={0} h={H} s={2.9} /></div>
        {band}<Cap3 t={t} color={CREAM} />
      </Page>);
    case "R4": return <Page bg="#000">{band}<Cap3 t={t} color="#fff" y={BB + 30} size={38} /></Page>;
    case "R5": return (
      <Page bg={PAPER}>
        <div style={{position: "absolute", left: 60, top: BY - 20, width: 960, height: Math.round(960 * VH / VW) + 110, background: "#fff", boxShadow: SH, transform: "rotate(-1.2deg)"}}>
          <Vid t0={t0} x={22} y={22} w={916} h={Math.round(916 * VH / VW)} s={916 / W} />
          <div style={{position: "absolute", left: 0, right: 0, bottom: 14, textAlign: "center", fontFamily: SCR, fontSize: 54, color: INK}}>эксперимент с телефоном</div>
        </div>
        <Cap3 t={t} y={BB + 100} />
      </Page>);
    case "R6": return (
      <Page>
        <In f={f} s={0} style={{left: SAFE.l, top: TOPY - 30, width: SAFE.r - SAFE.l}}>
          <div style={{fontFamily: SCR, fontSize: 76, lineHeight: 1, color: ACC}}>заметка себе</div>
          <div style={{...small(36, 500), color: INK, marginTop: 10, lineHeight: 1.35, textWrap: "pretty" as any}}>{nb("если листаю и не получаю кайфа — значит, это просто привычка")}</div>
        </In>
        {band}<Cap3 t={t} />
      </Page>);
    case "R7": {
      const Y = 300;
      return (
        <Page>
          <Vid t0={t0} y={Y} />
          <div style={{position: "absolute", left: 0, top: Y + BH + 24, width: W, height: 420, background: PAPER, overflow: "hidden"}}>
            <Phone f={f} x={400} y={30} w={190} gone={ease(f, 40, 60)} />
            <div style={{position: "absolute", left: 640, top: 90, width: 360, ...small(34, 700), color: INK}}>{nb("убрала с главного экрана")}</div>
          </div>
          <Cap3 t={t} y={Y - 90} />
        </Page>);
    }

    /* ---------- Хуки и обложки ---------- */
    case "X1": return (
      <Page>
        <In f={f} s={0} style={{left: 130, width: 820, top: TOPY - 40}}>
          <div style={{background: ACC, color: CREAM, textAlign: "center", padding: "24px 36px 28px"}}>
            <div style={head(80)}>3 способа меньше сидеть в телефоне</div>
          </div>
        </In>
        {band}<Cap3 t={t} />
      </Page>);
    case "X7": return (
      <Page>
        <In f={f} s={0} style={{left: 0, width: W, textAlign: "center", top: TOPY - 50}}><div style={{fontFamily: SCR, fontSize: 190, lineHeight: 1, color: ACC}}>Digital detox</div></In>
        <In f={f} s={6} style={{...inSafe, top: TOPY + 160}}><div style={{...small(36, 500), color: INK}}>{nb("3 привычки, которые вернули мне время")}</div></In>
        {band}<Cap3 t={t} />
      </Page>);
    case "X8": return (
      <Page>
        <In f={f} s={0} style={{left: 100, top: TOPY - 70}}><div style={{...head(120), lineHeight: 0.86, color: ACC, textWrap: "nowrap" as any}}>как перестать<br />листать рилсы</div></In>
        <In f={f} s={0} style={{left: 950, top: TOPY - 100}}><div style={{fontSize: 60, lineHeight: 1, color: ACC}}>★</div></In>
        <In f={f} s={0} style={{left: 700, top: TOPY + 90}}><div style={{fontSize: 44, lineHeight: 1, color: ACC}}>★</div></In>
        <In f={f} s={10} style={{left: 104, top: TOPY + 150}}><div style={{fontFamily: MONO, fontWeight: 500, fontStyle: "normal", fontSize: 32, color: INK, letterSpacing: "-0.02em"}}>{"для тех, кто «ещё 5 минут»"}</div></In>
        {band}<Cap3 t={t} />
      </Page>);
    case "X3": {
      const txt = "2. ГЛАВНЫЙ ЭКРАН"; const n = Math.max(0, Math.min(txt.length, Math.floor((f - 2) / 2)));
      const cursor = Math.floor(f / 8) % 2 === 0 || n < txt.length;
      return (
        <Page>
          <div style={{position: "absolute", left: SAFE.l, top: TOPY + 20, fontFamily: MONO, fontWeight: 500, fontSize: 70, letterSpacing: "-0.03em", color: INK, whiteSpace: "nowrap"}}>
            {txt.slice(0, n)}<span style={{display: "inline-block", width: 5, height: 66, marginLeft: 4, background: ACC, opacity: cursor ? 1 : 0, verticalAlign: "-8px"}} />
          </div>
          {band}{f > 32 && <Cap3 t={t} />}
        </Page>);
    }
    case "X4": {
      const FZ = 24, FL = 30;
      const inFz = f >= FZ && f < FZ + FL;
      const tt = f < FZ ? t : f < FZ + FL ? t0 + FZ / 30 : t0 + (f - FL) / 30;
      const z = inFz ? 1 + 0.05 * ease(f, FZ, FZ + 6) : 1;
      return (
        <Page>
          <Sequence durationInFrames={FZ}><Vid t0={t0} /></Sequence>
          <Sequence from={FZ} durationInFrames={FL}><Freeze frame={0}><Vid t0={t0 + FZ / 30} s={z} cy={300} /></Freeze></Sequence>
          <Sequence from={FZ + FL}><Vid t0={t0 + FZ / 30} /></Sequence>
          {inFz && <Tag f={f} s={FZ + 1} x={CX} y={TOPY + 40} size={48}>самое странное?</Tag>}
          <Cap3 t={tt} />
        </Page>);
    }
    case "X5": {
      const rev = f >= 56;
      const opt = (txt: string, right: boolean, y: number, s: number) => (
        <In f={f} s={s} style={{left: SAFE.l + 40, top: y}}>
          <div style={{...small(40, 700), color: rev && !right ? "rgba(61,39,34,.35)" : rev && right ? ACC : INK}}>{txt}{rev && right ? "  ✓" : ""}</div>
        </In>);
      return (
        <Page>
          <In f={f} s={0} style={{left: SAFE.l + 40, top: TOPY - 30, width: 760}}><div style={{...head(56), color: INK}}>{nb("Как я оценила листание?")}</div></In>
          {opt("А · 8 из 10", false, TOPY + 60, 6)}
          {opt("Б · 4,5 из 10", true, TOPY + 120, 10)}
          {band}<Cap3 t={t} />
        </Page>);
    }
    case "X6": return (
      <Page>
        {band}
        <In f={f} s={4} style={{left: SAFE.l, top: BB + 34, display: "flex", gap: 18}}>
          <div style={{width: 5, background: ACC}} />
          <div><div style={{...head(54), color: INK}}>Влада</div><div style={{...small(30, 500), color: GREY, marginTop: 2}}>студентка и фаундер</div></div>
        </In>
      </Page>);

    /* ---------- Субтитры ---------- */
    case "C1": return <Page>{band}<Cap3 t={t} /></Page>;
    case "C2": return <Page>{band}<Cap1 t={t} /></Page>;
    case "C9": return <Page>{band}<Cap3 t={t} l={SAFE.l} r={W - 620} align="left" /></Page>;
    case "C10": return <Page bg={INK}>{band}<Cap3 t={t} y={BB - 90} color={CREAM} /></Page>;
    case "C3": {
      const p = phrase(t); if (!p) return <Page>{band}</Page>;
      let ki = 0; p.words.forEach((w, i) => { if (w.w.length > p.words[ki].w.length) ki = i; });
      const key = p.words[ki]; const rest = p.words.filter((_, i) => i !== ki);
      const ksize = Math.min(104, (SAFE.r - SAFE.l) / (key.w.length * 0.66));
      return (
        <Page>
          {band}
          <div style={{...inSafe, top: BB + 24, color: INK}}>
            <div style={{...small(30, 700)}}>{rest.map((w, i) => <span key={i} style={{opacity: t >= w.s ? 1 : 0.25, margin: "0 6px"}}>{w.w}</span>)}</div>
            <div style={{...head(ksize), color: ACC, opacity: t >= key.s ? 1 : 0.25}}>{key.w}</div>
          </div>
        </Page>);
    }
    case "C4": {
      const p = phrase(t);
      return (
        <Page>
          {band}
          {p && <div style={{...inSafe, top: CAPY, ...small(44, 700)}}>
            {p.words.map((w, j) => <span key={j} style={{color: j === p.cur ? ACC : "rgba(61,39,34,.4)", margin: "0 6px"}}>{w.w}</span>)}
          </div>}
        </Page>);
    }
    case "C6": {
      const p = phrase(t, 7);
      return (
        <Page>
          {p && <div style={{position: "absolute", left: SAFE.l, top: TOPY - 20, width: 760, ...small(46, 700), lineHeight: 1.2}}>
            {p.words.map((w, j) => <span key={j} style={{color: t >= w.s ? INK : "rgba(61,39,34,.28)"}}>{w.w} </span>)}
          </div>}
          {band}
        </Page>);
    }
    case "C7": {
      const CUP = {x: 770, y: BB + 10, w: 250}; const k = CUP.w / 671; const X = CUP.x + 314 * k, Y = CUP.y + 273 * k;
      const c = CAPS[curIdx(t)]; const since = c ? (t - c.s) * 30 : 99;
      const drop = interpolate(since, [0, 7], [-120, 0], {...clampI, easing: Easing.in(Easing.quad)});
      const size = c ? Math.min(34, 170 / (c.w.length * 0.6)) : 34;
      return (
        <Page>
          {band}
          <Img src={sd("cup.png")} style={{position: "absolute", left: CUP.x, top: CUP.y, width: CUP.w, filter: "drop-shadow(0 10px 18px rgba(61,39,34,.25))"}} />
          {c && <div style={{position: "absolute", left: X - 120, width: 240, top: Y - size * 0.6 + drop, textAlign: "center", ...small(size, 700), color: CREAM, opacity: interpolate(since, [0, 3], [0, 1], clampI)}}>{c.w}</div>}
          <Cap3 t={t} l={SAFE.l} r={W - 700} align="left" y={BB + 60} />
        </Page>);
    }
    case "C8": {
      const NB = {x: SAFE.l, y: TOPY - 60, w: 330}; const cx = NB.x + NB.w * 0.47, cy = NB.y + NB.w * (481 / 600) * 0.5;
      const c = CAPS[curIdx(t)]; const size = c ? Math.min(38, 230 / (c.w.length * 0.58)) : 38;
      return (
        <Page>
          <Img src={sd("notebook.png")} style={{position: "absolute", left: NB.x, top: NB.y, width: NB.w, filter: "drop-shadow(0 8px 14px rgba(61,39,34,.2))"}} />
          {c && <div style={{position: "absolute", left: cx - 150, width: 300, top: cy - size * 0.62, textAlign: "center", fontFamily: IN, fontWeight: 500, fontSize: size, letterSpacing: "-0.03em", color: INK, whiteSpace: "nowrap"}}>{c.w}</div>}
          <div style={{position: "absolute", left: 470, top: TOPY + 10, width: 420, fontFamily: SCR, fontSize: 72, lineHeight: 1, color: ACC}}>пишу, что чувствую</div>
          {band}
        </Page>);
    }

    /* ---------- Графика ---------- */
    case "G1": {
      const rows = [["Почта", "Новое письмо от универа", "#C8D9EC"], ["Telegram", "12 новых сообщений", "#A9C7D6"], ["Банк", "Списание 350 ₽, кофе", "#E8B4A0"]];
      const k = ease(f, 8, 16);
      return (
        <Page>
          <div style={{position: "absolute", left: 240, top: TOPY - 80, opacity: k}}>
            <div style={{...small(26, 600), color: GREY, marginBottom: 10, textAlign: "center", width: 600}}>пачка в 13:00</div>
            {rows.map(([a, b, c], i) => <div key={i} style={{marginTop: i ? 10 : 0, transform: `translateY(${(1 - k) * 20}px)`}}><Notif app={a} txt={b} col={c} /></div>)}
          </div>
          {band}<Cap3 t={t} />
        </Page>);
    }
    case "G2": return (
      <Page>
        <In f={f} s={4} style={{left: 150, top: TOPY - 50, width: 780}}>
          <div style={{background: "#fff", borderRadius: R, boxShadow: SH, padding: "22px 30px", display: "flex", gap: 26, alignItems: "center"}}>
            <div style={{...head(90), color: ACC}}>2019</div>
            <div>
              <div style={{...small(34, 700), color: INK}}>Дьюк × Джорджтаун</div>
              <div style={{...small(28, 500), color: GREY}}>{nb("исследование уведомлений, 2 недели")}</div>
            </div>
          </div>
        </In>
        {band}<Cap3 t={t} />
      </Page>);
    case "G3": {
      const col = (x: number, title: string, sub: string, s: number, n: number) => (
        <In f={f} s={s} style={{left: x, top: TOPY - 50, width: 380, textAlign: "center"}}>
          <div style={{display: "flex", justifyContent: "center", gap: 8, height: 60, alignItems: "flex-end"}}>
            {Array.from({length: n}, (_, i) => <div key={i} style={{width: n > 4 ? 18 : 44, height: n > 4 ? 18 + (i % 3) * 14 : 54, borderRadius: 6, background: n > 4 ? GREY : ACC}} />)}
          </div>
          <div style={{...small(34, 700), color: INK, marginTop: 14}}>{title}</div>
          <div style={{...small(26, 500), color: GREY}}>{sub}</div>
        </In>);
      return (
        <Page>
          {col(110, "группа 1", "уведомления как обычно", 4, 14)}
          {col(590, "группа 2", "пачкой 3 раза в день", 14, 3)}
          {band}<Cap3 t={t} />
        </Page>);
    }
    case "G8": {
      const rows = [["внимание", 10], ["продуктивность", 24], ["настроение", 38]] as const;
      return (
        <Page>
          <In f={f} s={0} style={{left: 250, top: TOPY - 60}}><div style={{...small(28, 600), color: GREY}}>группа 2 через 2 недели</div></In>
          <div style={{position: "absolute", left: 250, top: TOPY - 10}}>
            {rows.map(([txt, s], i) => <div key={i} style={{display: "flex", gap: 20, alignItems: "center", marginTop: i ? 14 : 0, opacity: ease(f, s, s + 5)}}>
              <Check on={1} /><span style={{...small(40, 700), color: INK}}>{txt}</span></div>)}
          </div>
          {band}<Cap3 t={t} />
        </Page>);
    }
    case "G4": return (
      <Page>
        <In f={f} s={0} style={{left: SAFE.l, top: TOPY - 50}}>
          <div style={{background: ACC, color: CREAM, padding: "18px 32px 22px"}}>
            <div style={{...small(26, 600), opacity: 0.85}}>03 / 03</div>
            <div style={head(96)}>самое странное</div>
          </div>
        </In>
        {band}<Cap3 t={t} />
      </Page>);
    case "G5": return (
      <Page>
        {band}
        <In f={f} s={0} style={{left: 0, top: 0}}><Phone f={f} x={830} y={BY - 250} w={200} gone={ease(f, 44, 62)} /></In>
        <In f={f} s={4} style={{left: SAFE.l, top: TOPY - 20, width: 700}}><div style={{...head(64), color: INK}}>{nb("убрала с главного экрана")}</div></In>
        <Cap3 t={t} />
      </Page>);
    case "G6": {
      const v = interpolate(f, [10, 50], [0, 4.5], {...clampI, easing: Easing.out(Easing.cubic)});
      const X0 = 150, X1 = 930, x = X0 + (X1 - X0) * v / 10;
      return (
        <Page>
          <In f={f} s={0} style={{...inSafe, top: TOPY - 60}}><div style={{...small(34, 700), color: INK}}>насколько мне реально нравится?</div></In>
          <div style={{position: "absolute", left: X0, width: X1 - X0, top: TOPY + 80, height: 8, borderRadius: 4, background: "#E6D49A"}} />
          <div style={{position: "absolute", left: X0, width: x - X0, top: TOPY + 80, height: 8, borderRadius: 4, background: ACC}} />
          {[0, 5, 10].map((n) => <div key={n} style={{position: "absolute", left: X0 + (X1 - X0) * n / 10 - 30, width: 60, top: TOPY + 104, textAlign: "center", ...small(26, 600), color: GREY}}>{n}</div>)}
          <div style={{position: "absolute", left: x - 18, top: TOPY + 66, width: 36, height: 36, borderRadius: "50%", background: ACC}} />
          <div style={{position: "absolute", left: x - 80, width: 160, top: TOPY + 4, textAlign: "center", ...head(52), color: ACC}}>{v.toFixed(1).replace(".", ",")}</div>
          {band}<Cap3 t={t} />
        </Page>);
    }
    case "G7": return (
      <Page>
        <In f={f} s={4} style={{left: SAFE.l, top: TOPY - 30, display: "flex", gap: 18}}>
          <div style={{width: 5, background: ACC}} />
          <div><div style={{...head(60), color: INK}}>Джадсон Брюэр</div><div style={{...small(30, 500), color: GREY, marginTop: 4}}>{nb("психиатр, изучает, как ломать привычки")}</div></div>
        </In>
        {band}<Cap3 t={t} />
      </Page>);
    case "G9": {
      const sec = Math.max(0, 600 - Math.floor(f / 30 * 60));
      return (
        <Page>
          <In f={f} s={0} style={{...inSafe, top: TOPY - 70}}>
            <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 150, lineHeight: 1, color: ACC, letterSpacing: "-0.04em"}}>{String(Math.floor(sec / 60)).padStart(2, "0")}:{String(sec % 60).padStart(2, "0")}</div>
            <div style={{...small(30, 600), color: INK, marginTop: 10}}>{nb("10 минут листания — и стоп")}</div>
          </In>
          {band}<Cap3 t={t} />
        </Page>);
    }

    /* ---------- Глубина ---------- */
    case "V1": {
      const CROP = 230, Y = 780;          // видео показывается с y=230, полоса ниже — голова выходит наверх
      const g = geo(0, Y - CROP * K, W, BH);
      return (
        <Page>
          <div style={{position: "absolute", left: 0, top: 0, width: W, height: Y + 2, overflow: "hidden"}}><Stripes /></div>
          <In f={f} s={0} style={{left: 290, top: TOPY - 20, width: 500}}>
            <div style={{background: ACC, padding: "12px 36px 18px", textAlign: "center", color: CREAM}}>
              <div style={{...small(24, 600), opacity: 0.85}}>01 / 03</div>
              <div style={{fontFamily: SCR, fontSize: 84, lineHeight: 1}}>Уведомления</div>
            </div>
          </In>
          <div style={{position: "absolute", left: 0, top: Y, width: W, height: BH - CROP * K, overflow: "hidden", boxShadow: "0 24px 60px rgba(40,30,20,.25)"}}>
            <OffthreadVideo src={sd("h/vid.mp4")} startFrom={Math.round(t0 * 30)} muted style={{...g, top: -CROP * K}} />
          </div>
          <Matte name="open" f={f} g={g} clip={{height: Y + 30}} />
          <div style={{...inSafe, top: Y + BH - CROP * K + 36}}><Cap3 t={t} y={0} l={0} r={0} /></div>
        </Page>);
    }
    case "V2": return (
      <Page>
        {band}
        <div style={{position: "absolute", left: 0, top: BY, width: W, height: BH, overflow: "hidden"}}>
          <In f={f} s={0} style={{left: 0, width: W, top: 30, textAlign: "center"}}><div style={{...head(300), color: ACC, letterSpacing: "-0.06em"}}>фокус</div></In>
        </div>
        <Matte name="focus" f={f} g={geo(0, BY, W, BH)} clip={{top: BY, height: BH}} />
        <Cap3 t={t} />
      </Page>);
    case "V4": return (
      <Page>
        {band}
        <div style={{position: "absolute", left: 0, top: BY, width: W, height: BH, overflow: "hidden"}}>
          <In f={f} s={0} style={{left: 0, width: W, top: -40, textAlign: "center"}}><div style={{...head(600), color: ACC, lineHeight: 1}}>3</div></In>
        </div>
        <Matte name="three" f={f} g={geo(0, BY, W, BH)} clip={{top: BY, height: BH}} />
        <Tag f={f} s={6} x={CX} y={TOPY + 20} size={40}>третье — самое странное</Tag>
        <Cap3 t={t} />
      </Page>);
    case "V5": {
      const o = 6;
      const outline = [[o, 0], [-o, 0], [0, o], [0, -o], [o * .7, o * .7], [-o * .7, o * .7], [o * .7, -o * .7], [-o * .7, -o * .7]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 #fff)`).join(" ") + " drop-shadow(0 18px 30px rgba(61,39,34,.2))";
      return (
        <Page bg={BLUE}>
          <In f={f} s={0} style={{left: 190, top: TOPY - 40, width: 700}}>
            <div style={{background: CREAM, borderRadius: R, boxShadow: SH, padding: "20px 34px", textAlign: "center"}}>
              <div style={{...small(28, 600), color: GREY}}>моя средняя оценка листания</div>
              <div style={{...head(110), color: ACC}}>4,5 / 10</div>
            </div>
          </In>
          <Matte name="score" f={f} g={geo(0, BY + 60, W, BH)} filter={outline} />
          <Cap3 t={t} y={BB + 80} />
        </Page>);
    }

    /* ---------- Движение ---------- */
    case "D1": { const z = interpolate(f, [30, 34, 70, 74], [1, 1.22, 1.22, 1], clampI); return <Page><Vid t0={t0} s={z} cy={330} cx={550} /><Cap3 t={t} /></Page>; }
    case "D2": {
      const cuts = [[0, 1, 331, 539], [26, 1.16, 300, 550], [52, 1.05, 320, 540], [78, 1.22, 290, 550]] as const;
      const c = [...cuts].reverse().find((x) => f >= x[0])!;
      return <Page><Vid t0={t0} s={c[1]} cy={c[2]} cx={c[3]} /><Cap3 t={t} /></Page>;
    }
    case "D3": {
      const T = 48, T2 = 30.0;
      const p = interpolate(f, [T - 5, T + 5], [0, 1], {...clampI, easing: Easing.inOut(Easing.cubic)});
      const blur = interpolate(f, [T - 5, T, T + 5], [0, 22, 0], clampI);
      const tt = f < T ? t : T2 + (f - T) / 30;
      return (
        <Page>
          <div style={{position: "absolute", inset: 0, transform: `translateX(${-p * 100}%)`, filter: `blur(${blur}px)`}}><Sequence durationInFrames={T + 6}><Vid t0={t0} /></Sequence></div>
          <div style={{position: "absolute", inset: 0, transform: `translateX(${(1 - p) * 100}%)`, filter: `blur(${blur}px)`}}><Sequence from={T - 6}><Vid t0={T2 - 6 / 30} /></Sequence></div>
          {f >= T + 2 && <Tag f={f} s={T + 2} x={SAFE.l} y={TOPY + 20} align="left" size={36}>02 / 03 · главный экран</Tag>}
          <Cap3 t={tt} />
        </Page>);
    }
    case "D4": return <Page><Vid t0={t0} s={1 + 0.06 * f / 105} cy={330 - 40 * f / 105} cx={550} /><Cap3 t={t} /></Page>;
    case "D5": {
      const k = ease(f, 0, 14);
      return <Page><div style={{position: "absolute", inset: 0, transform: `translateX(${(1 - k) * 100}%)`}}>{band}</div>{f > 10 && <Cap3 t={t} />}</Page>;
    }

    /* ---------- Финал ---------- */
    case "F1": return (
      <Page>
        {band}
        {f < 40 ? <Cap3 t={t} /> : <Tag f={f} s={40} x={CX} y={BB + 34} size={36}>Сколько ты листаешь в день? Пиши в комментах</Tag>}
      </Page>);
    case "F2": {
      const E = 60; const k = ease(f, E, E + 10);
      return (
        <Page bg={ACC}>
          <div style={{position: "absolute", inset: 0, background: CREAM, opacity: 1 - k}} />
          <div style={{opacity: 1 - k}}>{band}{f < E && <Cap3 t={t} />}</div>
          <div style={{position: "absolute", left: 0, width: W, top: 700, textAlign: "center", opacity: k}}>
            <svg width={150} height={150} viewBox="0 0 100 100"><rect x={8} y={8} width={84} height={84} rx={26} stroke={CREAM} strokeWidth={7} fill="none" /><circle cx={50} cy={50} r={19} stroke={CREAM} strokeWidth={7} fill="none" /><circle cx={73} cy={27} r={5} fill={CREAM} /></svg>
            <div style={{...head(60), color: CREAM, marginTop: 30}}>@твой_ник</div>
            <div style={{...small(34, 500), color: CREAM, opacity: 0.85, marginTop: 14}}>{nb("подпишись, тут про привычки и мозги")}</div>
          </div>
        </Page>);
    }

    /* ---------- Звук ---------- */
    case "S1": return <Page>{band}<Tag f={f} s={0} x={CX} y={TOPY + 20} size={40}>{ok ? "после обработки" : "сырой звук"}</Tag><Wave f={f} /></Page>;
    case "S2": {
      const rows = [["Почта", "Новое письмо", "#C8D9EC", 6], ["Telegram", "12 новых сообщений", "#A9C7D6", 22], ["Банк", "Списание 350 ₽", "#E8B4A0", 38]] as const;
      return (
        <Page>
          <div style={{position: "absolute", left: 240, top: TOPY - 50}}>
            {rows.map(([a, b, c, s], i) => <div key={i} style={{marginTop: i ? 10 : 0, opacity: ease(f, s, s + 4)}}><Notif app={a} txt={b} col={c} /></div>)}
          </div>
          {band}<Cap3 t={t} />
        </Page>);
    }
    case "S3": return <Page>{band}<Tag f={f} s={0} x={CX} y={TOPY + 20} size={36}>♪ фоновая музыка −25 дБ</Tag><Cap3 t={t} /></Page>;

    /* ---------- Типографика: ✕ в первой половине, ✓ во второй ---------- */
    case "T1": return (
      <Page>
        <div style={{...inSafe, top: TOPY - 60, color: INK}}>
          {!ok ? <><div style={{...small(26, 600), color: GREY}}>вечные шрифты</div><div style={{...head(64)}}>Manrope</div><div style={{fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, fontSize: 58, letterSpacing: "-0.03em"}}>Helvetica</div></> :
            <><div style={{...small(26, 600), color: GREY}}>акцентный шрифт</div><div style={{fontFamily: SCR, fontSize: 120, lineHeight: 1.05, color: ACC}}>акцент</div><div style={{...small(30)}}>одно слово, не весь текст</div></>}
        </div>
        {band}
      </Page>);
    case "T2": return <Page><div style={{...inSafe, top: TOPY - 30, color: INK}}><div style={ok ? head(88) : small(42, 700)}>заголовок</div><div style={small(ok ? 40 : 42)}>подзаголовок</div></div>{band}<Mark ok={ok} y={BB + 40} /></Page>;
    case "T3": return (
      <Page>
        <div style={{...inSafe, top: TOPY - 60, color: INK}}>
          <div style={{...head(70), lineHeight: ok ? 0.98 : 1.45}}>цепляющий<br />заголовок</div>
          <div style={{...small(28), lineHeight: ok ? 1.4 : 1.0, maxWidth: 560, margin: "8px auto 0"}}>{nb("хорошая типографика помогает досмотреть ролик до конца")}</div>
        </div>
        {band}<Mark ok={ok} y={BB + 40} />
      </Page>);
    case "T4": return <Page><div style={{...inSafe, top: TOPY, ...head(110), letterSpacing: ok ? "-0.045em" : "0.12em", color: INK}}>привычки</div>{band}<Mark ok={ok} y={BB + 40} /></Page>;
    case "T5": return (
      <Page>
        {band}
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={BY - SAFE.t - 20} rx={10} fill="none" stroke={ACC} strokeWidth={4} strokeDasharray="16 12" />
          <rect x={SAFE.l} y={BB + 16} width={SAFE.r - SAFE.l} height={SAFE.b - BB - 16} rx={10} fill="none" stroke={ACC} strokeWidth={4} strokeDasharray="16 12" />
          <rect x={0} y={SAFE.b + 40} width={W} height={H - SAFE.b - 40} fill="rgba(142,24,37,.55)" />
          <rect x={0} y={0} width={W} height={200} fill="rgba(142,24,37,.55)" />
        </svg>
        <div style={{...inSafe, top: 360, ...head(60), color: ACC}}>заголовок тут</div>
        <div style={{...inSafe, top: CAPY, ...small(CAP, 700), color: INK}}>субтитры тут</div>
        <div style={{position: "absolute", left: 0, right: 0, top: 1600, textAlign: "center", ...small(40, 700), color: CREAM}}>сюда не залезаем</div>
        <div style={{position: "absolute", left: 0, right: 0, top: 80, textAlign: "center", ...small(32, 700), color: CREAM}}>и сюда</div>
      </Page>);
    case "T6": return <Page><div style={{...inSafe, top: TOPY, ...small(44, 700), color: INK, whiteSpace: "pre"}}>{ok ? "уведомления приходят\nпачкой три раза в день" : "уведомления приходят пачкой\nтри раза в день"}</div>{band}<Mark ok={ok} y={BB + 40} /></Page>;
    case "T7": return <Page><div style={{...inSafe, top: TOPY, ...small(44, 700), color: INK, whiteSpace: "pre"}}>{ok ? "я убрала тикток\nс главного экрана" : "я убрала тикток с главного\nэкрана"}</div>{band}<Mark ok={ok} y={BB + 40} /></Page>;
  }
  return <Page>{band}</Page>;
};

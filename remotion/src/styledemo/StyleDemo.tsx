import React from "react";
import {AbsoluteFill, OffthreadVideo, Img, Sequence, Freeze, staticFile, useCurrentFrame, interpolate, Easing, random} from "remotion";
import {U, G, L, SP} from "../episode/kit";
import {P, PF, HAND, MONO, OSW, Label, Ransom, Tape, Paper, shadow, pop} from "../ep2/collage";
import caps from "../notebook/caps.json";
import {loadFont as loadInter} from "@remotion/google-fonts/Inter";
import {loadFont as loadMarck} from "@remotion/google-fonts/MarckScript";
import {loadFont as loadCond} from "@remotion/google-fonts/RobotoCondensed";

/* Правила типографики (референс Влады): базовый шрифт Inter (вечный) + один акцентный рукописный; заголовок в 1,5–2 раза
   крупнее субтитров; крупный текст — плотная интерлиньяж, мелкий — свободнее; межбуквенное всегда чуть ужато;
   весь текст — в безопасной зоне (x 72–893, y 260–1382); висячие предлоги переносятся; строки без «лесенки» (balance). */
const IN = loadInter("normal", {weights: ["400", "600", "700", "800"], subsets: ["cyrillic", "latin"]}).fontFamily;
const SCR = loadMarck("normal", {weights: ["400"], subsets: ["cyrillic", "latin"]}).fontFamily;
const COND = loadCond("normal", {weights: ["600"], subsets: ["cyrillic", "latin"]}).fontFamily;
const SAFE = {l: 72, r: 893, t: 260, b: 1382};
const CAP = 56;                      // основные субтитры
const HEAD = 112;                    // заголовок = 2 × субтитры
const nb = (s: string) => s.replace(/(^|\s)(в|во|с|со|к|ко|и|а|о|об|у|на|за|по|из|от|до|не|но|ни|что|как|я|ты|он|это)\s/gi, (m, a, w) => `${a}${w}\u00A0`);
const head = (size = HEAD): React.CSSProperties => ({fontFamily: IN, fontWeight: 800, fontSize: size, lineHeight: 1.0, letterSpacing: "-0.04em", textWrap: "balance" as any});
const small = (size = CAP): React.CSSProperties => ({fontFamily: IN, fontWeight: 600, fontSize: size, lineHeight: 1.3, letterSpacing: "-0.01em", textWrap: "balance" as any});
const inSafe: React.CSSProperties = {position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, textAlign: "center"};

/* Стиль-меню: короткие (3,5 с) примеры каждого монтажного приёма на реальном видео Влады «5 нишевых хобби».
   Исходники — public/sd (не в git): vid.mp4 (540×960, тонмап), img/*.jpg (картинки из рилса «Мона Лиза»),
   cup.png, notebook.png, matte/<name>/NNN.png (вырезанная фигура для «слово за головой»). */

export const DEMO_LEN = 105;
const W = 1080, H = 1920;
type Cap = {w: string; s: number; e: number};
const CAPS = caps as Cap[];
const sd = (n: string) => staticFile(`sd/${n}`);
const img = (n: string) => sd(`img/${n}.jpg`);
const pad3 = (n: number) => String(n).padStart(3, "0");
const clampI = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const strokeTxt = (w: number, c = P.ink): React.CSSProperties => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: "stroke fill"});

/** Видео в окне: точка (cx, cy) исходника 1080×1920 попадает в центр окна, масштаб s. */
const Vid: React.FC<{t0: number; x?: number; y?: number; w?: number; h?: number; cx?: number; cy?: number; s?: number; style?: React.CSSProperties; matte?: string; f?: number; children?: React.ReactNode}> =
  ({t0, x = 0, y = 0, w = W, h = H, cx = 540, cy = 960, s = 1, style, matte, f = 0, children}) => {
    const geo: React.CSSProperties = {position: "absolute", left: w / 2 - cx * s, top: h / 2 - cy * s, width: W * s, height: H * s};
    return (
      <div style={{position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", ...style}}>
        {matte ? <Img src={sd(`matte/${matte}/${pad3(Math.min(f, 107))}.png`)} style={geo} /> :
          <OffthreadVideo src={sd("vid.mp4")} startFrom={Math.round(t0 * 30)} muted style={geo} />}
        {children}
      </div>
    );
  };

const curIdx = (t: number) => CAPS.findIndex((c) => t >= c.s && t < c.e);
/** Фраза из 3 слов вокруг текущего слова. */
const phrase = (t: number, n = 3) => {
  const i = curIdx(t); if (i < 0) return null;
  const a = Math.floor(i / n) * n;
  return {words: CAPS.slice(a, a + n), cur: i - a};
};

/** Субтитры: Inter 600, 56 px, интерлиньяж 1,3, по центру безопасной зоны, без висячих предлогов. */
const CapWhite: React.FC<{t: number; y?: number; size?: number; color?: string; shadowOn?: boolean; l?: number; r?: number}> = ({t, y = 1180, size = CAP, color = "#fff", shadowOn = true, l = SAFE.l, r = W - SAFE.r}) => {
  const p = phrase(t); if (!p) return null;
  return <div style={{position: "absolute", left: l, right: r, top: y, textAlign: "center", ...small(size), color,
    textShadow: shadowOn ? "0 3px 10px rgba(0,0,0,.65)" : undefined}}>{nb(p.words.map((w) => w.w).join(" "))}</div>;
};

const Star: React.FC<{x: number; y: number; w: number; c?: string; rot?: number; f: number; s?: number}> = ({x, y, w, c = P.yellow, rot = 0, f, s = 0}) => {
  const k = SP(f, s, 9, 220);
  return <svg viewBox="0 0 100 100" style={{position: "absolute", left: x, top: y, width: w, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${k})`, filter: shadow}}>
    <path d="M50 2 61 37 98 37 68 58 79 94 50 72 21 94 32 58 2 37 39 37Z" fill={c} stroke={P.ink} strokeWidth={4} strokeLinejoin="round" /></svg>;
};
const St: React.FC<{k: string; x: number; y: number; w: number; rot?: number; f: number; s?: number}> = ({k, x, y, w, rot = 0, f, s = 0}) => {
  if (f < s) return null;
  const sc = SP(f, s, 9, 220);
  return <Img src={staticFile(`intro/st/${k}.svg`)} style={{position: "absolute", left: x, top: y, width: w, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`, filter: shadow}} />;
};

/** Фото в белой рамке со скотчем. */
const Pol: React.FC<{f: number; s: number; e?: number; n: string; x: number; y: number; w: number; h?: number; rot?: number; tape?: boolean}> = ({f, s, e = 999, n, x, y, w, h, rot = 0, tape = true}) => {
  const p = pop(f, s, e, n + s); if (!p) return null;
  const hh = h ?? w * 0.8;
  return (
    <div style={{position: "absolute", left: x, top: y + p.dy, opacity: p.o, transform: `translate(-50%,-50%) rotate(${rot + p.wob}deg) scale(${p.sc})`, filter: shadow}}>
      <div style={{background: "#fff", padding: `${w * 0.05}px ${w * 0.05}px ${w * 0.12}px`}}>
        <Img src={img(n)} style={{width: w, height: hh, objectFit: "cover", display: "block"}} />
      </div>
      {tape && <Tape x={w * 0.55} y={0} w={w * 0.42} rot={-7} />}
    </div>
  );
};

const Chip: React.FC<{f: number; s: number; x: number; y: number; children: React.ReactNode; bg?: string; color?: string; size?: number; rot?: number}> = ({f, s, x, y, children, bg = "#fff", color = P.ink, size = 46, rot = 0}) => {
  if (f < s) return null;
  const k = SP(f, s, 10, 200);
  return <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${k})`, background: bg, color, ...small(size), fontWeight: 700,
    padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999, boxShadow: "0 8px 20px rgba(0,0,0,.25)", whiteSpace: "nowrap"}}>{children}</div>;
};

const Halftone: React.FC<{txt: string; x: number; y: number; size: number; f: number; s?: number; color?: string}> = ({txt, x, y, size, f, s = 0, color = P.ink}) => {
  const k = SP(f, s, 9, 200);
  return <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${k}) rotate(-4deg)`, ...head(size),
    color: "transparent", backgroundImage: `radial-gradient(${color} 42%, transparent 46%)`, backgroundSize: "14px 14px", WebkitBackgroundClip: "text", backgroundClip: "text"}}>{txt}</div>;
};

const Timer: React.FC<{f: number; x: number; y: number; r: number; label: string; total?: number}> = ({f, x, y, r, label, total = DEMO_LEN}) => {
  const p = Math.min(1, f / total), C = 2 * Math.PI * (r - 12);
  return <svg width={r * 2} height={r * 2} style={{position: "absolute", left: x - r, top: y - r}}>
    <circle cx={r} cy={r} r={r} fill="rgba(20,16,40,.55)" />
    <circle cx={r} cy={r} r={r - 12} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray={C} strokeDashoffset={C * p} transform={`rotate(-90 ${r} ${r})`} strokeLinecap="round" />
    <text x={r} y={r + r * 0.22} textAnchor="middle" fontFamily={IN} fontWeight={800} fontSize={r * 0.62} letterSpacing="-0.04em" fill="#fff">{label}</text>
  </svg>;
};

const Dymo: React.FC<{f: number; s: number; x: number; y: number; text: string; size?: number; rot?: number}> = ({f, s, x, y, text, size = 46, rot = -3}) =>
  <Label f={f} s={s} e={999} text={text} x={x} y={y} size={size} rot={rot} v="dymo" />;

/** Заголовок по центру безопасной зоны. */
const Head: React.FC<{y: number; children: React.ReactNode; size?: number; color?: string; stroke?: number; strokeC?: string; sc?: number; shadowOn?: boolean}> =
  ({y, children, size = HEAD, color = "#fff", stroke, strokeC = P.ink, sc = 1, shadowOn}) => (
    <div style={{...inSafe, top: y, ...head(size), color, ...(stroke ? strokeTxt(stroke, strokeC) : {}), transform: `scale(${sc})`,
      textShadow: shadowOn ? "0 4px 14px rgba(0,0,0,.45)" : undefined}}>{children}</div>
  );

/** «Стеклянная» плашка из референса + отметка ✗/✓ под ней. */
const Glass: React.FC<{y?: number; h?: number; ok?: boolean | null; tag?: string; children: React.ReactNode}> = ({y = 300, h = 300, ok = null, tag, children}) => (
  <>
    <div style={{position: "absolute", left: SAFE.l + 30, width: SAFE.r - SAFE.l - 60, top: y, height: h, borderRadius: 40, background: "rgba(40,32,24,.38)", backdropFilter: "blur(22px)",
      border: "2px solid rgba(255,255,255,.22)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: "20px 36px", color: "#fff", textAlign: "center"}}>
      {children}
    </div>
    {tag && <div style={{position: "absolute", left: SAFE.l + (SAFE.r - SAFE.l) / 2, top: y, transform: "translate(-50%,-50%)", background: "#fff", color: P.ink, borderRadius: 99, padding: "6px 18px", ...small(26), fontWeight: 700}}>{tag}</div>}
    {ok !== null && <div style={{position: "absolute", left: SAFE.l + (SAFE.r - SAFE.l) / 2 - 30, top: y + h + 26, width: 60, height: 60, borderRadius: "50%", background: ok ? "#22C55E" : "#EF4444",
      display: "grid", placeItems: "center", color: "#fff", fontFamily: IN, fontWeight: 800, fontSize: 36}}>{ok ? "✓" : "✕"}</div>}
  </>
);

const Wave: React.FC<{f: number}> = ({f}) => (
  <div style={{position: "absolute", left: 150, right: W - SAFE.r + 80, top: 1010, height: 110, display: "flex", gap: 10, alignItems: "center"}}>
    {Array.from({length: 20}, (_, i) => <div key={i} style={{flex: 1, borderRadius: 6, background: "#fff", opacity: 0.9, height: `${25 + 75 * Math.abs(Math.sin(f / 4 + i * 0.7) * random("w" + i))}%`}} />)}
  </div>
);

export const StyleDemo: React.FC<{kind: string; t0: number}> = ({kind, t0}) => {
  const f = useCurrentFrame();
  const t = t0 + f / 30;
  const full = <Vid t0={t0} />;
  const HALF = 960;
  const CX = (SAFE.l + SAFE.r) / 2;   // центр безопасной зоны
  const ok = f >= 52;                 // для правил: первая половина ✗, вторая ✓

  switch (kind) {
    /* ---------- Раскладка ---------- */
    case "R1": return <AbsoluteFill>{full}<CapWhite t={t} /></AbsoluteFill>;

    case "R2": return (
      <AbsoluteFill>
        <Paper kind="grid" />
        <Ransom f={f} s={0} e={999} text="ПАРФЮМ" x={CX} y={430} size={104} />
        <Label f={f} s={14} e={999} text="учишься различать ноты" x={CX} y={640} size={54} v="marker" rot={-2} />
        <Vid t0={t0} y={HALF} h={HALF} cy={830} s={1} />
        <CapWhite t={t} y={HALF + 40} />
      </AbsoluteFill>);

    case "R3": return (
      <AbsoluteFill>
        <Paper kind="grid" />
        <Dymo f={f} s={0} x={280} y={300} text="1 · культура" size={50} />
        <Label f={f} s={14} e={999} text="обычаи и история" x={300} y={440} size={52} v="tape" rot={-3} />
        <Pol f={f} s={6} n="louvre_a" x={720} y={380} w={300} h={210} rot={4} />
        <Vid t0={t0} y={560} h={660} cy={760} s={0.9} />
        <CapWhite t={t} y={1240} color={P.ink} shadowOn={false} />
        <Pol f={f} s={20} n="monalisa" x={300} y={1620} w={240} h={290} rot={-5} />
        <Pol f={f} s={28} n="chest" x={720} y={1640} w={300} h={210} rot={4} tape={false} />
      </AbsoluteFill>);

    case "R4": return (
      <AbsoluteFill>
        <Paper kind="kraft" />
        <Pol f={f} s={0} n="louvre_b" x={420} y={720} w={540} h={370} rot={-4} />
        <Pol f={f} s={12} n="people_monalisa" x={600} y={1080} w={400} h={280} rot={5} />
        <Label f={f} s={24} e={999} text="история культуры" x={CX} y={1310} size={56} v="torn" rot={-3} />
        <Vid t0={t0} x={560} y={270} w={330} h={330} cy={720} s={0.5} style={{borderRadius: "50%", border: "10px solid #fff", boxShadow: "0 10px 30px rgba(0,0,0,.3)"}} />
      </AbsoluteFill>);

    case "R5": return (
      <AbsoluteFill>
        <Vid t0={t0} w={540} cy={900} s={1.1} />
        <div style={{position: "absolute", left: 540, top: 0, width: 540, height: H}}><Paper kind="grid" /></div>
        <Label f={f} s={8} e={999} text="кивок" x={716} y={620} size={64} v="sticky" rot={-4} />
        <div style={{position: "absolute", left: 690, top: 760, ...head(HEAD), color: P.red}}>=</div>
        <Label f={f} s={36} e={999} text="«нет»" x={716} y={1010} size={68} v="circle" rot={3} />
        <Chip f={f} s={0} x={290} y={330} size={40}>Болгария</Chip>
        <CapWhite t={t} y={1180} l={SAFE.l} r={560} size={50} />
      </AbsoluteFill>);

    case "R6": return (
      <AbsoluteFill style={{background: "#fff"}}>
        <div style={{position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, top: 280, color: "#222"}}>
          <div style={{...small(30), color: "#8a8a8a"}}>заметки · хобби</div>
          <div style={{...head(72), color: "#1a1a1a", marginTop: 14}}>{nb("Как научиться разбираться в вине")}</div>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{height: 22, background: "#e9e7ee", borderRadius: 8, marginTop: 26, width: `${[92, 80, 88, 64][i]}%`}} />)}
        </div>
        <Vid t0={t0} y={600} h={1320} cy={1040} s={1.0} matte="wine" f={f} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    /* ---------- Хуки ---------- */
    case "H1": return (
      <AbsoluteFill>
        {full}
        <div style={{...inSafe, top: 300, fontFamily: SCR, fontSize: 64, lineHeight: 1, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.5)", opacity: L(f, 0, 8, 0, 1)}}>третье хобби</div>
        <Head y={380} color={P.yellow} stroke={8} sc={SP(f, 4, 10, 180)}>шахматы</Head>
        <Vid t0={t0} matte="chess" f={f} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "H2": return (
      <AbsoluteFill>
        {full}
        <Head y={290} color="#7FF0DD" stroke={10} sc={SP(f, 0, 10, 200)}>5 нишевых хобби</Head>
        <div style={{...inSafe, top: 530, ...small(44), color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,.6)", opacity: L(f, 10, 18, 0, 1)}}>[ после которых станешь умнее ]</div>
        <Star f={f} s={14} x={140} y={300} w={100} rot={-12} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "H3": return (
      <AbsoluteFill>
        <Paper kind="grid" />
        <Pol f={f} s={0} n="hook_a" x={240} y={300} w={300} h={220} rot={-6} />
        <Pol f={f} s={4} n="hook_c" x={590} y={330} w={230} h={190} rot={4} tape={false} />
        <Pol f={f} s={8} n="hook_b" x={880} y={260} w={220} h={180} rot={-3} />
        <Vid t0={t0} y={520} h={720} cy={760} s={0.95} />
        <Head y={1262} size={88} color={P.ink}>5 нишевых хобби</Head>
        <Pol f={f} s={12} n="hook_d" x={280} y={1580} w={300} h={220} rot={5} tape={false} />
        <Pol f={f} s={16} n="monalisa" x={720} y={1600} w={240} h={290} rot={-4} />
        <Star f={f} s={22} x={940} y={1450} w={96} c={P.pink} rot={10} />
      </AbsoluteFill>);

    case "H4": {
      const ps = [["hook_a", 40, 1010, 250, -4], ["hook_b", 795, 1000, 250, 4], ["hook_f", 60, 1400, 210, 3], ["hook_c", 760, 1330, 300, -3], ["hook_d", 200, 1600, 290, -2], ["louvre_a", 640, 1580, 330, 2], ["hook_e", 360, 1790, 340, -1]] as const;
      return (
        <AbsoluteFill>
          {full}
          {ps.map(([n, x, y, w, r], i) => {
            const k = SP(f, i * 4, 11, 200);
            return <Img key={n} src={img(n)} style={{position: "absolute", left: x, top: y, width: w, transform: `rotate(${r}deg) scale(${k})`, transformOrigin: "center", boxShadow: "0 10px 24px rgba(0,0,0,.35)"}} />;
          })}
          <Head y={1170} size={96} color="#6FF0F5" stroke={8} strokeC="#1A2466">5 нишевых<br />хобби</Head>
        </AbsoluteFill>);
    }
    case "H5": return (
      <AbsoluteFill>
        {full}
        <Timer f={f} x={770} y={400} r={110} label="5" />
        <Label f={f} s={6} e={999} text="последнее хобби" x={300} y={330} size={52} v="tape" rot={-4} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "H6": {
      const FZ = 21, FL = 30;
      const inFz = f >= FZ && f < FZ + FL;
      const flash = interpolate(f, [FZ, FZ + 2, FZ + 9], [0, 0.9, 0], clampI);
      const tt = f < FZ ? t : f < FZ + FL ? t0 + FZ / 30 : t0 + (f - FL) / 30;
      return (
        <AbsoluteFill>
          <Sequence durationInFrames={FZ}><Vid t0={t0} /></Sequence>
          <Sequence from={FZ} durationInFrames={FL}><Freeze frame={0}><div style={{position: "absolute", inset: 0, transform: "scale(1.12)"}}><Vid t0={t0 + FZ / 30} /></div></Freeze></Sequence>
          <Sequence from={FZ + FL}><Vid t0={t0 + FZ / 30} /></Sequence>
          {inFz && <div style={{position: "absolute", inset: 0, background: "rgba(0,0,0,.18)"}} />}
          <div style={{position: "absolute", inset: 0, background: "#fff", opacity: flash}} />
          {inFz && <Dymo f={f} s={FZ + 2} x={CX} y={400} text="стоп. он врёт?" size={60} rot={-4} />}
          <CapWhite t={tt} />
        </AbsoluteFill>);
    }
    case "H7": {
      const reveal = f >= 50;
      return (
        <AbsoluteFill>
          {full}
          <Head y={290} size={80} stroke={7}>{nb("кивок в Болгарии — это?")}</Head>
          <Chip f={f} s={6} x={CX} y={540} size={48} bg={reveal ? "#ddd" : "#fff"}>А · «да»</Chip>
          <Chip f={f} s={12} x={CX} y={660} size={48} bg={reveal ? P.yellow : "#fff"}>Б · «нет» {reveal ? "✓" : ""}</Chip>
          <CapWhite t={t} />
        </AbsoluteFill>);
    }

    /* ---------- Субтитры ---------- */
    case "C1": return <AbsoluteFill>{full}<CapWhite t={t} /></AbsoluteFill>;

    case "C2": return (
      <AbsoluteFill>
        <Paper kind="grid" />
        <Dymo f={f} s={0} x={CX} y={420} text="кругозор" size={60} />
        <Vid t0={t0} y={560} h={640} cy={760} s={0.9} />
        <CapWhite t={t} y={1225} color={P.ink} shadowOn={false} />
      </AbsoluteFill>);

    case "C3": {
      const CUP = {x: 560, y: 300, w: 340}; const k = CUP.w / 671; const X = CUP.x + 314 * k, Y = CUP.y + 273 * k;
      const c = CAPS[curIdx(t)];
      const since = c ? (t - c.s) * 30 : 99;
      const drop = interpolate(since, [0, 7], [-150, 0], {...clampI, easing: Easing.in(Easing.quad)});
      const hit = interpolate(since, [6, 9, 16], [0, 1, 0], clampI);
      const size = c ? Math.min(44, 220 / (c.w.length * 0.58)) : 44;
      return (
        <AbsoluteFill>
          {full}
          <Img src={sd("cup.png")} style={{position: "absolute", left: CUP.x, top: CUP.y, width: CUP.w, filter: "drop-shadow(0 10px 18px rgba(0,0,0,.35))", transform: `scale(${1 + 0.03 * hit})`, transformOrigin: `${314 * k}px ${273 * k}px`}} />
          {c && <div style={{position: "absolute", left: X - 150, width: 300, top: Y - size * 0.6 + drop, textAlign: "center", ...small(size), fontWeight: 700, color: "#fff",
            textShadow: "0 2px 6px rgba(0,0,0,.7)", opacity: interpolate(since, [0, 3], [0, 1], clampI), transform: `scale(${1 + 0.25 * (1 - Math.min(1, since / 7))})`}}>{c.w}</div>}
        </AbsoluteFill>);
    }
    case "C4": {
      const NB = {x: 560, y: 320, w: 320}; const cx = NB.x + NB.w * 0.47, cy = NB.y + NB.w * (481 / 600) * 0.5;
      const c = CAPS[curIdx(t)]; const size = c ? Math.min(38, 230 / (c.w.length * 0.56)) : 38;
      return (
        <AbsoluteFill>
          {full}
          <Img src={sd("notebook.png")} style={{position: "absolute", left: NB.x, top: NB.y, width: NB.w, filter: "drop-shadow(0 8px 14px rgba(0,0,0,.3))"}} />
          {c && <div style={{position: "absolute", left: cx - 150, width: 300, top: cy - size * 0.62, textAlign: "center", fontFamily: IN, fontWeight: 400, fontSize: size, letterSpacing: "-0.02em", color: "#161616", whiteSpace: "nowrap"}}>{c.w}</div>}
        </AbsoluteFill>);
    }
    case "C5": {
      const p = phrase(t, 4);
      return (
        <AbsoluteFill>
          {full}
          {p && <div style={{...inSafe, top: 1160, ...small(60), fontWeight: 800, textShadow: "0 3px 10px rgba(0,0,0,.6)"}}>
            {p.words.map((w, j) => <span key={j} style={{color: j === p.cur ? "#FFE14D" : "#fff", display: "inline-block", margin: "0 8px", transform: `scale(${j === p.cur ? 1.1 : 1})`}}>{w.w.replace(" ", "\u00A0")}</span>)}
          </div>}
        </AbsoluteFill>);
    }
    case "C6": {
      const c = CAPS[curIdx(t)]; const key = c && /интеллект/.test(c.w);
      return (
        <AbsoluteFill>
          {full}
          {c && !key && <div style={{...inSafe, top: 1200, ...small(CAP), color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.6)"}}>{c.w}</div>}
          {key && <Head y={1170} size={HEAD} color={P.yellow} stroke={8} sc={SP(f, Math.round((c.s - t0) * 30), 9, 220)}>интеллекта</Head>}
        </AbsoluteFill>);
    }
    case "C7": {
      const k = SP(f, 4, 10, 200);
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", left: 440, top: 280, width: 440, transform: `scale(${k})`, transformOrigin: "10% 100%"}}>
            <div style={{background: "#fff", borderRadius: 120, padding: "44px 36px", textAlign: "center", fontFamily: SCR, fontSize: 56, lineHeight: 1.05, color: P.ink, boxShadow: "0 10px 30px rgba(0,0,0,.3)", textWrap: "balance" as any}}>играет в шахматы? значит, умный</div>
            <div style={{position: "absolute", left: 40, bottom: -50, width: 50, height: 50, borderRadius: "50%", background: "#fff"}} />
            <div style={{position: "absolute", left: 10, bottom: -95, width: 28, height: 28, borderRadius: "50%", background: "#fff"}} />
          </div>
          <CapWhite t={t} />
        </AbsoluteFill>);
    }

    /* ---------- Коллаж ---------- */
    case "K1": return (
      <AbsoluteFill>
        {full}
        <Pol f={f} s={0} n="louvre_a" x={290} y={400} w={340} h={240} rot={-6} />
        <Pol f={f} s={12} n="monalisa" x={800} y={450} w={240} h={290} rot={5} />
        <Pol f={f} s={24} n="people_monalisa" x={300} y={1560} w={320} h={230} rot={4} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "K2": return (
      <AbsoluteFill>
        {full}
        <Head y={300} stroke={9}>станешь умнее</Head>
        <St k="bulb" x={150} y={300} w={130} rot={-14} f={f} s={8} />
        <St k="crown" x={810} y={290} w={120} rot={12} f={f} s={14} />
        <St k="dotstar" x={820} y={470} w={80} f={f} s={20} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "K3": return (
      <AbsoluteFill>
        {full}
        <Ransom f={f} s={0} e={999} text="ШАХМАТЫ" x={CX} y={400} size={104} stagger={3} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "K4": return (
      <AbsoluteFill>
        {full}
        <Label f={f} s={0} e={999} text="язык тела" x={290} y={330} size={62} v="tape" rot={-4} />
        <Label f={f} s={22} e={999} text="поза" x={730} y={470} size={58} v="marker" rot={3} />
        <Label f={f} s={44} e={999} text="мимика" x={290} y={580} size={46} v="dymo" rot={-2} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "K5": {
      const items = ["культура разных стран", "парфюмерия", "шахматы", "вино", "язык тела"];
      return (
        <AbsoluteFill>
          <Paper kind="grid" />
          <Dymo f={f} s={0} x={300} y={300} text="5 нишевых хобби" size={46} />
          {items.map((it, i) => {
            const open = i === 0 && f >= 6;
            return <div key={i} style={{position: "absolute", left: 90, top: 370 + i * 86, ...small(46), fontWeight: 700, color: P.ink, background: "#fff", padding: "6px 24px", filter: open ? "none" : "blur(9px)", boxShadow: "0 4px 0 rgba(30,26,46,.12)"}}>{i + 1}. {it}</div>;
          })}
          {f >= 20 && <div style={{position: "absolute", left: 720, top: 360, transform: `rotate(-12deg) scale(${SP(f, 20, 8, 260)})`, border: `8px solid ${P.red}`, color: P.red, fontFamily: MONO, fontSize: 48, padding: "4px 16px"}}>№1</div>}
          <Vid t0={t0} y={850} h={1070} cy={900} s={1} />
          <CapWhite t={t} y={1240} />
        </AbsoluteFill>);
    }
    case "K6": {
      const items = [["позу", 6], ["мимику", 36], ["сверять со словами", 60]] as const;
      return (
        <AbsoluteFill>
          <Paper kind="grid" />
          <div style={{position: "absolute", left: SAFE.l + 30, width: SAFE.r - SAFE.l - 60, top: 280, height: 500, background: "#fffdf3", boxShadow: "0 10px 26px rgba(0,0,0,.18)", transform: "rotate(-1.5deg)",
            backgroundImage: "repeating-linear-gradient(transparent 0 78px, #d6dff0 78px 81px)"}}>
            <div style={{position: "absolute", left: 46, top: 26, fontFamily: SCR, fontSize: 64, lineHeight: 1, color: P.red}}>что замечать</div>
            {items.map(([txt, s], i) => (
              <div key={i} style={{position: "absolute", left: 46, top: 140 + i * 105, fontFamily: HAND, fontSize: 58, color: P.ink, display: "flex", gap: 20, alignItems: "center"}}>
                <span style={{display: "inline-block", width: 52, height: 52, border: `5px solid ${P.ink}`, borderRadius: 8, position: "relative"}}>
                  {f >= s && <span style={{position: "absolute", left: 4, top: -24, fontSize: 76, color: P.red, transform: `scale(${SP(f, s, 8, 260)})`}}>✓</span>}
                </span>{txt}
              </div>))}
          </div>
          <Vid t0={t0} y={850} h={1070} cy={900} s={1} />
          <CapWhite t={t} y={1240} />
        </AbsoluteFill>);
    }
    case "K7": {
      const bar = (y: number, label: string, pct: number, c: string, s: number) => (
        <>
          <div style={{position: "absolute", left: SAFE.l + 20, top: y, fontFamily: HAND, fontSize: 58, color: P.ink}}>{label}</div>
          <div style={{position: "absolute", left: SAFE.l + 20, width: SAFE.r - SAFE.l - 40, top: y + 84, height: 64, border: `6px solid ${P.ink}`, borderRadius: 20, background: "#fff", overflow: "hidden"}}>
            <div style={{position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct * L(f, s, s + 22, 0, 1, Easing.out(Easing.cubic))}%`, background: c}} />
          </div>
        </>);
      return (
        <AbsoluteFill>
          <Paper kind="kraft" />
          {bar(290, "кажется умнее", 90, P.red, 4)}
          {bar(520, "респектабельнее", 96, P.pink, 30)}
          <Vid t0={t0} y={850} h={1070} cy={900} s={1} />
          <CapWhite t={t} y={1240} />
        </AbsoluteFill>);
    }
    case "K8": return (
      <AbsoluteFill>
        <Paper kind="grid" />
        <Halftone txt="4" x={290} y={520} size={400} f={f} />
        <Label f={f} s={10} e={999} text={"разбираться\nв винах"} x={650} y={600} size={54} v="tape" rot={4} />
        <Vid t0={t0} y={850} h={1070} cy={900} s={1} />
        <CapWhite t={t} y={1240} />
      </AbsoluteFill>);

    case "K9": return (
      <AbsoluteFill>
        {full}
        <Chip f={f} s={2} x={CX} y={320} size={44}>различать ноты</Chip>
        <Chip f={f} s={26} x={CX} y={430} size={44} bg={P.yellow}>почему пахнут по-разному</Chip>
        <Chip f={f} s={56} x={CX} y={540} size={44} bg={P.pink} color="#fff">через час</Chip>
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "K10": {
      const k = L(f, 4, 16, 0, 1, Easing.out(Easing.cubic));
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", left: SAFE.l - (1 - k) * 120, top: 1180, opacity: k, display: "flex", gap: 20}}>
            <div style={{width: 12, background: P.yellow, borderRadius: 8}} />
            <div>
              <div style={{...head(HEAD * 0.6), color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,.6)"}}>Влада</div>
              <div style={{...small(38), fontWeight: 500, color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,.6)"}}>студентка и фаундер</div>
            </div>
          </div>
        </AbsoluteFill>);
    }
    case "K11": {
      const k = SP(f, 40, 10, 200);
      return (
        <AbsoluteFill>
          {full}
          <CapWhite t={t} y={1050} />
          <div style={{position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, top: 1210, transform: `scale(${k})`, display: "flex", alignItems: "center", gap: 22, background: "#fff", borderRadius: 999, padding: "18px 36px 18px 18px", boxShadow: "0 10px 30px rgba(0,0,0,.3)"}}>
            <div style={{flex: "none", width: 84, height: 84, borderRadius: "50%", background: "#FF7A2F", display: "grid", placeItems: "center", color: "#fff", ...head(44)}}>2</div>
            <div style={{...small(40), fontWeight: 700, lineHeight: 1.2, color: P.ink}}>{nb("Хочешь вторую часть? Пиши в комментах")}</div>
          </div>
        </AbsoluteFill>);
    }
    case "K12": {
      const d = L(f, 6, 24, 0, 1); const d2 = L(f, 30, 48, 0, 1);
      return (
        <AbsoluteFill>
          {full}
          <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
            <path d="M790 340 C 760 420 720 520 660 610" stroke={P.red} strokeWidth={14} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} />
            {d > 0.95 && <path d="M660 610 l14 -64 M660 610 l60 -26" stroke={P.red} strokeWidth={14} strokeLinecap="round" />}
            <ellipse cx={560} cy={760} rx={190} ry={250} stroke={P.yellow} strokeWidth={12} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d2} transform="rotate(-6 560 760)" />
          </svg>
          <Label f={f} s={0} e={999} text="мимика" x={760} y={290} size={54} v="torn" rot={5} />
          <CapWhite t={t} />
        </AbsoluteFill>);
    }
    case "K13": {
      const k = SP(f, 4, 10, 200);
      const msg = (y: number, txt: string, me: boolean, s: number) => f >= s && (
        <div style={{position: "absolute", top: y, [me ? "right" : "left"]: 36, maxWidth: 400, background: me ? P.blue : "#ecebf0", color: me ? "#fff" : P.ink, borderRadius: 32, padding: "18px 26px",
          ...small(38), fontWeight: 500, lineHeight: 1.25, transform: `scale(${SP(f, s, 10, 220)})`, transformOrigin: me ? "100% 50%" : "0 50%"}}>{nb(txt)}</div>);
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", left: SAFE.l + 50, width: SAFE.r - SAFE.l - 100, top: 270, height: 780, background: "#fff", borderRadius: 66, border: `16px solid ${P.ink}`, transform: `rotate(-4deg) scale(${k})`, boxShadow: "0 20px 40px rgba(0,0,0,.35)", overflow: "hidden"}}>
            <div style={{height: 96, borderBottom: "2px solid #eee", ...small(36), fontWeight: 700, color: P.ink, display: "grid", placeItems: "center"}}>Аня</div>
            {msg(130, "что взять к пасте?", false, 12)}
            {msg(270, "красное сухое, к томатам идеально", true, 40)}
            {msg(480, "ты что, сомелье?", false, 70)}
          </div>
          <CapWhite t={t} />
        </AbsoluteFill>);
    }

    /* ---------- Движение ---------- */
    case "D1": {
      const z = interpolate(f, [30, 34, 70, 74], [1, 1.32, 1.32, 1], clampI);
      return <AbsoluteFill><Vid t0={t0} s={z} cy={960 - (z - 1) / 0.32 * 160} /><CapWhite t={t} /></AbsoluteFill>;
    }
    case "D2": return (
      <AbsoluteFill>
        <Paper kind="grid" />
        <Pol f={f} s={0} e={95} n="louvre_b" x={330} y={360} w={400} h={280} rot={-6} />
        <Pol f={f} s={18} e={95} n="monalisa" x={760} y={450} w={260} h={310} rot={5} />
        <Pol f={f} s={36} e={95} n="chest" x={420} y={720} w={320} h={220} rot={3} />
        <Vid t0={t0} y={HALF} h={HALF} cy={830} s={1} />
        <CapWhite t={t} y={HALF + 40} />
      </AbsoluteFill>);

    case "D3": {
      const kinds = ["grid", "kraft", "lilac"]; const k = kinds[Math.min(2, Math.floor(f / 35))];
      return (
        <AbsoluteFill>
          {k === "lilac" ? <div style={{position: "absolute", inset: 0, background: "#EDE6FF"}} /> : <Paper kind={k} />}
          {k === "grid" && <Label f={f} s={0} e={34} text="мало кто умеет" x={CX} y={480} size={62} v="marker" />}
          {k === "kraft" && <Ransom f={f} s={35} e={69} text="ШАХМАТЫ" x={CX} y={480} size={100} stagger={1} />}
          {k === "lilac" && <Label f={f} s={70} e={999} text={"показатель\nинтеллекта"} x={CX} y={480} size={60} v="tape" />}
          <Vid t0={t0} y={HALF} h={HALF} cy={830} s={1} />
          <CapWhite t={t} y={HALF + 40} />
        </AbsoluteFill>);
    }
    case "D4": {
      const cuts = [[0, 1, 960, 540], [26, 1.22, 800, 560], [52, 1.06, 920, 520], [78, 1.3, 760, 540]] as const;
      const c = [...cuts].reverse().find((x) => f >= x[0])!;
      return <AbsoluteFill><Vid t0={t0} s={c[1]} cy={c[2]} cx={c[3]} /><CapWhite t={t} /></AbsoluteFill>;
    }
    case "D5": {
      const HIT = 15; const a = interpolate(f, [HIT, HIT + 12], [1, 0], clampI) * (f >= HIT ? 1 : 0);
      const dx = Math.sin(f * 2.3) * 26 * a, dy = Math.cos(f * 3.1) * 18 * a;
      const flash = interpolate(f, [HIT, HIT + 1, HIT + 6], [0, 0.85, 0], clampI);
      return (
        <AbsoluteFill>
          <div style={{position: "absolute", inset: 0, transform: `translate(${dx}px,${dy}px) scale(${1 + 0.08 * a})`}}>{full}</div>
          <div style={{position: "absolute", inset: 0, background: P.yellow, opacity: flash}} />
          {f >= HIT && <Head y={330} stroke={9} sc={SP(f, HIT, 8, 260)}>врёт</Head>}
          <CapWhite t={t} />
        </AbsoluteFill>);
    }
    case "D6": case "S5": {
      const T = 48; const T2 = 86.0;
      const p = interpolate(f, [T - 5, T + 5], [0, 1], {...clampI, easing: Easing.inOut(Easing.cubic)});
      const blur = interpolate(f, [T - 5, T, T + 5], [0, 26, 0], clampI);
      const tt = f < T ? t : T2 + (f - T) / 30;
      return (
        <AbsoluteFill style={{background: "#000"}}>
          <div style={{position: "absolute", inset: 0, transform: `translateX(${-p * 110}%)`, filter: `blur(${blur}px)`}}><Sequence durationInFrames={T + 6}><Vid t0={t0} /></Sequence></div>
          <div style={{position: "absolute", inset: 0, transform: `translateX(${(1 - p) * 110}%)`, filter: `blur(${blur}px)`}}><Sequence from={T - 6}><Vid t0={T2 - 6 / 30} /></Sequence></div>
          {f >= T && <Dymo f={f} s={T + 4} x={CX} y={340} text="5 · язык тела" size={58} />}
          <CapWhite t={tt} />
        </AbsoluteFill>);
    }

    /* ---------- Звук ---------- */
    case "S1": return (
      <AbsoluteFill>
        {full}
        <Chip f={f} s={0} x={CX} y={330} size={48} bg={ok ? P.yellow : "#fff"}>{ok ? "после обработки" : "сырой звук"}</Chip>
        <Wave f={f} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "S2": return (
      <AbsoluteFill>
        {full}
        <Pol f={f} s={6} n="louvre_a" x={290} y={400} w={340} h={240} rot={-6} />
        <Pol f={f} s={36} n="monalisa" x={800} y={450} w={240} h={290} rot={5} />
        <Pol f={f} s={66} n="newspapers" x={320} y={1560} w={320} h={230} rot={4} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "S3": return (
      <AbsoluteFill>
        {full}
        <Timer f={f} x={770} y={400} r={110} label={String(Math.max(1, 3 - Math.floor(f / 35)))} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "S4": return (
      <AbsoluteFill>
        {full}
        <Chip f={f} s={0} x={CX} y={330} size={44}>♪ лоу-фай −25 дБ</Chip>
        <Wave f={f} />
        <CapWhite t={t} />
      </AbsoluteFill>);

    /* ---------- Типографика: ✗ в первой половине, ✓ во второй ---------- */
    case "T1": return (
      <AbsoluteFill>
        {full}
        {!ok ? <Glass tag="вечные шрифты" h={300}>
            <div style={{...head(64), lineHeight: 1.05}}>Inter</div>
            <div style={{fontFamily: COND, fontWeight: 600, fontSize: 62, lineHeight: 1.05, letterSpacing: "-0.02em"}}>Roboto Condensed</div>
            <div style={{fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, fontSize: 60, lineHeight: 1.05, letterSpacing: "-0.03em"}}>Helvetica</div>
          </Glass> :
          <Glass tag="акцентный шрифт" h={300}><div style={{fontFamily: SCR, fontSize: 104, lineHeight: 1}}>акцент</div><div style={{...small(36), opacity: 0.85}}>одно слово, не весь текст</div></Glass>}
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "T2": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={290}>
          <div style={ok ? head(HEAD * 0.82) : {...small(50), fontWeight: 700}}>заголовок</div>
          <div style={small(ok ? 40 : 50)}>основные субтитры</div>
        </Glass>
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "T3": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={330}>
          <div style={{...head(84), lineHeight: ok ? 1.0 : 1.45}}>цепляющий заголовок</div>
          <div style={{...small(30), lineHeight: ok ? 1.4 : 1.0, maxWidth: 560}}>{nb("хорошая типографика помогает досмотреть ролик до конца")}</div>
        </Glass>
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "T4": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={240}><div style={{...head(110), letterSpacing: ok ? "-0.04em" : "0.12em"}}>хобби</div></Glass>
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "T5": return (
      <AbsoluteFill>
        {full}
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <defs><mask id="safe"><rect width={W} height={H} fill="#fff" /><rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={SAFE.b - SAFE.t} rx={40} fill="#000" /></mask></defs>
          <rect width={W} height={H} fill="rgba(200,30,30,.55)" mask="url(#safe)" />
          <rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={SAFE.b - SAFE.t} rx={40} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="18 14" />
        </svg>
        <Head y={300} size={96} shadowOn>заголовок</Head>
        <div style={{...inSafe, top: 1180, ...small(CAP), color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.6)"}}>субтитры тут</div>
        <div style={{position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", ...small(44), fontWeight: 700, color: "#fff"}}>сюда не залезаем</div>
      </AbsoluteFill>);

    case "T6": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={250}>
          <div style={{...small(46), fontWeight: 700, whiteSpace: "pre-line"}}>{ok ? "учишься различать ноты\nи понимать, почему духи" : "учишься различать ноты и\nпонимать, почему духи"}</div>
        </Glass>
        <CapWhite t={t} />
      </AbsoluteFill>);

    case "T7": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={250}>
          <div style={{...small(40), fontWeight: 700, whiteSpace: "pre"}}>{ok ? "хобби, после которых\nты станешь умнее" : "хобби, после которых ты станешь\nумнее"}</div>
        </Glass>
        <CapWhite t={t} />
      </AbsoluteFill>);
  }
  return <AbsoluteFill>{full}</AbsoluteFill>;
};

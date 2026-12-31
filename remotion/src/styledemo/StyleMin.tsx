import React from "react";
import {AbsoluteFill, OffthreadVideo, Img, Sequence, Freeze, staticFile, useCurrentFrame, interpolate, Easing, random} from "remotion";
import caps from "../notebook/caps.json";
import {loadFont as loadManrope} from "@remotion/google-fonts/Manrope";
import {loadFont as loadVibes} from "@remotion/google-fonts/GreatVibes";
import {loadFont as loadCond} from "@remotion/google-fonts/RobotoCondensed";

/* Стиль-меню v3, «минимал»: один стиль на все приёмы.
   Шрифты: Inter (всё) + Marck Script (одно акцентное слово). Цвета: белый текст, кремовый #F3EFE8, графит #16151A,
   один акцент — сиреневый #8B7CF6 (в тон кардигану). Карточки со скруглением 28 и мягкой тенью. Появление — мягкое
   (прозрачность + подъём на 24 px), без пружин и покачиваний. Текст — в безопасной зоне (x 72–893, y 260–1382),
   без висячих предлогов, строки сбалансированы. Исходники — public/sd (не в git). */

const IN = loadManrope("normal", {weights: ["400", "500", "600", "700", "800"], subsets: ["cyrillic", "latin"]}).fontFamily;
const SCR = loadVibes("normal", {weights: ["400"], subsets: ["cyrillic", "latin"]}).fontFamily;
const COND = loadCond("normal", {weights: ["600"], subsets: ["cyrillic", "latin"]}).fontFamily;

export const MIN_LEN = 105;
const W = 1080, H = 1920;
const SAFE = {l: 72, r: 893, t: 260, b: 1382};
const CX = (SAFE.l + SAFE.r) / 2;
/* Палитра Puff: вишнёвый, голубой, сливочный, шоколадный. */
const INK = "#3D2722", CREAM = "#FFEDAD", ACC = "#8E1825", BLUE = "#C8D9EC", GREY = "#9A7E72";
const OK = BLUE, BAD = ACC;
const TS = "none";
const SH = "0 18px 44px rgba(0,0,0,.22)";
const CAP = 54, HEAD = 108;

type Cap = {w: string; s: number; e: number};
const CAPS = caps as Cap[];
const sd = (n: string) => staticFile(`sd/${n}`);
const img = (n: string) => sd(`img/${n}.jpg`);
const pad3 = (n: number) => String(n).padStart(3, "0");
const clampI = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clampI, easing: Easing.out(Easing.cubic)});
const nb = (s: string) => s.replace(/(^|\s)(в|во|с|со|к|ко|и|а|о|об|у|на|за|по|из|от|до|не|но|ни|что|как|я|ты|он|это)\s/gi, (m, a, w) => `${a}${w}\u00A0`);
const head = (size = HEAD): React.CSSProperties => ({fontFamily: IN, fontWeight: 800, fontSize: size, lineHeight: 0.98, letterSpacing: "-0.045em", textWrap: "balance" as any});
const small = (size = CAP, wt = 600): React.CSSProperties => ({fontFamily: IN, fontWeight: wt, fontSize: size, lineHeight: 1.3, letterSpacing: "-0.015em", textWrap: "balance" as any});
const inSafe: React.CSSProperties = {position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, textAlign: "center"};

const curIdx = (t: number) => CAPS.findIndex((c) => t >= c.s && t < c.e);
const phrase = (t: number, n = 3) => {
  const i = curIdx(t); if (i < 0) return null;
  const a = Math.floor(i / n) * n;
  return {words: CAPS.slice(a, a + n), cur: i - a};
};

/** Геометрия кадра исходника в окне: точка (cx, cy) попадает в центр окна, масштаб s. */
const geo = (x: number, y: number, w: number, h: number, cx: number, cy: number, s: number): React.CSSProperties =>
  ({position: "absolute", left: x + w / 2 - cx * s, top: y + h / 2 - cy * s, width: W * s, height: H * s});

const Vid: React.FC<{t0: number; x?: number; y?: number; w?: number; h?: number; cx?: number; cy?: number; s?: number; style?: React.CSSProperties}> =
  ({t0, x = 0, y = 0, w = W, h = H, cx = 540, cy = 960, s = 1, style}) => (
    <div style={{position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", ...style}}>
      <OffthreadVideo src={sd("vid.mp4")} startFrom={Math.round(t0 * 30)} muted style={geo(0, 0, w, h, cx, cy, s)} />
    </div>
  );
/** Вырезанная фигура (кадры маски) в той же геометрии, что и видео. clip — видимая область. */
const Matte: React.FC<{name: string; f: number; g: React.CSSProperties; clip?: React.CSSProperties; filter?: string}> = ({name, f, g, clip, filter}) => (
  <div style={{position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", ...clip}}>
    <Img src={sd(`matte/${name}/${pad3(Math.min(f, 107))}.png`)} style={{...g, filter}} />
  </div>
);

/** Мягкое появление. */
const In: React.FC<{f: number; s: number; dy?: number; sc?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({f, s, dy = 24, sc = 1, style, children}) => {
  const k = ease(f, s, s + 10);
  return <div style={{position: "absolute", opacity: k, transform: `translateY(${(1 - k) * dy}px) scale(${sc + (1 - sc) * k})`, ...style}}>{children}</div>;
};

/** Субтитры: фраза по 3 слова. */
const Cap3: React.FC<{t: number; y?: number; color?: string; size?: number; l?: number; r?: number}> = ({t, y = 1180, color = "#fff", size = CAP, l = SAFE.l, r = W - SAFE.r}) => {
  const p = phrase(t); if (!p) return null;
  return <div style={{position: "absolute", left: l, right: r, top: y, textAlign: "center", ...small(size), color, textShadow: color === "#fff" ? TS : undefined}}>{nb(p.words.map((w) => w.w).join(" "))}</div>;
};
/** Субтитры: одно слово. */
const Cap1: React.FC<{t: number; y?: number; size?: number}> = ({t, y = 1180, size = 64}) => {
  const i = curIdx(t); if (i < 0) return null;
  const k = Math.min(1, (t - CAPS[i].s) * 30 / 4);
  return <div style={{...inSafe, top: y, ...small(size, 600), color: "#fff", textShadow: TS, opacity: k, transform: `scale(${0.96 + 0.04 * k})`}}>{CAPS[i].w}</div>;
};

/** Картинка-карточка со скруглением. */
const Card: React.FC<{f: number; s: number; n: string; x: number; y: number; w: number; h: number; r?: number; rot?: number; z?: number; style?: React.CSSProperties}> = ({f, s, n, x, y, w, h, r = 28, rot = 0, z, style}) => {
  const k = ease(f, s, s + 12);
  return <Img src={img(n)} style={{position: "absolute", left: x, top: y, width: w, height: h, objectFit: "cover", borderRadius: r, boxShadow: SH, zIndex: z,
    opacity: k, transform: `translateY(${(1 - k) * 30}px) rotate(${rot}deg) scale(${0.96 + 0.04 * k})`, ...style}} />;
};

const Pill: React.FC<{f: number; s: number; x: number; y: number; children: React.ReactNode; bg?: string; color?: string; size?: number}> = ({f, s, x, y, children, bg = CREAM, color = INK, size = 40}) => {
  const k = ease(f, s, s + 10);
  return <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) translateY(${(1 - k) * 16}px)`, opacity: k, background: bg, color, ...small(size, 700),
    padding: `${size * 0.36}px ${size * 0.8}px`, borderRadius: 999, boxShadow: "0 8px 24px rgba(0,0,0,.18)", whiteSpace: "nowrap"}}>{children}</div>;
};

/** Матовое стекло (референс с правилами текста). */
const Glass: React.FC<{y?: number; h?: number; ok?: boolean | null; tag?: string; children: React.ReactNode}> = ({y = 300, h = 300, ok = null, tag, children}) => (
  <>
    <div style={{position: "absolute", left: SAFE.l + 30, width: SAFE.r - SAFE.l - 60, top: y, height: h, borderRadius: 40, background: "rgba(61,39,34,.38)", backdropFilter: "blur(22px)",
      border: "1.5px solid rgba(255,255,255,.22)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: "20px 36px", color: "#fff", textAlign: "center"}}>
      {children}
    </div>
    {tag && <div style={{position: "absolute", left: CX, top: y, transform: "translate(-50%,-50%)", background: "#fff", color: INK, borderRadius: 99, padding: "6px 18px", ...small(26, 700)}}>{tag}</div>}
    {ok !== null && <div style={{position: "absolute", left: CX - 30, top: y + h + 26, width: 60, height: 60, borderRadius: "50%", background: ok ? OK : BAD,
      display: "grid", placeItems: "center", color: ok ? INK : "#fff", fontFamily: IN, fontWeight: 800, fontSize: 34}}>{ok ? "✓" : "✕"}</div>}
  </>
);

const Wave: React.FC<{f: number}> = ({f}) => (
  <div style={{position: "absolute", left: 180, right: W - SAFE.r + 110, top: 1030, height: 90, display: "flex", gap: 10, alignItems: "center"}}>
    {Array.from({length: 22}, (_, i) => <div key={i} style={{flex: 1, borderRadius: 6, background: CREAM, opacity: 0.9, height: `${18 + 82 * Math.abs(Math.sin(f / 4 + i * 0.7) * random("w" + i))}%`}} />)}
  </div>
);

/** Тонкие волнистые линии на кремовом фоне. */
const Stripes: React.FC = () => (
  <div style={{position: "absolute", inset: 0, background: `repeating-linear-gradient(90deg, ${ACC} 0 96px, ${BLUE} 96px 192px)`}} />
);

const Check: React.FC<{on: number}> = ({on}) => (
  <div style={{flex: "none", width: 60, height: 60, borderRadius: "50%", border: `3px solid ${on > 0 ? ACC : BLUE}`, background: on > 0 ? ACC : "transparent", display: "grid", placeItems: "center",
    color: "#fff", fontFamily: IN, fontWeight: 800, fontSize: 34, transform: `scale(${0.85 + 0.15 * on})`}}>{on > 0 ? "✓" : ""}</div>
);

export const StyleMin: React.FC<{kind: string; t0: number}> = ({kind, t0}) => {
  const f = useCurrentFrame();
  const t = t0 + f / 30;
  const full = <Vid t0={t0} />;
  const ok = f >= 52;

  switch (kind) {
    /* ---------- Раскладка ---------- */
    case "R1": return <AbsoluteFill>{full}<Cap3 t={t} /></AbsoluteFill>;

    case "R2": return (
      <AbsoluteFill style={{background: INK}}>
        <div style={{position: "absolute", left: 0, top: 0, width: W, height: 960, overflow: "hidden"}}>
          <Img src={img("louvre_a")} style={{width: W, height: 960, objectFit: "cover", transform: `scale(${1 + 0.06 * f / 105})`}} />
          <div style={{position: "absolute", left: SAFE.l + 10, top: 860, ...small(32, 500), color: "#fff", textShadow: TS}}>Лувр, Париж</div>
        </div>
        <Vid t0={t0} y={960} h={960} cy={860} s={1} />
        <Cap3 t={t} y={1010} />
      </AbsoluteFill>);

    case "R3": return (
      <AbsoluteFill>
        {full}
        <Card f={f} s={4} n="hook_f" x={CX - 200} y={280} w={400} h={300} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "R4": return (
      <AbsoluteFill style={{background: CREAM}}>
        <div style={{position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, top: 280}}>
          <div style={{...small(30, 500), color: GREY}}>заметки · хобби</div>
          <div style={{...head(70), color: INK, marginTop: 14}}>{nb("Как научиться разбираться в вине")}</div>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{height: 20, background: "rgba(61,39,34,.12)", borderRadius: 8, marginTop: 24, width: `${[92, 80, 88, 64][i]}%`, opacity: ease(f, 4 + i * 4, 14 + i * 4)}} />)}
        </div>
        <Matte name="wine" f={f} g={geo(0, 600, W, 1320, 540, 1040, 1)} clip={{top: 0}} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "R5": {
      /* Красивые кадры по бокам: картинки медленно плывут, как b-roll. */
      const side = (n: string, x: number, y: number, w: number, h: number, s: number, dir: number) => {
        const k = ease(f, s, s + 12);
        return (
          <div style={{position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, overflow: "hidden", boxShadow: SH, opacity: k, transform: `translateY(${(1 - k) * 30}px)`}}>
            <Img src={img(n)} style={{position: "absolute", left: -40 + dir * 30 * f / 105, top: -40, width: w + 80, height: h + 80, objectFit: "cover", transform: `scale(${1.04 + 0.06 * f / 105})`}} />
          </div>);
      };
      return (
        <AbsoluteFill style={{background: CREAM}}>
          <In f={f} s={0} style={{...inSafe, top: 262}}><div style={{fontFamily: SCR, fontSize: 104, lineHeight: 1, color: ACC}}>культура</div></In>
          <Vid t0={t0} x={290} y={420} w={500} h={860} cx={480} cy={1000} s={0.62} style={{borderRadius: 32, boxShadow: SH}} />
          {side("louvre_b", 46, 520, 220, 330, 6, 1)}
          {side("people_monalisa", 46, 880, 220, 300, 14, -1)}
          {side("monalisa", 814, 600, 220, 330, 10, -1)}
          {side("louvre_a", 814, 960, 220, 260, 18, 1)}
          <Cap3 t={t} y={1300} size={44} color={INK} />
        </AbsoluteFill>);
    }
    /* ---------- Хуки ---------- */
    case "X1": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{left: 160, width: 760, top: 270}}>
          <div style={{background: ACC, color: CREAM, textAlign: "center", padding: "30px 40px 34px", boxShadow: "0 16px 40px rgba(61,39,34,.25)"}}>
            <div style={head(92)}>5 нишевых хобби</div>
            <div style={{fontFamily: SCR, fontSize: 72, lineHeight: 1, marginTop: 10, opacity: ease(f, 10, 20)}}>после которых станешь умнее</div>
          </div>
        </In>
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "X2": {
      const ns = ["louvre_a", "hook_a", "monalisa", "hook_c", "hook_d", "people_monalisa", "hook_b", "louvre_b", "chest"];
      const out = ease(f, 46, 54);
      return (
        <AbsoluteFill>
          {full}
          {f >= 50 && <Cap3 t={t} />}
          <div style={{position: "absolute", inset: 0, background: ACC, opacity: 1 - out}}>
            <In f={f} s={0} style={{...inSafe, top: 380}}><div style={{...head(64), color: CREAM}}>{nb("и знает очень много интересного")}</div></In>
            {ns.map((n, i) => <Card key={n} f={f} s={6 + i * 3} n={n} x={150 + (i % 3) * 268} y={560 + Math.floor(i / 3) * 268} w={250} h={250} r={20} />)}
          </div>
        </AbsoluteFill>);
    }
    case "X3": {
      const txt = "2. ПАРФЮМЕРИЯ"; const n = Math.max(0, Math.min(txt.length, Math.floor((f - 2) / 2)));
      const cursor = Math.floor(f / 8) % 2 === 0 || n < txt.length;
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", left: 90, top: 1060, ...head(84), color: "#fff", textShadow: TS, whiteSpace: "nowrap"}}>
            {txt.slice(0, n)}<span style={{display: "inline-block", width: 6, height: 76, marginLeft: 6, background: "#fff", opacity: cursor ? 1 : 0, verticalAlign: "-6px"}} />
          </div>
          {f > 32 && <Cap3 t={t} y={1200} />}
        </AbsoluteFill>);
    }
    case "X4": {
      const FZ = 21, FL = 30;
      const inFz = f >= FZ && f < FZ + FL;
      const tt = f < FZ ? t : f < FZ + FL ? t0 + FZ / 30 : t0 + (f - FL) / 30;
      const z = inFz ? 1 + 0.08 * ease(f, FZ, FZ + 6) : 1;
      return (
        <AbsoluteFill>
          <Sequence durationInFrames={FZ}><Vid t0={t0} /></Sequence>
          <Sequence from={FZ} durationInFrames={FL}><Freeze frame={0}><div style={{position: "absolute", inset: 0, transform: `scale(${z})`}}><Vid t0={t0 + FZ / 30} /></div></Freeze></Sequence>
          <Sequence from={FZ + FL}><Vid t0={t0 + FZ / 30} /></Sequence>
          {inFz && <div style={{position: "absolute", inset: 0, background: "rgba(61,39,34,.3)"}} />}
          {inFz && <Pill f={f} s={FZ + 2} x={CX} y={340} size={46}>стоп. он врёт?</Pill>}
          <Cap3 t={tt} />
        </AbsoluteFill>);
    }
    case "X5": {
      const rev = f >= 50;
      const row = (txt: string, on: boolean, s: number) => (
        <div style={{width: "100%", borderRadius: 24, padding: "18px 28px", background: on ? ACC : "rgba(255,255,255,.16)", ...small(44, 600), textAlign: "left", display: "flex", justifyContent: "space-between",
          opacity: ease(f, s, s + 8)}}><span>{txt}</span><span>{on ? "✓" : ""}</span></div>);
      return (
        <AbsoluteFill>
          {full}
          <Glass y={276} h={396}>
            <div style={{...head(54), marginBottom: 6}}>{nb("Кивок в Болгарии — это?")}</div>
            {row("А · «да»", false, 6)}
            {row("Б · «нет»", rev, 12)}
          </Glass>
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "X6": {
      const k = ease(f, 4, 16);
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", left: SAFE.l + 10, top: 1150, display: "flex", gap: 22, opacity: k, transform: `translateX(${(1 - k) * -40}px)`}}>
            <div style={{width: 6, background: CREAM, borderRadius: 4}} />
            <div>
              <div style={{...head(68), color: "#fff", textShadow: TS}}>Влада</div>
              <div style={{...small(36, 500), color: "#fff", opacity: 0.9, textShadow: TS, marginTop: 6}}>студентка и фаундер</div>
            </div>
          </div>
        </AbsoluteFill>);
    }

    /* ---------- Субтитры ---------- */
    case "C1": return <AbsoluteFill>{full}<Cap3 t={t} /></AbsoluteFill>;
    case "C2": return <AbsoluteFill>{full}<Cap1 t={t} /></AbsoluteFill>;

    case "C3": {
      const p = phrase(t); if (!p) return <AbsoluteFill>{full}</AbsoluteFill>;
      let ki = 0; p.words.forEach((w, i) => { if (w.w.length > p.words[ki].w.length) ki = i; });
      const key = p.words[ki]; const rest = p.words.filter((_, i) => i !== ki);
      const ksize = Math.min(150, (SAFE.r - SAFE.l) / (key.w.length * 0.68));
      return (
        <AbsoluteFill>
          {full}
          <div style={{...inSafe, top: 1060, color: "#fff", textShadow: TS, textTransform: "uppercase"}}>
            <div style={{...small(44, 700), letterSpacing: "-0.02em"}}>{rest.map((w, i) => <span key={i} style={{opacity: t >= w.s ? 1 : 0, margin: "0 8px"}}>{w.w}</span>)}</div>
            <div style={{...head(ksize), opacity: t >= key.s ? 1 : 0, transform: `scale(${t >= key.s ? 0.94 + 0.06 * Math.min(1, (t - key.s) * 30 / 4) : 0.94})`}}>{key.w}</div>
          </div>
        </AbsoluteFill>);
    }
    case "C4": {
      const p = phrase(t);
      return (
        <AbsoluteFill>
          {full}
          {p && <div style={{...inSafe, top: 1170, ...small(58, 700), color: "#fff"}}>
            {p.words.map((w, j) => <span key={j} style={{display: "inline-block", margin: "0 4px", padding: "2px 14px", borderRadius: 14, background: j === p.cur ? ACC : "transparent",
              textShadow: j === p.cur ? "none" : TS}}>{w.w.replace(" ", "\u00A0")}</span>)}
          </div>}
        </AbsoluteFill>);
    }
    case "C5": {
      const slots = [[250, 600], [840, 740], [540, 1110], [260, 1250], [820, 1290], [540, 620]];
      const i0 = CAPS.findIndex((c) => c.e > t0); const ci = curIdx(t);
      return (
        <AbsoluteFill>
          {full}
          {ci >= 0 && [ci - 1, ci].filter((i) => i >= i0).map((i) => {
            const [x0, y] = slots[(i - i0) % slots.length]; const hw = CAPS[i].w.length * 0.29 * 60; const x = Math.max(SAFE.l + hw, Math.min(SAFE.r - hw, x0)); const k = Math.min(1, (t - CAPS[i].s) * 30 / 5);
            return <div key={i} style={{position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...small(60, 500), color: "#fff", textShadow: TS, opacity: i === ci ? k : 0.45, whiteSpace: "nowrap"}}>{CAPS[i].w}</div>;
          })}
        </AbsoluteFill>);
    }
    case "C6": {
      const p = phrase(t, 6);
      return (
        <AbsoluteFill>
          {full}
          {p && <div style={{position: "absolute", left: 90, top: 290, width: 640, ...small(46, 600), lineHeight: 1.25, textShadow: TS}}>
            {p.words.map((w, j) => <span key={j} style={{color: t >= w.s ? INK : "rgba(61,39,34,.38)"}}>{w.w.replace(" ", "\u00A0")} </span>)}
          </div>}
        </AbsoluteFill>);
    }
    case "C7": {
      const CUP = {x: 560, y: 300, w: 340}; const k = CUP.w / 671; const X = CUP.x + 314 * k, Y = CUP.y + 273 * k;
      const c = CAPS[curIdx(t)];
      const since = c ? (t - c.s) * 30 : 99;
      const drop = interpolate(since, [0, 7], [-150, 0], {...clampI, easing: Easing.in(Easing.quad)});
      const size = c ? Math.min(44, 220 / (c.w.length * 0.58)) : 44;
      return (
        <AbsoluteFill>
          {full}
          <Img src={sd("cup.png")} style={{position: "absolute", left: CUP.x, top: CUP.y, width: CUP.w, filter: "drop-shadow(0 10px 18px rgba(0,0,0,.3))"}} />
          {c && <div style={{position: "absolute", left: X - 150, width: 300, top: Y - size * 0.6 + drop, textAlign: "center", ...small(size, 700), color: "#fff",
            opacity: interpolate(since, [0, 3], [0, 1], clampI)}}>{c.w}</div>}
        </AbsoluteFill>);
    }
    case "C8": {
      const NB = {x: 560, y: 320, w: 320}; const cx = NB.x + NB.w * 0.47, cy = NB.y + NB.w * (481 / 600) * 0.5;
      const c = CAPS[curIdx(t)]; const size = c ? Math.min(38, 230 / (c.w.length * 0.56)) : 38;
      return (
        <AbsoluteFill>
          {full}
          <Img src={sd("notebook.png")} style={{position: "absolute", left: NB.x, top: NB.y, width: NB.w, filter: "drop-shadow(0 8px 14px rgba(0,0,0,.25))"}} />
          {c && <div style={{position: "absolute", left: cx - 150, width: 300, top: cy - size * 0.62, textAlign: "center", fontFamily: IN, fontWeight: 500, fontSize: size, letterSpacing: "-0.02em", color: INK, whiteSpace: "nowrap"}}>{c.w}</div>}
        </AbsoluteFill>);
    }

    /* ---------- Графика-объяснялки ---------- */
    case "G1": {
      const A = 22, B = 80; const k = ease(f, A, A + 5) * (1 - ease(f, B, B + 5));
      const rows = [["поза", 32], ["мимика", 46], ["сверять со словами", 60]] as const;
      return (
        <AbsoluteFill>
          {full}
          <Cap3 t={t} />
          {k > 0 && <div style={{position: "absolute", inset: 0, background: CREAM, opacity: k}}>
            <div style={{...inSafe, top: 560, ...small(40, 700), color: GREY}}>что замечать</div>
            <In f={f} s={A} style={{left: 170, width: 740, top: 640}}>
              <div style={{background: "#fff", borderRadius: 36, boxShadow: "0 20px 50px rgba(61,39,34,.12)", padding: "26px 40px"}}>
                {rows.map(([txt, s], i) => <div key={i} style={{display: "flex", gap: 26, alignItems: "center", padding: "26px 0", borderTop: i ? "2px solid #F3E7CF" : "none"}}>
                  <Check on={ease(f, s, s + 6)} /><span style={{...small(50, 600), color: INK}}>{txt}</span></div>)}
              </div>
            </In>
          </div>}
        </AbsoluteFill>);
    }
    case "G2": {
      const ns = ["louvre_a", "monalisa", "louvre_b", "people_monalisa", "chest", "newspapers"];
      const appear = ease(f, 0, 14);
      return (
        <AbsoluteFill>
          {full}
          <In f={f} s={0} style={{...inSafe, top: 290}}><div style={{...small(44, 700), color: "#fff", textShadow: TS}}>обычаи и история</div></In>
          {ns.map((n, i) => {
            const a = (i * 60 + f * 1.6) * Math.PI / 180; const d = (Math.cos(a) + 1) / 2;
            const x = 540 + 300 * Math.sin(a), y = 520 - 36 * Math.cos(a) + (1 - appear) * 60, sc = 0.62 + 0.38 * d;
            return <Img key={n} src={img(n)} style={{position: "absolute", left: x - 105, top: y - 140, width: 210, height: 280, objectFit: "cover", borderRadius: 24, boxShadow: SH,
              transform: `scale(${sc})`, zIndex: Math.round(d * 100), opacity: appear * (0.45 + 0.55 * d)}} />;
          })}
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "G3": {
      const d = ease(f, 8, 66); const pin = ease(f, 66, 74);
      return (
        <AbsoluteFill>
          {full}
          <In f={f} s={0} style={{left: 150, top: 280, width: 780, height: 480}}>
            <div style={{width: 780, height: 480, borderRadius: 36, overflow: "hidden", boxShadow: SH, background: BLUE, position: "relative"}}>
              <svg width={780} height={480} style={{position: "absolute", inset: 0}}>
                <path d="M -20 380 C 160 300, 260 420, 420 330 S 700 250, 800 300" stroke="#A8C0DC" strokeWidth={34} fill="none" />
                {["M 0 120 L 780 170", "M 0 260 L 780 230", "M 150 0 L 210 480", "M 400 0 L 360 480", "M 610 0 L 650 480", "M 0 440 L 780 420"].map((p, i) =>
                  <path key={i} d={p} stroke="#fff" strokeWidth={i < 2 ? 14 : 9} fill="none" />)}
                <path d="M 120 110 C 220 200, 330 140, 420 220 S 560 330, 640 250" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} />
                <circle cx={120} cy={110} r={11} fill={INK} />
                <g transform={`translate(640 250) scale(${pin})`}><circle r={20} fill={ACC} /><circle r={7} fill="#fff" /></g>
              </svg>
              <div style={{position: "absolute", left: 640, top: 196, transform: `translate(-50%,-50%) scale(${pin})`, background: INK, color: "#fff", ...small(30, 700), padding: "6px 18px", borderRadius: 999}}>Болгария</div>
            </div>
          </In>
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "G4": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{left: SAFE.l, top: 270}}>
          <div style={{background: ACC, color: CREAM, padding: "22px 36px 26px", boxShadow: "0 16px 40px rgba(61,39,34,.25)"}}>
            <div style={{...small(28, 600), opacity: 0.85}}>04 / 05</div>
            <div style={head(128)}>ВИНО</div>
            <div style={{height: 3, width: 300 * ease(f, 10, 26), background: CREAM, borderRadius: 2, margin: "10px 0 12px"}} />
            <div style={{fontFamily: SCR, fontSize: 68, lineHeight: 1, opacity: ease(f, 16, 26)}}>не просто пить</div>
          </div>
        </In>
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "G5": {
      const msg = (y: number, txt: string, me: boolean, s: number) => f >= s && (
        <div style={{position: "absolute", top: y, [me ? "right" : "left"]: 30, maxWidth: 420, background: me ? ACC : BLUE, color: me ? "#fff" : INK, borderRadius: 30, padding: "14px 22px",
          ...small(33, 500), lineHeight: 1.25, opacity: ease(f, s, s + 6), transform: `translateY(${(1 - ease(f, s, s + 6)) * 14}px)`}}>{nb(txt)}</div>);
      return (
        <AbsoluteFill>
          {full}
          <In f={f} s={2} style={{left: 200, top: 270, width: 680, height: 410}}>
            <div style={{width: 680, height: 410, background: "#fff", borderRadius: 56, boxShadow: SH, overflow: "hidden", position: "relative"}}>
              <div style={{height: 76, borderBottom: "2px solid #F3E7CF", ...small(30, 700), color: INK, display: "grid", placeItems: "center"}}>Аня</div>
              {msg(96, "что взять к пасте?", false, 12)}
              {msg(188, "красное сухое, идеально", true, 40)}
              {msg(290, "ты что, сомелье?", false, 70)}
            </div>
          </In>
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "G6": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={8} style={{left: 130, top: 300, width: 760}}>
          <div style={{background: CREAM, borderRadius: 30, boxShadow: SH, padding: "26px 30px", display: "flex", gap: 22, alignItems: "flex-start"}}>
            <div style={{flex: "none", width: 72, height: 72, borderRadius: "50%", background: ACC, color: "#fff", display: "grid", placeItems: "center", ...small(34, 700)}}>А</div>
            <div style={{flex: 1}}>
              <div style={{...small(28, 700), color: INK}}>anya_reads <span style={{color: GREY, fontWeight: 500}}>· 2 мин</span></div>
              <div style={{...small(40, 500), color: INK, lineHeight: 1.25, marginTop: 4}}>{nb("а я как раз играю в шахматы")}</div>
            </div>
            <div style={{...small(26, 600), color: GREY, alignSelf: "center"}}>♡ 128</div>
          </div>
        </In>
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "G7": {
      const d = ease(f, 14, 36);
      return (
        <AbsoluteFill>
          {full}
          <In f={f} s={4} style={{left: 640, top: 360}}><div style={{fontFamily: SCR, fontSize: 110, lineHeight: 1, color: ACC}}>мимика</div></In>
          <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
            <path d="M 760 470 C 760 560, 720 640, 660 700" stroke={ACC} strokeWidth={6} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} />
            {d > 0.97 && <path d="M 660 700 l 6 -42 M 660 700 l 40 -14" stroke={ACC} strokeWidth={6} strokeLinecap="round" fill="none" />}
          </svg>
          <Cap3 t={t} />
        </AbsoluteFill>);
    }

    /* ---------- Глубина и вырезка ---------- */
    case "V1": {
      const F = {x: 100, y: 900, w: 880, h: 660}; const cx = 540, cy = 1388, s = 0.85;
      return (
        <AbsoluteFill style={{background: BLUE}}>
          <Stripes />
          <In f={f} s={0} style={{left: 290, top: 262, width: 500}}>
            <div style={{background: ACC, padding: "14px 40px 20px", boxShadow: "0 16px 40px rgba(61,39,34,.25)", textAlign: "center", color: CREAM}}>
              <div style={{...small(24, 600), opacity: 0.85}}>01 / 05</div>
              <div style={{fontFamily: SCR, fontSize: 88, lineHeight: 1}}>Культура</div>
            </div>
          </In>
          <Vid t0={t0} x={F.x} y={F.y} w={F.w} h={F.h} cx={cx} cy={cy} s={s} style={{borderRadius: 44, boxShadow: "0 24px 60px rgba(40,30,20,.22)"}} />
          <Matte name="cult" f={f} g={geo(F.x, F.y, F.w, F.h, cx, cy, s)} clip={{height: F.y + 40}} />
          <Cap1 t={t} y={1250} size={58} />
        </AbsoluteFill>);
    }
    case "V2": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{...inSafe, top: 296}}><div style={{fontFamily: SCR, fontSize: 84, lineHeight: 1, color: INK}}>третье хобби</div></In>
        <In f={f} s={4} style={{left: 0, width: W, textAlign: "center", top: 370}}><div style={{...head(150), color: ACC}}>шахматы</div></In>
        <Matte name="chess" f={f} g={geo(0, 0, W, H, 540, 960, 1)} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "V3": {
      const ns = ["louvre_a", "hook_a", "monalisa", "hook_d", "hook_c"];
      return (
        <AbsoluteFill>
          {full}
          {ns.map((n, i) => {
            const a = (i - 2) * 16; const r = Math.PI * a / 180;
            return <Card key={n} f={f} s={i * 4} n={n} x={540 + 760 * Math.sin(r) - 115} y={430 + 760 * (1 - Math.cos(r))} w={230} h={300} r={24} rot={a} />;
          })}
          <Matte name="intro" f={f} g={geo(0, 0, W, H, 540, 960, 1)} />
          <In f={f} s={16} style={{...inSafe, top: 1120}}><div style={{...head(HEAD), color: "#fff", textShadow: TS}}>5 нишевых хобби</div></In>
        </AbsoluteFill>);
    }
    case "V4": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} dy={40} style={{left: 0, width: W, textAlign: "center", top: 150}}><div style={{...head(560), color: ACC, lineHeight: 1}}>5</div></In>
        <Matte name="five" f={f} g={geo(0, 0, W, H, 540, 960, 1)} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "V5": {
      const o = 6, ow = "#fff";
      const outline = [[o, 0], [-o, 0], [0, o], [0, -o], [o * 0.7, o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, -o * 0.7]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${ow})`).join(" ") + " drop-shadow(0 18px 30px rgba(0,0,0,.18))";
      const rows = [["верх", "бергамот", 8], ["сердце", "роза", 18], ["база", "ваниль", 28]] as const;
      return (
        <AbsoluteFill style={{background: BLUE}}>
          <In f={f} s={0} style={{left: 150, top: 280, width: 780}}>
            <div style={{background: CREAM, borderRadius: 32, boxShadow: "0 20px 50px rgba(61,39,34,.14)", padding: "28px 40px"}}>
              <div style={{...small(30, 700), color: GREY, marginBottom: 6}}>пирамида аромата</div>
              {rows.map(([a, b, s]) => <div key={a} style={{display: "flex", justifyContent: "space-between", ...small(46, 600), color: INK, padding: "10px 0", opacity: ease(f, s, s + 8)}}>
                <span style={{color: GREY, fontWeight: 500}}>{a}</span><span>{b}</span></div>)}
            </div>
          </In>
          <Matte name="parf" f={f} g={geo(0, 0, W, H, 470, 860, 0.92)} filter={outline} />
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "V6": {
      const R = interpolate(f, [0, 16], [1300, 320], {...clampI, easing: Easing.inOut(Easing.cubic)});
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", inset: 0, background: `radial-gradient(circle at 480px 830px, transparent ${R}px, rgba(61,39,34,.8) ${R + 90}px)`}} />
          <svg width={W} height={H} style={{position: "absolute", inset: 0, opacity: ease(f, 18, 28)}}>
            <path d="M 330 1190 Q 330 1220 400 1220 L 450 1220 Q 480 1220 480 1250 Q 480 1220 510 1220 L 560 1220 Q 630 1220 630 1190" stroke={CREAM} strokeWidth={4} fill="none" strokeLinecap="round" />
          </svg>
          <In f={f} s={22} style={{left: 0, width: 960, textAlign: "center", top: 1268}}><div style={{fontFamily: SCR, fontSize: 76, lineHeight: 1, color: CREAM}}>мало кто умеет</div></In>
        </AbsoluteFill>);
    }

    /* ---------- Движение ---------- */
    case "D1": {
      const z = interpolate(f, [30, 34, 70, 74], [1, 1.28, 1.28, 1], clampI);
      return <AbsoluteFill><Vid t0={t0} s={z} cy={960 - (z - 1) / 0.28 * 150} /><Cap3 t={t} /></AbsoluteFill>;
    }
    case "D2": {
      const cuts = [[0, 1, 960, 540], [26, 1.18, 820, 540], [52, 1.05, 930, 520], [78, 1.24, 780, 540]] as const;
      const c = [...cuts].reverse().find((x) => f >= x[0])!;
      return <AbsoluteFill><Vid t0={t0} s={c[1]} cy={c[2]} cx={c[3]} /><Cap3 t={t} /></AbsoluteFill>;
    }
    case "D3": {
      const T = 48, T2 = 86.0;
      const p = interpolate(f, [T - 5, T + 5], [0, 1], {...clampI, easing: Easing.inOut(Easing.cubic)});
      const blur = interpolate(f, [T - 5, T, T + 5], [0, 22, 0], clampI);
      const tt = f < T ? t : T2 + (f - T) / 30;
      return (
        <AbsoluteFill style={{background: "#000"}}>
          <div style={{position: "absolute", inset: 0, transform: `translateX(${-p * 100}%)`, filter: `blur(${blur}px)`}}><Sequence durationInFrames={T + 6}><Vid t0={t0} /></Sequence></div>
          <div style={{position: "absolute", inset: 0, transform: `translateX(${(1 - p) * 100}%)`, filter: `blur(${blur}px)`}}><Sequence from={T - 6}><Vid t0={T2 - 6 / 30} /></Sequence></div>
          {f >= T + 2 && <In f={f} s={T + 2} style={{left: 92, top: 282}}><div style={{...small(32, 600), color: "#fff", textShadow: TS}}>05 / 05 · язык тела</div></In>}
          <Cap3 t={tt} />
        </AbsoluteFill>);
    }
    case "D4": return <AbsoluteFill><Vid t0={t0} s={1 + 0.07 * f / 105} cy={960 - 60 * f / 105} /><Cap3 t={t} /></AbsoluteFill>;

    /* ---------- Финал ---------- */
    case "F1": {
      const k = ease(f, 40, 50);
      return (
        <AbsoluteFill>
          {full}
          <Cap3 t={t} y={1030} />
          <div style={{position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, top: 1190, opacity: k, transform: `translateY(${(1 - k) * 20}px)`, display: "flex", alignItems: "center", gap: 22,
            background: CREAM, borderRadius: 999, padding: "16px 34px 16px 16px", boxShadow: SH}}>
            <div style={{flex: "none", width: 80, height: 80, borderRadius: "50%", background: ACC, display: "grid", placeItems: "center", color: "#fff", ...head(42)}}>2</div>
            <div style={{...small(38, 700), lineHeight: 1.2, color: INK}}>{nb("Хочешь вторую часть? Пиши в комментах")}</div>
          </div>
        </AbsoluteFill>);
    }
    case "F2": {
      const E = 64; const k = ease(f, E, E + 10);
      return (
        <AbsoluteFill style={{background: "#000"}}>
          <div style={{position: "absolute", inset: 0, filter: `blur(${26 * k}px)`, transform: `scale(${1 + 0.06 * k})`}}>{full}</div>
          <div style={{position: "absolute", inset: 0, background: `rgba(142,24,37,${0.6 * k})`}} />
          {f < E && <Cap3 t={t} />}
          <div style={{position: "absolute", left: 0, width: W, top: 700, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)`}}>
            <svg width={150} height={150} viewBox="0 0 100 100"><rect x={8} y={8} width={84} height={84} rx={26} stroke={CREAM} strokeWidth={7} fill="none" /><circle cx={50} cy={50} r={19} stroke={CREAM} strokeWidth={7} fill="none" /><circle cx={73} cy={27} r={5} fill={CREAM} /></svg>
            <div style={{...head(60), color: CREAM, marginTop: 30}}>@твой_ник</div>
            <div style={{...small(34, 500), color: "#fff", opacity: 0.8, marginTop: 14}}>{nb("подпишись, тут про хобби и мозги")}</div>
          </div>
        </AbsoluteFill>);
    }

    /* ---------- Звук ---------- */
    case "S1": return (
      <AbsoluteFill>
        {full}
        <Pill f={f} s={0} x={CX} y={340} size={42} bg={ok ? ACC : CREAM} color={ok ? CREAM : INK}>{ok ? "после обработки" : "сырой звук"}</Pill>
        <Wave f={f} />
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "S2": return (
      <AbsoluteFill>
        {full}
        <Card f={f} s={6} n="louvre_a" x={110} y={300} w={300} h={220} rot={-3} />
        <Card f={f} s={36} n="monalisa" x={680} y={320} w={230} h={290} rot={3} />
        <Card f={f} s={66} n="people_monalisa" x={140} y={1440} w={300} h={220} rot={2} />
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "S3": return (
      <AbsoluteFill>
        {full}
        <Pill f={f} s={0} x={CX} y={340} size={40}>♪ фоновая музыка −25 дБ</Pill>
        <Wave f={f} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    /* ---------- Типографика: ✕ в первой половине, ✓ во второй ---------- */
    case "T1": return (
      <AbsoluteFill>
        {full}
        {!ok ? <Glass tag="вечные шрифты" h={300}>
            <div style={{...head(64), lineHeight: 1.05}}>Manrope</div>
            <div style={{fontFamily: COND, fontWeight: 600, fontSize: 62, lineHeight: 1.05, letterSpacing: "-0.02em"}}>Roboto Condensed</div>
            <div style={{fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, fontSize: 60, lineHeight: 1.05, letterSpacing: "-0.03em"}}>Helvetica</div>
          </Glass> :
          <Glass tag="акцентный шрифт" h={300}><div style={{fontFamily: SCR, fontSize: 120, lineHeight: 1}}>акцент</div><div style={{...small(36), opacity: 0.85}}>одно слово, не весь текст</div></Glass>}
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "T2": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={290}>
          <div style={ok ? head(HEAD * 0.82) : small(50, 700)}>заголовок</div>
          <div style={small(ok ? 40 : 50)}>основные субтитры</div>
        </Glass>
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "T3": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={330}>
          <div style={{...head(84), lineHeight: ok ? 0.98 : 1.45}}>цепляющий заголовок</div>
          <div style={{...small(30), lineHeight: ok ? 1.4 : 1.0, maxWidth: 560}}>{nb("хорошая типографика помогает досмотреть ролик до конца")}</div>
        </Glass>
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "T4": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={240}><div style={{...head(110), letterSpacing: ok ? "-0.045em" : "0.12em"}}>хобби</div></Glass>
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "T5": return (
      <AbsoluteFill>
        {full}
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <defs><mask id="safe"><rect width={W} height={H} fill="#fff" /><rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={SAFE.b - SAFE.t} rx={40} fill="#000" /></mask></defs>
          <rect width={W} height={H} fill="rgba(142,24,37,.55)" mask="url(#safe)" />
          <rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={SAFE.b - SAFE.t} rx={40} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="18 14" />
        </svg>
        <div style={{...inSafe, top: 300, ...head(96), color: "#fff", textShadow: TS}}>заголовок</div>
        <div style={{...inSafe, top: 1180, ...small(CAP), color: "#fff", textShadow: TS}}>субтитры тут</div>
        <div style={{position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", ...small(44, 700), color: "#fff"}}>сюда не залезаем</div>
      </AbsoluteFill>);
    case "T6": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={250}>
          <div style={{...small(46, 700), whiteSpace: "pre"}}>{ok ? "учишься различать ноты\nи понимать, почему духи" : "учишься различать ноты и\nпонимать, почему духи"}</div>
        </Glass>
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "T7": return (
      <AbsoluteFill>
        {full}
        <Glass ok={ok} h={250}>
          <div style={{...small(40, 700), whiteSpace: "pre"}}>{ok ? "хобби, после которых\nты станешь умнее" : "хобби, после которых ты станешь\nумнее"}</div>
        </Glass>
        <Cap3 t={t} />
      </AbsoluteFill>);
  }
  return <AbsoluteFill>{full}</AbsoluteFill>;
};

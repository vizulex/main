import React from "react";
import {AbsoluteFill, OffthreadVideo, Img, Sequence, Freeze, staticFile, useCurrentFrame, interpolate, Easing, random} from "remotion";
import caps from "../notebook/caps.json";
import {loadFont as loadManrope} from "@remotion/google-fonts/Manrope";
import {loadFont as loadVibes} from "@remotion/google-fonts/GreatVibes";
import {loadFont as loadCond} from "@remotion/google-fonts/RobotoCondensed";

/* Стиль-меню v4 (палитра Puff).
   Шрифты: Manrope (всё) + Great Vibes (акцент). Цвета: вишнёвый #8E1825, голубой #C8D9EC, сливочный #FFEDAD, шоколад #3D2722.
   Правила Влады:
   - ничего не перекрывает лицо (зона лица в кадре ≈ x 300–680, y 620–1060): графика либо за головой, либо в стороне;
   - если за головой не видно — смещаем влево, вправо или вверх;
   - фото почти без скругления (8 px), видео-окна 12 px;
   - субтитры маленькие (42 px), сливочные, ниже груди или сбоку;
   - текст появляется без движения (только быстрое проявление);
   - без плашек и стекла под текстом; можно только прямые вишнёвые прямоугольники, как упаковка Puff;
   - без обводки и тени у текста. Исходники — public/sd (не в git). */

const IN = loadManrope("normal", {weights: ["400", "500", "600", "700", "800"], subsets: ["cyrillic", "latin"]}).fontFamily;
const SCR = loadVibes("normal", {weights: ["400"], subsets: ["cyrillic", "latin"]}).fontFamily;
const COND = loadCond("normal", {weights: ["600"], subsets: ["cyrillic", "latin"]}).fontFamily;

export const MIN_LEN = 105;
const W = 1080, H = 1920;
const SAFE = {l: 72, r: 893, t: 260, b: 1382};
const CX = (SAFE.l + SAFE.r) / 2;
const INK = "#3D2722", CREAM = "#FFEDAD", ACC = "#8E1825", BLUE = "#C8D9EC", GREY = "#9A7E72";
const SH = "0 14px 34px rgba(0,0,0,.2)";
const R = 8, RV = 12;                 // скругление фото и видео-окон
const CAP = 42, CAPY = 1290, HEAD = 108;

type Cap = {w: string; s: number; e: number};
const CAPS = caps as Cap[];
const sd = (n: string) => staticFile(`sd/${n}`);
const img = (n: string) => sd(`img/${n}.jpg`);
const pad3 = (n: number) => String(n).padStart(3, "0");
const clampI = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clampI, easing: Easing.out(Easing.cubic)});
const nb = (s: string) => s.replace(/(^|\s)(в|во|с|со|к|ко|и|а|о|об|у|на|за|по|из|от|до|не|но|ни|что|как|я|ты|он|это)\s/gi, (m, a, w) => `${a}${w}\u00A0`);
const head = (size = HEAD): React.CSSProperties => ({fontFamily: IN, fontWeight: 800, fontSize: size, lineHeight: 0.98, letterSpacing: "-0.045em", textWrap: "balance" as any});
const small = (size = CAP, wt = 600): React.CSSProperties => ({fontFamily: IN, fontWeight: wt, fontSize: size, lineHeight: 1.3, letterSpacing: "-0.045em", textWrap: "balance" as any});
const inSafe: React.CSSProperties = {position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, textAlign: "center"};

const curIdx = (t: number) => CAPS.findIndex((c) => t >= c.s && t < c.e);
const phrase = (t: number, n = 3) => {
  const i = curIdx(t); if (i < 0) return null;
  const a = Math.floor(i / n) * n;
  return {words: CAPS.slice(a, a + n), cur: i - a};
};

const geo = (x: number, y: number, w: number, h: number, cx: number, cy: number, s: number): React.CSSProperties =>
  ({position: "absolute", left: x + w / 2 - cx * s, top: y + h / 2 - cy * s, width: W * s, height: H * s});

const Vid: React.FC<{t0: number; x?: number; y?: number; w?: number; h?: number; cx?: number; cy?: number; s?: number; style?: React.CSSProperties}> =
  ({t0, x = 0, y = 0, w = W, h = H, cx = 540, cy = 960, s = 1, style}) => (
    <div style={{position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", ...style}}>
      <OffthreadVideo src={sd("vid.mp4")} startFrom={Math.round(t0 * 30)} muted style={geo(0, 0, w, h, cx, cy, s)} />
    </div>
  );
const Matte: React.FC<{name: string; f: number; g: React.CSSProperties; clip?: React.CSSProperties; filter?: string}> = ({name, f, g, clip, filter}) => (
  <div style={{position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", ...clip}}>
    <Img src={sd(`matte/${name}/${pad3(Math.min(f, 107))}.png`)} style={{...g, filter}} />
  </div>
);

/** Текст появляется без движения — только быстрое проявление. */
const In: React.FC<{f: number; s: number; style?: React.CSSProperties; children: React.ReactNode}> = ({f, s, style, children}) =>
  <div style={{position: "absolute", opacity: ease(f, s, s + 5), ...style}}>{children}</div>;

/** Вишнёвый прямоугольник со сливочным текстом (как упаковка Puff). */
const Tag: React.FC<{f: number; s: number; x: number; y: number; w?: number; align?: "left" | "center"; size?: number; children: React.ReactNode}> = ({f, s, x, y, w, align = "center", size = 44, children}) => (
  <In f={f} s={s} style={{left: x, top: y, width: w, transform: align === "center" && !w ? "translateX(-50%)" : undefined}}>
    <div style={{background: ACC, color: CREAM, padding: `${size * 0.36}px ${size * 0.7}px`, ...small(size, 700), lineHeight: 1.15, textAlign: align, whiteSpace: w ? "normal" : "nowrap"}}>{children}</div>
  </In>
);

/** Субтитры: фраза по 3 слова, маленькие, сливочные, ниже груди. */
const Cap3: React.FC<{t: number; y?: number; color?: string; size?: number; l?: number; r?: number; align?: "center" | "left"}> = ({t, y = CAPY, color = CREAM, size = CAP, l = SAFE.l, r = W - SAFE.r, align = "center"}) => {
  const p = phrase(t); if (!p) return null;
  return <div style={{position: "absolute", left: l, right: r, top: y, textAlign: align, ...small(size, 700), color}}>{nb(p.words.map((w) => w.w).join(" "))}</div>;
};
const Cap1: React.FC<{t: number; y?: number; size?: number}> = ({t, y = CAPY, size = 52}) => {
  const i = curIdx(t); if (i < 0) return null;
  return <div style={{...inSafe, top: y, ...small(size, 600), color: CREAM}}>{CAPS[i].w}</div>;
};

const Card: React.FC<{f: number; s: number; n: string; x: number; y: number; w: number; h: number; rot?: number; z?: number; style?: React.CSSProperties}> = ({f, s, n, x, y, w, h, rot = 0, z, style}) => {
  const k = ease(f, s, s + 10);
  return <Img src={img(n)} style={{position: "absolute", left: x, top: y, width: w, height: h, objectFit: "cover", borderRadius: R, boxShadow: SH, zIndex: z,
    opacity: k, transform: `translateY(${(1 - k) * 20}px) rotate(${rot}deg)`, ...style}} />;
};

/** Отметка ✓ / ✕ для правил типографики. */
const Mark: React.FC<{ok: boolean; x?: number; y?: number}> = ({ok, x = 840, y = 1060}) => (
  <div style={{position: "absolute", left: x, top: y, width: 64, height: 64, borderRadius: "50%", background: ok ? BLUE : ACC, display: "grid", placeItems: "center",
    color: ok ? INK : CREAM, fontFamily: IN, fontWeight: 800, fontSize: 36}}>{ok ? "✓" : "✕"}</div>
);
/** Блок для правил: текст без подложки, ниже лица. */
const Rule: React.FC<{children: React.ReactNode; label?: string}> = ({children, label}) => (
  <div style={{...inSafe, top: 1110, color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", gap: 8}}>
    {label && <div style={{...small(26, 600), color: CREAM}}>{label}</div>}
    {children}
  </div>
);

const Wave: React.FC<{f: number}> = ({f}) => (
  <div style={{position: "absolute", left: 200, right: W - SAFE.r + 130, top: 1150, height: 80, display: "flex", gap: 10, alignItems: "center"}}>
    {Array.from({length: 22}, (_, i) => <div key={i} style={{flex: 1, borderRadius: 4, background: CREAM, opacity: 0.9, height: `${18 + 82 * Math.abs(Math.sin(f / 4 + i * 0.7) * random("w" + i))}%`}} />)}
  </div>
);
const Stripes: React.FC = () => <div style={{position: "absolute", inset: 0, background: `repeating-linear-gradient(90deg, ${ACC} 0 96px, ${BLUE} 96px 192px)`}} />;

const Check: React.FC<{on: number}> = ({on}) => (
  <div style={{flex: "none", width: 58, height: 58, borderRadius: "50%", border: `3px solid ${on > 0 ? ACC : BLUE}`, background: on > 0 ? ACC : "transparent", display: "grid", placeItems: "center",
    color: CREAM, fontFamily: IN, fontWeight: 800, fontSize: 32}}>{on > 0 ? "✓" : ""}</div>
);

/** Кадр b-roll: картинка медленно плывёт, как видео. */
const Broll: React.FC<{n: string; f: number; x?: number; y?: number; w?: number; h?: number; dir?: number; r?: number}> = ({n, f, x = 0, y = 0, w = W, h = H, dir = 1, r = 0}) => (
  <div style={{position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", borderRadius: r}}>
    <Img src={img(n)} style={{position: "absolute", left: -w * 0.05 + dir * w * 0.04 * f / 105, top: -h * 0.05, width: w * 1.1, height: h * 1.1, objectFit: "cover", transform: `scale(${1 + 0.05 * f / 105})`}} />
  </div>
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
        <Broll n="louvre_a" f={f} h={960} />
        <Vid t0={t0} y={960} h={960} cy={1000} s={1} />
        <Cap3 t={t} y={870} />
      </AbsoluteFill>);

    case "R3": return (
      <AbsoluteFill>
        {full}
        <Card f={f} s={4} n="hook_f" x={CX - 190} y={270} w={380} h={290} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "R4": return (
      <AbsoluteFill style={{background: CREAM}}>
        <div style={{position: "absolute", left: SAFE.l, width: SAFE.r - SAFE.l, top: 280}}>
          <div style={{...small(30, 500), color: GREY}}>заметки · хобби</div>
          <div style={{...head(70), color: INK, marginTop: 14}}>{nb("Как научиться разбираться в вине")}</div>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{height: 20, background: "rgba(61,39,34,.12)", borderRadius: 4, marginTop: 24, width: `${[92, 80, 88, 64][i]}%`}} />)}
        </div>
        <Matte name="wine" f={f} g={geo(0, 600, W, 1320, 540, 1040, 1)} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "R5": return (
      <AbsoluteFill style={{background: CREAM}}>
        <In f={f} s={0} style={{...inSafe, top: 262}}><div style={{fontFamily: SCR, fontSize: 104, lineHeight: 1, color: ACC}}>культура</div></In>
        <Vid t0={t0} x={290} y={420} w={500} h={860} cx={480} cy={1000} s={0.62} style={{borderRadius: RV, boxShadow: SH}} />
        {[["louvre_b", 46, 520, 220, 330, 1], ["people_monalisa", 46, 880, 220, 300, -1], ["monalisa", 814, 600, 220, 330, -1], ["louvre_a", 814, 960, 220, 260, 1]].map(([n, x, y, w, h, d], i) =>
          <div key={i} style={{opacity: ease(f, 6 + i * 4, 16 + i * 4)}}><Broll n={n as string} f={f} x={x as number} y={y as number} w={w as number} h={h as number} dir={d as number} r={R} /></div>)}
        <Cap3 t={t} y={1300} color={INK} />
      </AbsoluteFill>);

    case "R6": {
      /* Влог: ты говоришь, а в кадре другие видео. */
      const b = f >= 28 && f < 54 ? "louvre_b" : f >= 54 && f < 80 ? "people_monalisa" : null;
      return (
        <AbsoluteFill>
          {full}
          {b && <Broll n={b} f={f - (b === "louvre_b" ? 28 : 54)} dir={b === "louvre_b" ? 1 : -1} />}
          <Cap3 t={t} />
        </AbsoluteFill>);
    }

    /* ---------- Хуки и обложки ---------- */
    case "X1": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{left: 160, width: 760, top: 270}}>
          <div style={{background: ACC, color: CREAM, textAlign: "center", padding: "28px 40px 32px"}}>
            <div style={head(92)}>5 нишевых хобби</div>
            <div style={{fontFamily: SCR, fontSize: 72, lineHeight: 1, marginTop: 10}}>после которых станешь умнее</div>
          </div>
        </In>
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "X7": return (
      /* Обложка «рукописная»: большое слово на груди, маленькая строка, фото по углам. */
      <AbsoluteFill>
        {full}
        <Card f={f} s={0} n="hook_a" x={60} y={270} w={270} h={250} />
        <In f={f} s={4} style={{left: 200, top: 470, width: 300}}>
          <div style={{background: "#fff", padding: "22px 10px", textAlign: "center", fontFamily: SCR, fontSize: 46, color: INK, boxShadow: SH}}>Beauty and Brains</div>
        </In>
        <Card f={f} s={8} n="hook_d" x={780} y={290} w={240} h={300} />
        <In f={f} s={10} style={{left: 0, width: W, textAlign: "center", top: 1060}}><div style={{fontFamily: SCR, fontSize: 200, lineHeight: 1, color: CREAM}}>Умные хобби</div></In>
        <In f={f} s={14} style={{...inSafe, top: 1270}}><div style={{...small(38, 500), color: "#fff"}}>{nb("5 хобби, после которых станешь эрудированнее")}</div></In>
      </AbsoluteFill>);

    case "X8": return (
      /* Обложка «стопка слов»: крупно, плотно, слева, со звёздочками. */
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{left: 110, top: 1050}}>
          <div style={{...head(132), lineHeight: 0.86, color: CREAM, textWrap: "nowrap" as any}}>как стать<br />умнее<br />в 2027</div>
        </In>
        <In f={f} s={0} style={{left: 96, top: 960}}><div style={{fontSize: 80, lineHeight: 1, color: CREAM}}>★</div></In>
        <In f={f} s={0} style={{left: 640, top: 1280}}><div style={{fontSize: 80, lineHeight: 1, color: CREAM}}>★</div></In>
        <In f={f} s={12} style={{left: 116, top: 1396}}><div style={{...small(36, 500), color: "#fff"}}>5 нишевых хобби</div></In>
      </AbsoluteFill>);

    case "X2": {
      const ns = ["louvre_a", "hook_a", "monalisa", "hook_c", "hook_d", "people_monalisa", "hook_b", "louvre_b", "chest"];
      const out = ease(f, 46, 52);
      return (
        <AbsoluteFill>
          {full}
          {f >= 50 && <Cap3 t={t} />}
          <div style={{position: "absolute", inset: 0, background: ACC, opacity: 1 - out}}>
            <In f={f} s={0} style={{...inSafe, top: 380}}><div style={{...head(64), color: CREAM}}>{nb("и знает очень много интересного")}</div></In>
            {ns.map((n, i) => <Card key={n} f={f} s={6 + i * 3} n={n} x={150 + (i % 3) * 268} y={560 + Math.floor(i / 3) * 268} w={250} h={250} />)}
          </div>
        </AbsoluteFill>);
    }
    case "X3": {
      const txt = "2. ПАРФЮМЕРИЯ"; const n = Math.max(0, Math.min(txt.length, Math.floor((f - 2) / 2)));
      const cursor = Math.floor(f / 8) % 2 === 0 || n < txt.length;
      return (
        <AbsoluteFill>
          {full}
          <div style={{position: "absolute", left: 90, top: 1120, ...head(84), color: CREAM, whiteSpace: "nowrap"}}>
            {txt.slice(0, n)}<span style={{display: "inline-block", width: 6, height: 76, marginLeft: 6, background: CREAM, opacity: cursor ? 1 : 0, verticalAlign: "-6px"}} />
          </div>
          {f > 32 && <Cap3 t={t} />}
        </AbsoluteFill>);
    }
    case "X4": {
      const FZ = 21, FL = 30;
      const inFz = f >= FZ && f < FZ + FL;
      const tt = f < FZ ? t : f < FZ + FL ? t0 + FZ / 30 : t0 + (f - FL) / 30;
      const z = inFz ? 1 + 0.06 * ease(f, FZ, FZ + 6) : 1;
      return (
        <AbsoluteFill>
          <Sequence durationInFrames={FZ}><Vid t0={t0} /></Sequence>
          <Sequence from={FZ} durationInFrames={FL}><Freeze frame={0}><div style={{position: "absolute", inset: 0, transform: `scale(${z})`, transformOrigin: "50% 30%"}}><Vid t0={t0 + FZ / 30} /></div></Freeze></Sequence>
          <Sequence from={FZ + FL}><Vid t0={t0 + FZ / 30} /></Sequence>
          {inFz && <Tag f={f} s={FZ + 1} x={CX} y={290} size={48}>стоп. он врёт?</Tag>}
          <Cap3 t={tt} />
        </AbsoluteFill>);
    }
    case "X5": {
      const rev = f >= 50;
      const opt = (txt: string, right: boolean, y: number, s: number) => (
        <In f={f} s={s} style={{left: SAFE.l + 10, top: y}}>
          <div style={{...small(46, 700), color: CREAM, opacity: rev && !right ? 0.4 : 1}}>{txt}{rev && right ? "  ✓" : ""}</div>
        </In>);
      return (
        <AbsoluteFill>
          {full}
          <Tag f={f} s={0} x={CX} y={276} size={48}>{nb("Кивок в Болгарии — это?")}</Tag>
          {opt("А · «да»", false, 1200, 6)}
          {opt("Б · «нет»", true, 1270, 10)}
        </AbsoluteFill>);
    }
    case "X6": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={4} style={{left: SAFE.l + 10, top: 1180, display: "flex", gap: 20}}>
          <div style={{width: 5, background: CREAM}} />
          <div>
            <div style={{...head(60), color: CREAM}}>Влада</div>
            <div style={{...small(32, 500), color: "#fff", marginTop: 4}}>студентка и фаундер</div>
          </div>
        </In>
      </AbsoluteFill>);

    /* ---------- Субтитры ---------- */
    case "C1": return <AbsoluteFill>{full}<Cap3 t={t} /></AbsoluteFill>;
    case "C2": return <AbsoluteFill>{full}<Cap1 t={t} /></AbsoluteFill>;
    case "C9": return <AbsoluteFill>{full}<Cap3 t={t} y={1190} l={SAFE.l} r={W - 470} align="left" size={44} /></AbsoluteFill>;

    case "C3": {
      const p = phrase(t); if (!p) return <AbsoluteFill>{full}</AbsoluteFill>;
      let ki = 0; p.words.forEach((w, i) => { if (w.w.length > p.words[ki].w.length) ki = i; });
      const key = p.words[ki]; const rest = p.words.filter((_, i) => i !== ki);
      const ksize = Math.min(118, (SAFE.r - SAFE.l) / (key.w.length * 0.7));
      return (
        <AbsoluteFill>
          {full}
          <div style={{...inSafe, top: 1180, color: CREAM, textTransform: "uppercase"}}>
            <div style={{...small(34, 700)}}>{rest.map((w, i) => <span key={i} style={{opacity: t >= w.s ? 1 : 0, margin: "0 6px"}}>{w.w}</span>)}</div>
            <div style={{...head(ksize), opacity: t >= key.s ? 1 : 0}}>{key.w}</div>
          </div>
        </AbsoluteFill>);
    }
    case "C4": {
      const p = phrase(t);
      return (
        <AbsoluteFill>
          {full}
          {p && <div style={{...inSafe, top: CAPY, ...small(46, 700)}}>
            {p.words.map((w, j) => <span key={j} style={{color: j === p.cur ? CREAM : "rgba(255,255,255,.55)", margin: "0 6px"}}>{w.w.replace(" ", "\u00A0")}</span>)}
          </div>}
        </AbsoluteFill>);
    }
    case "C5": {
      const slots = [[240, 560], [850, 720], [230, 1140], [850, 1200], [300, 1320], [790, 1340]];
      const i0 = CAPS.findIndex((c) => c.e > t0); const ci = curIdx(t);
      return (
        <AbsoluteFill>
          {full}
          {ci >= 0 && [ci - 1, ci].filter((i) => i >= i0).map((i) => {
            const [x0, y] = slots[(i - i0) % slots.length]; const hw = CAPS[i].w.length * 0.3 * 50; const x = Math.max(SAFE.l + hw, Math.min(SAFE.r - hw, x0));
            return <div key={i} style={{position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...small(50, 600), color: CREAM, opacity: i === ci ? 1 : 0.45, whiteSpace: "nowrap"}}>{CAPS[i].w}</div>;
          })}
        </AbsoluteFill>);
    }
    case "C6": {
      const p = phrase(t, 6);
      return (
        <AbsoluteFill>
          {full}
          {p && <div style={{position: "absolute", left: 90, top: 290, width: 620, ...small(44, 600), lineHeight: 1.25}}>
            {p.words.map((w, j) => <span key={j} style={{color: t >= w.s ? INK : "rgba(61,39,34,.38)"}}>{w.w.replace(" ", "\u00A0")} </span>)}
          </div>}
        </AbsoluteFill>);
    }
    case "C7": {
      const CUP = {x: 600, y: 290, w: 320}; const k = CUP.w / 671; const X = CUP.x + 314 * k, Y = CUP.y + 273 * k;
      const c = CAPS[curIdx(t)];
      const since = c ? (t - c.s) * 30 : 99;
      const drop = interpolate(since, [0, 7], [-150, 0], {...clampI, easing: Easing.in(Easing.quad)});
      const size = c ? Math.min(42, 210 / (c.w.length * 0.6)) : 42;
      return (
        <AbsoluteFill>
          {full}
          <Img src={sd("cup.png")} style={{position: "absolute", left: CUP.x, top: CUP.y, width: CUP.w, filter: "drop-shadow(0 10px 18px rgba(0,0,0,.3))"}} />
          {c && <div style={{position: "absolute", left: X - 150, width: 300, top: Y - size * 0.6 + drop, textAlign: "center", ...small(size, 700), color: CREAM,
            opacity: interpolate(since, [0, 3], [0, 1], clampI)}}>{c.w}</div>}
        </AbsoluteFill>);
    }
    case "C8": {
      const NB = {x: 600, y: 300, w: 310}; const cx = NB.x + NB.w * 0.47, cy = NB.y + NB.w * (481 / 600) * 0.5;
      const c = CAPS[curIdx(t)]; const size = c ? Math.min(36, 220 / (c.w.length * 0.58)) : 36;
      return (
        <AbsoluteFill>
          {full}
          <Img src={sd("notebook.png")} style={{position: "absolute", left: NB.x, top: NB.y, width: NB.w, filter: "drop-shadow(0 8px 14px rgba(0,0,0,.25))"}} />
          {c && <div style={{position: "absolute", left: cx - 150, width: 300, top: cy - size * 0.62, textAlign: "center", fontFamily: IN, fontWeight: 500, fontSize: size, letterSpacing: "-0.02em", color: INK, whiteSpace: "nowrap"}}>{c.w}</div>}
        </AbsoluteFill>);
    }

    /* ---------- Графика-объяснялки ---------- */
    case "G1": {
      const A = 22, B = 80; const k = ease(f, A, A + 4) * (1 - ease(f, B, B + 4));
      const rows = [["поза", 32], ["мимика", 46], ["сверять со словами", 60]] as const;
      return (
        <AbsoluteFill>
          {full}
          <Cap3 t={t} />
          {k > 0 && <div style={{position: "absolute", inset: 0, background: CREAM, opacity: k}}>
            <div style={{...inSafe, top: 560, ...small(40, 700), color: GREY}}>что замечать</div>
            <div style={{position: "absolute", left: 170, width: 740, top: 640, background: "#fff", borderRadius: 10, boxShadow: "0 20px 50px rgba(61,39,34,.12)", padding: "20px 40px"}}>
              {rows.map(([txt, s], i) => <div key={i} style={{display: "flex", gap: 26, alignItems: "center", padding: "24px 0", borderTop: i ? "2px solid #F3E7CF" : "none"}}>
                <Check on={ease(f, s, s + 4)} /><span style={{...small(50, 600), color: INK}}>{txt}</span></div>)}
            </div>
          </div>}
        </AbsoluteFill>);
    }
    case "G2": {
      const ns = ["louvre_a", "monalisa", "louvre_b", "people_monalisa", "chest", "newspapers"];
      const appear = ease(f, 0, 12);
      return (
        <AbsoluteFill>
          {full}
          {ns.map((n, i) => {
            const a = (i * 60 + f * 1.6) * Math.PI / 180; const d = (Math.cos(a) + 1) / 2;
            const x = 540 + 330 * Math.sin(a), y = 430 - 30 * Math.cos(a), sc = 0.6 + 0.4 * d;
            return <Img key={n} src={img(n)} style={{position: "absolute", left: x - 100, top: y - 130, width: 200, height: 260, objectFit: "cover", borderRadius: R, boxShadow: SH,
              transform: `scale(${sc})`, zIndex: Math.round(d * 100), opacity: appear * (0.45 + 0.55 * d)}} />;
          })}
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "G3": {
      const d = ease(f, 8, 66); const pin = ease(f, 66, 72);
      return (
        <AbsoluteFill>
          {full}
          <In f={f} s={0} style={{left: 150, top: 268, width: 780, height: 340}}>
            <div style={{width: 780, height: 340, borderRadius: 10, overflow: "hidden", boxShadow: SH, background: BLUE, position: "relative"}}>
              <svg width={780} height={340} style={{position: "absolute", inset: 0}}>
                <path d="M -20 280 C 160 220, 260 310, 420 240 S 700 180, 800 220" stroke="#A8C0DC" strokeWidth={30} fill="none" />
                {["M 0 90 L 780 130", "M 0 190 L 780 170", "M 150 0 L 200 340", "M 400 0 L 370 340", "M 610 0 L 640 340", "M 0 320 L 780 305"].map((p, i) =>
                  <path key={i} d={p} stroke="#fff" strokeWidth={i < 2 ? 12 : 8} fill="none" />)}
                <path d="M 120 80 C 220 150, 330 110, 420 165 S 560 240, 640 175" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} />
                <circle cx={120} cy={80} r={11} fill={INK} />
                <g transform={`translate(640 175) scale(${pin})`}><circle r={20} fill={ACC} /><circle r={7} fill="#fff" /></g>
              </svg>
              <div style={{position: "absolute", left: 640, top: 122, transform: "translate(-50%,-50%)", opacity: pin, background: ACC, color: CREAM, ...small(28, 700), padding: "4px 14px"}}>Болгария</div>
            </div>
          </In>
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "G4": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{left: SAFE.l, top: 270}}>
          <div style={{background: ACC, color: CREAM, padding: "22px 36px 26px"}}>
            <div style={{...small(28, 600), opacity: 0.85}}>04 / 05</div>
            <div style={head(128)}>ВИНО</div>
            <div style={{height: 3, width: 300, background: CREAM, margin: "10px 0 12px"}} />
            <div style={{fontFamily: SCR, fontSize: 68, lineHeight: 1}}>не просто пить</div>
          </div>
        </In>
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "G5": {
      const msg = (y: number, txt: string, me: boolean, s: number) => f >= s && (
        <div style={{position: "absolute", top: y, [me ? "right" : "left"]: 26, maxWidth: 420, background: me ? ACC : BLUE, color: me ? CREAM : INK, borderRadius: 18, padding: "12px 20px",
          ...small(31, 500), lineHeight: 1.25, opacity: ease(f, s, s + 4)}}>{nb(txt)}</div>);
      return (
        <AbsoluteFill>
          {full}
          <In f={f} s={2} style={{left: 200, top: 266, width: 680, height: 370}}>
            <div style={{width: 680, height: 370, background: "#fff", borderRadius: 16, boxShadow: SH, overflow: "hidden", position: "relative"}}>
              <div style={{height: 70, borderBottom: "2px solid #F3E7CF", ...small(30, 700), color: INK, display: "grid", placeItems: "center"}}>Аня</div>
              {msg(88, "что взять к пасте?", false, 12)}
              {msg(170, "красное сухое, идеально", true, 40)}
              {msg(262, "ты что, сомелье?", false, 70)}
            </div>
          </In>
          <Cap3 t={t} />
        </AbsoluteFill>);
    }
    case "G6": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={8} style={{left: 130, top: 290, width: 760}}>
          <div style={{background: CREAM, borderRadius: 10, boxShadow: SH, padding: "24px 28px", display: "flex", gap: 22, alignItems: "flex-start"}}>
            <div style={{flex: "none", width: 68, height: 68, borderRadius: "50%", background: ACC, color: CREAM, display: "grid", placeItems: "center", ...small(32, 700)}}>А</div>
            <div style={{flex: 1}}>
              <div style={{...small(28, 700), color: INK}}>anya_reads <span style={{color: GREY, fontWeight: 500}}>· 2 мин</span></div>
              <div style={{...small(38, 500), color: INK, lineHeight: 1.25, marginTop: 4}}>{nb("а я как раз играю в шахматы")}</div>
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
          <In f={f} s={4} style={{left: 580, top: 330}}><div style={{fontFamily: SCR, fontSize: 104, lineHeight: 1, color: ACC}}>мимика</div></In>
          <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
            <path d="M 790 470 C 790 560, 760 640, 700 700" stroke={ACC} strokeWidth={6} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} />
            {d > 0.97 && <path d="M 700 700 l 6 -42 M 700 700 l 40 -14" stroke={ACC} strokeWidth={6} strokeLinecap="round" fill="none" />}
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
            <div style={{background: ACC, padding: "14px 40px 20px", textAlign: "center", color: CREAM}}>
              <div style={{...small(24, 600), opacity: 0.85}}>01 / 05</div>
              <div style={{fontFamily: SCR, fontSize: 88, lineHeight: 1}}>Культура</div>
            </div>
          </In>
          <Vid t0={t0} x={F.x} y={F.y} w={F.w} h={F.h} cx={cx} cy={cy} s={s} style={{borderRadius: RV, boxShadow: "0 24px 60px rgba(40,30,20,.25)"}} />
          <Matte name="cult" f={f} g={geo(F.x, F.y, F.w, F.h, cx, cy, s)} clip={{height: F.y + 40}} />
          <Cap1 t={t} y={1270} size={48} />
        </AbsoluteFill>);
    }
    case "V2": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{...inSafe, top: 262}}><div style={{fontFamily: SCR, fontSize: 66, lineHeight: 1, color: INK}}>третье хобби</div></In>
        <In f={f} s={2} style={{left: 0, width: W, textAlign: "center", top: 328}}><div style={{...head(150), color: ACC}}>шахматы</div></In>
        <Matte name="chess" f={f} g={geo(0, 0, W, H, 540, 960, 1)} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "V3": {
      /* Карточки веером по бокам головы — центр пустой, чтобы ничего не пряталось. */
      const cards = [["louvre_a", 40, 520, -10], ["hook_a", 150, 330, -5], ["monalisa", 700, 330, 5], ["hook_d", 810, 520, 10]] as const;
      return (
        <AbsoluteFill>
          {full}
          {cards.map(([n, x, y, rot], i) => <Card key={n} f={f} s={i * 4} n={n} x={x} y={y} w={230} h={290} rot={rot} />)}
          <Matte name="intro" f={f} g={geo(0, 0, W, H, 540, 960, 1)} />
          <In f={f} s={14} style={{...inSafe, top: 1150}}><div style={{...head(96), color: CREAM}}>5 нишевых хобби</div></In>
        </AbsoluteFill>);
    }
    case "V4": return (
      <AbsoluteFill>
        {full}
        <In f={f} s={0} style={{left: 0, width: W, textAlign: "center", top: 150}}><div style={{...head(560), color: ACC, lineHeight: 1}}>5</div></In>
        <Matte name="five" f={f} g={geo(0, 0, W, H, 540, 960, 1)} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    case "V5": {
      const o = 6;
      const outline = [[o, 0], [-o, 0], [0, o], [0, -o], [o * 0.7, o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, -o * 0.7]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 #fff)`).join(" ") + " drop-shadow(0 18px 30px rgba(0,0,0,.18))";
      const rows = [["верх", "бергамот", 8], ["сердце", "роза", 18], ["база", "ваниль", 28]] as const;
      return (
        <AbsoluteFill style={{background: BLUE}}>
          <div style={{position: "absolute", left: 150, top: 280, width: 780, background: CREAM, borderRadius: 10, boxShadow: "0 20px 50px rgba(61,39,34,.14)", padding: "26px 40px"}}>
            <div style={{...small(30, 700), color: GREY, marginBottom: 6}}>пирамида аромата</div>
            {rows.map(([a, b, s]) => <div key={a} style={{display: "flex", justifyContent: "space-between", ...small(44, 600), color: INK, padding: "8px 0", opacity: ease(f, s, s + 5)}}>
              <span style={{color: GREY, fontWeight: 500}}>{a}</span><span>{b}</span></div>)}
          </div>
          <Matte name="parf" f={f} g={geo(0, 0, W, H, 470, 860, 0.92)} filter={outline} />
          <Cap3 t={t} />
        </AbsoluteFill>);
    }

    /* ---------- Движение ---------- */
    case "D1": {
      const z = interpolate(f, [30, 34, 70, 74], [1, 1.25, 1.25, 1], clampI);
      return <AbsoluteFill><Vid t0={t0} s={z} cy={960 - (z - 1) / 0.25 * 140} /><Cap3 t={t} /></AbsoluteFill>;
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
          {f >= T + 2 && <Tag f={f} s={T + 2} x={SAFE.l} y={276} align="left" size={34}>05 / 05 · язык тела</Tag>}
          <Cap3 t={tt} />
        </AbsoluteFill>);
    }
    case "D4": return <AbsoluteFill><Vid t0={t0} s={1 + 0.07 * f / 105} cy={960 - 60 * f / 105} /><Cap3 t={t} /></AbsoluteFill>;

    /* ---------- Финал ---------- */
    case "F1": return (
      <AbsoluteFill>
        {full}
        {f < 40 ? <Cap3 t={t} /> : <Tag f={f} s={40} x={CX} y={1230} size={40}>Хочешь вторую часть? Пиши в комментах</Tag>}
      </AbsoluteFill>);

    case "F2": {
      const E = 64; const k = ease(f, E, E + 10);
      return (
        <AbsoluteFill style={{background: "#000"}}>
          <div style={{position: "absolute", inset: 0, filter: `blur(${26 * k}px)`, transform: `scale(${1 + 0.06 * k})`}}>{full}</div>
          <div style={{position: "absolute", inset: 0, background: `rgba(142,24,37,${0.6 * k})`}} />
          {f < E && <Cap3 t={t} />}
          <div style={{position: "absolute", left: 0, width: W, top: 700, textAlign: "center", opacity: k}}>
            <svg width={150} height={150} viewBox="0 0 100 100"><rect x={8} y={8} width={84} height={84} rx={26} stroke={CREAM} strokeWidth={7} fill="none" /><circle cx={50} cy={50} r={19} stroke={CREAM} strokeWidth={7} fill="none" /><circle cx={73} cy={27} r={5} fill={CREAM} /></svg>
            <div style={{...head(60), color: CREAM, marginTop: 30}}>@твой_ник</div>
            <div style={{...small(34, 500), color: CREAM, opacity: 0.85, marginTop: 14}}>{nb("подпишись, тут про хобби и мозги")}</div>
          </div>
        </AbsoluteFill>);
    }

    /* ---------- Звук ---------- */
    case "S1": return (
      <AbsoluteFill>
        {full}
        <Tag f={f} s={0} x={CX} y={290} size={40}>{ok ? "после обработки" : "сырой звук"}</Tag>
        <Wave f={f} />
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "S2": return (
      <AbsoluteFill>
        {full}
        <Card f={f} s={6} n="louvre_a" x={80} y={300} w={300} h={220} rot={-3} />
        <Card f={f} s={36} n="monalisa" x={720} y={320} w={230} h={290} rot={3} />
        <Card f={f} s={66} n="people_monalisa" x={60} y={1060} w={250} h={190} rot={2} />
        <Cap3 t={t} />
      </AbsoluteFill>);
    case "S3": return (
      <AbsoluteFill>
        {full}
        <Tag f={f} s={0} x={CX} y={290} size={38}>♪ фоновая музыка −25 дБ</Tag>
        <Wave f={f} />
        <Cap3 t={t} />
      </AbsoluteFill>);

    /* ---------- Типографика: ✕ в первой половине, ✓ во второй ---------- */
    case "T1": return (
      <AbsoluteFill>
        {full}
        {!ok ? <Rule label="вечные шрифты">
            <div style={{...head(60), lineHeight: 1.05}}>Manrope</div>
            <div style={{fontFamily: COND, fontWeight: 600, fontSize: 58, lineHeight: 1.05, letterSpacing: "-0.02em"}}>Roboto Condensed</div>
            <div style={{fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, fontSize: 56, lineHeight: 1.05, letterSpacing: "-0.03em"}}>Helvetica</div>
          </Rule> :
          <Rule label="акцентный шрифт"><div style={{fontFamily: SCR, fontSize: 130, lineHeight: 1, color: CREAM}}>акцент</div><div style={{...small(32)}}>одно слово, не весь текст</div></Rule>}
      </AbsoluteFill>);
    case "T2": return (
      <AbsoluteFill>
        {full}
        <Rule><div style={ok ? head(HEAD * 0.82) : small(46, 700)}>заголовок</div><div style={small(ok ? 40 : 46)}>основные субтитры</div></Rule>
        <Mark ok={ok} />
      </AbsoluteFill>);
    case "T3": return (
      <AbsoluteFill>
        {full}
        <Rule>
          <div style={{...head(74), lineHeight: ok ? 0.98 : 1.45}}>цепляющий<br />заголовок</div>
          <div style={{...small(28), lineHeight: ok ? 1.4 : 1.0, maxWidth: 560}}>{nb("хорошая типографика помогает досмотреть ролик до конца")}</div>
        </Rule>
        <Mark ok={ok} />
      </AbsoluteFill>);
    case "T4": return (
      <AbsoluteFill>
        {full}
        <Rule><div style={{...head(110), letterSpacing: ok ? "-0.045em" : "0.12em"}}>хобби</div></Rule>
        <Mark ok={ok} />
      </AbsoluteFill>);
    case "T5": return (
      <AbsoluteFill>
        {full}
        <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
          <defs><mask id="safe"><rect width={W} height={H} fill="#fff" /><rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={SAFE.b - SAFE.t} rx={20} fill="#000" /></mask></defs>
          <rect width={W} height={H} fill="rgba(142,24,37,.55)" mask="url(#safe)" />
          <rect x={SAFE.l} y={SAFE.t} width={SAFE.r - SAFE.l} height={SAFE.b - SAFE.t} rx={20} fill="none" stroke={CREAM} strokeWidth={4} strokeDasharray="18 14" />
        </svg>
        <div style={{...inSafe, top: 290, ...head(90), color: ACC}}>заголовок</div>
        <div style={{...inSafe, top: CAPY, ...small(CAP), color: CREAM}}>субтитры тут</div>
        <div style={{position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", ...small(44, 700), color: CREAM}}>сюда не залезаем</div>
      </AbsoluteFill>);
    case "T6": return (
      <AbsoluteFill>
        {full}
        <Rule><div style={{...small(44, 700), whiteSpace: "pre"}}>{ok ? "учишься различать ноты\nи понимать, почему духи" : "учишься различать ноты и\nпонимать, почему духи"}</div></Rule>
        <Mark ok={ok} />
      </AbsoluteFill>);
    case "T7": return (
      <AbsoluteFill>
        {full}
        <Rule><div style={{...small(40, 700), whiteSpace: "pre"}}>{ok ? "хобби, после которых\nты станешь умнее" : "хобби, после которых ты станешь\nумнее"}</div></Rule>
        <Mark ok={ok} />
      </AbsoluteFill>);
  }
  return <AbsoluteFill>{full}</AbsoluteFill>;
};

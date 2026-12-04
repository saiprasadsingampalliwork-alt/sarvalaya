"use client";

import type { ReactNode } from "react";
import { useInView } from "@/components/motion/use-in-view";
import { cn } from "@/lib/cn";
import { idolTrace } from "./idol-trace";

/**
 * Line sketches for the moments of the story, drawn in the chapter's ink colour (currentColor),
 * like a pen drawing: a main line for shapes and a finer one for detail and texture.
 * Every stroke has pathLength="1", so CSS can draw them in from start to end (see .sketch in
 * globals.css): they draw themselves the first time the sketch scrolls into view.
 */
export type SketchName =
  | "shop"
  | "utensils"
  | "city"
  | "counter"
  | "lamps"
  | "idol"
  | "thali"
  | "shelves"
  | "building"
  | "interior"
  | "online"
  | "delivery";

export function Sketch({ name, label, className }: { name: SketchName; label: string; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>("0px 0px -10% 0px");
  return (
    <div ref={ref} className={cn("sketch", className)} data-drawn={inView ? "true" : undefined}>
      <svg viewBox="0 0 320 240" role="img" aria-label={label} className="size-full" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {drawings[name]}
      </svg>
    </div>
  );
}

// ---- Drawing helpers. Each returns path data, so a whole pattern is one stroke. ----

// A stroke. `thin` is the fine pen for detail and texture.
const P = ({ d, thin = false }: { d: string; thin?: boolean }) => (
  <path d={d} pathLength={1} strokeWidth={thin ? 1.2 : undefined} opacity={thin ? 0.85 : undefined} />
);

const Words = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} textAnchor="middle" fill="currentColor" stroke="none" className="sketch-words font-serif" letterSpacing="1.5">
    {children}
  </text>
);

const steps = (from: number, to: number, by: number) => {
  const out: number[] = [];
  for (let v = from; v <= to + 0.001; v += by) out.push(Math.round(v * 10) / 10);
  return out;
};

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
const dot = (x: number, y: number) => circle(x, y, 0.9);

// A scalloped edge under an awning, from x1 to x2 at height y.
const scallops = (x1: number, x2: number, y: number, width = 22, depth = 10) => {
  let d = `M${x1} ${y}`;
  for (let x = x1; x < x2 - 1; x += width) d += ` q${Math.min(width, x2 - x) / 2} ${depth} ${Math.min(width, x2 - x)} 0`;
  return d;
};

// A toran: a sagging string with little mango leaves hanging from it.
const toran = (x1: number, x2: number, y: number, sag = 8, leaves = 7) => {
  let d = `M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`;
  for (let i = 1; i <= leaves; i++) {
    const t = i / (leaves + 1);
    const x = x1 + (x2 - x1) * t;
    const ly = y + sag * 2 * 2 * t * (1 - t);
    d += ` M${x - 2.5} ${ly} q2.5 9 0 9 q-2.5 0 0 -9 M${x + 2.5} ${ly} l-2.5 9 l-2.5 -9`;
  }
  return d;
};

// A small flower: a centre and five petals.
const flower = (cx: number, cy: number, r = 4) =>
  [circle(cx, cy, r * 0.45), ...[0, 72, 144, 216, 288].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return circle(Math.round((cx + Math.cos(a) * r) * 10) / 10, Math.round((cy + Math.sin(a) * r) * 10) / 10, r * 0.55);
  })].join(" ");

// Dots spaced around an ellipse (an engraved rim).
const rimDots = (cx: number, cy: number, rx: number, ry: number, count: number) =>
  steps(0, count - 1, 1)
    .map((i) => {
      const a = (i / count) * Math.PI * 2;
      return dot(Math.round((cx + Math.cos(a) * rx) * 10) / 10, Math.round((cy + Math.sin(a) * ry) * 10) / 10);
    })
    .join(" ");

// A flame with short lines of glow around it, centred at (x, y) for the flame's base.
const flame = (x: number, y: number, h = 18) => `M${x} ${y - h} q${-h * 0.45} ${h * 0.6} 0 ${h} q${h * 0.45} ${-h * 0.4} 0 ${-h} Z M${x} ${y - h * 0.45} v${h * 0.3}`;
const glow = (x: number, y: number, r = 16) =>
  [-150, -120, -90, -60, -30]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      const x1 = Math.round((x + Math.cos(a) * r) * 10) / 10;
      const y1 = Math.round((y + Math.sin(a) * r) * 10) / 10;
      const x2 = Math.round((x + Math.cos(a) * (r + 6)) * 10) / 10;
      const y2 = Math.round((y + Math.sin(a) * (r + 6)) * 10) / 10;
      return `M${x1} ${y1} L${x2} ${y2}`;
    })
    .join(" ");

// A small diya bowl with its flame.
const diya = (x: number, y: number, w = 24) => `M${x - w / 2} ${y} q${w / 2} ${w * 0.42} ${w} 0 Z ${flame(x, y - 2, w * 0.55)}`;

const drawings: Record<SketchName, ReactNode> = {
  // 1977: the first Rathod Sons store, with kitchen utensils in its windows.
  shop: (
    <>
      <P d="M14 222 H306" />
      <P thin d="M28 229 h22 M66 229 h34 M150 229 h22 M214 229 h40 M270 229 h16" />
      {/* Building, cornice and its little brackets. */}
      <P d="M50 222 V84 H270 V222" />
      <P d="M44 84 H276" />
      <P thin d={steps(54, 266, 12).map((x) => `M${x} 84 v4`).join(" ")} />
      {/* Sign board with ornaments. */}
      <P d="M96 50 H224 V76 H96 Z" />
      <P thin d="M100 54 H220 V72 H100 Z M86 63 l5 -5 l5 5 l-5 5 Z M224 63 l5 -5 l5 5 l-5 5 Z M120 50 V44 M200 50 V44" />
      <Words x={160} y={67} size={11}>RATHOD SONS</Words>
      {/* Striped awning, shaded in alternate stripes, with a scalloped edge. */}
      <P d="M40 90 H280 L268 116 H52 Z" />
      <P d={scallops(52, 268, 116, 21.6)} />
      <P d="M96 90 L94 116 M140 90 L139 116 M180 90 L181 116 M224 90 L226 116" />
      <P thin d="M106 92 L104 114 M114 92 L113 114 M122 92 L121 114 M130 92 L130 114 M190 92 L191 114 M198 92 L199 114 M206 92 L207 114 M214 92 L215 114" />
      {/* Toran over the door. */}
      <P thin d={toran(136, 184, 124, 4, 5)} />
      {/* Panelled door, step and a tulsi pot. */}
      <P d="M140 222 V138 H180 V222" />
      <P thin d="M160 138 V218 M144 146 H156 V176 H144 Z M164 146 H176 V176 H164 Z M144 184 H156 V214 H144 Z M164 184 H176 V214 H164 Z" />
      <P d="M134 222 V218 H186 V222" />
      <P d="M196 222 l-3 -14 h22 l-3 14 Z" />
      <P thin d="M204 208 q-6 -10 -2 -20 M204 208 q6 -12 2 -22 M204 200 q-8 -2 -10 -9 M204 196 q8 -2 10 -9 M204 190 q-6 -3 -6 -8" />
      {/* Brick texture along the base. */}
      <P thin d="M50 206 H62 M126 206 H140 M50 214 H140 M180 214 H270 M216 206 H270 M58 206 v8 M90 214 v8 M120 214 v8 M234 206 v8 M250 214 v8" />
      {/* Left window: a shelf of plates and a row of lotas. */}
      <P d="M62 132 H126 V196 H62 Z" />
      <P d="M58 196 H130" />
      <P thin d={scallops(62, 126, 132, 8, 4)} />
      <P thin d="M66 154 H122 M72 154 v-8 q6 -3 12 0 v8 M88 154 v-10 q6 -3 12 0 v10 M104 154 v-7 q5 -2 10 0 v7" />
      <P d="M70 194 c-8 -6 -8 -18 2 -22 v-6 h10 v6 c10 4 10 16 2 22 Z M68 166 h16" />
      <P d="M94 194 c-10 -8 -10 -24 2 -30 v-8 h12 v8 c12 6 12 22 2 30 Z M92 156 h20" />
      <P d="M118 194 c-6 -5 -6 -14 1 -17 v-4 h6 v4 c7 3 7 12 1 17" />
      <P thin d="M74 184 q8 3 16 0 M98 182 q10 3 20 0" />
      {/* Right window: tumblers on a shelf and a kadai below. */}
      <P d="M194 132 H258 V196 H194 Z" />
      <P d="M190 196 H262" />
      <P thin d={scallops(194, 258, 132, 8, 4)} />
      <P thin d="M194 160 H258" />
      <P d="M202 160 l2 -14 h10 l2 14 M222 160 l2 -14 h10 l2 14 M242 160 l1 -10 h8 l1 10" />
      <P d="M204 184 q22 16 44 0 Z" />
      <P thin d="M200 184 q-3 -5 4 -5 M252 184 q3 -5 -4 -5 M212 188 q14 6 28 0" />
    </>
  ),

  // 1977 to now: the business grows into several stores across Visakhapatnam, by the sea.
  city: (
    <>
      {/* Sky: sun, clouds, birds. */}
      <P d={circle(268, 40, 13)} />
      <P thin d="M268 20 v-6 M268 60 v6 M248 40 h-6 M288 40 h6 M254 26 l-4 -4 M282 26 l4 -4 M254 54 l-4 4 M282 54 l4 4" />
      <P thin d="M30 52 q2 -10 14 -8 q6 -10 18 -2 q12 -2 12 10 Z M184 34 q2 -7 10 -6 q5 -7 13 -1 q8 -1 8 7 Z" />
      <P thin d="M112 34 q5 -5 10 0 q5 -5 10 0 M140 48 q4 -4 8 0 q4 -4 8 0 M226 62 q3 -3 6 0 q3 -3 6 0" />
      {/* Hills with a few trees. */}
      <P d="M10 130 q50 -44 100 -12 q40 -30 92 2 q50 -34 108 8" />
      <P thin d={[[40, 108], [70, 100], [114, 112], [292, 114]].map(([x, y]) => `M${x} ${y} v-5 ${circle(x, y - 9, 4)}`).join(" ")} />
      {/* A temple gopuram behind the stores. */}
      <P d="M236 148 L240 124 H272 L276 148 M242 124 L245 104 H267 L270 124 M247 104 L250 88 H262 L265 104" />
      <P thin d="M256 88 v-7 M253 81 h6 M241 136 H271 M246 114 H266 M251 96 H261 M252 124 v-8 h8 v8" />
      {/* Ground and road. */}
      <P d="M10 210 H310" />
      <P thin d="M16 217 h12 M40 217 h12 M64 217 h12 M88 217 h12 M112 217 h12 M136 217 h12 M160 217 h12 M184 217 h12 M208 217 h12 M232 217 h12 M256 217 h12 M280 217 h12" />
      {/* Store one. */}
      <P d="M30 210 V140 H110 V210" />
      <P d="M26 140 H114 L108 154 H32 Z" />
      <P thin d={scallops(32, 108, 154, 10.8, 5)} />
      <P thin d="M46 128 H94 V138 H46 Z M38 170 H56 V190 H38 Z M84 170 H102 V190 H84 Z M47 170 V190 M93 170 V190" />
      <P d="M60 210 V174 H80 V210" />
      {/* Store two, the tallest. */}
      <P d="M125 210 V102 H205 V210" />
      <P d="M121 102 H209 L203 118 H127 Z" />
      <P thin d={scallops(127, 203, 118, 10.8, 5)} />
      <P thin d="M140 130 H160 V150 H140 Z M170 130 H190 V150 H170 Z M150 130 V150 M180 130 V150 M140 140 H160 M170 140 H190 M121 102 V96 H209 V102 M138 166 H192" />
      <P d="M155 210 V174 H175 V210" />
      {/* Store three, in front of the gopuram. */}
      <P d="M220 210 V148 H300 V210" />
      <P d="M216 148 H304 L298 162 H222 Z" />
      <P thin d={scallops(222, 298, 162, 10.8, 5)} />
      <P thin d="M228 174 H244 V194 H228 Z M276 174 H292 V194 H276 Z" />
      <P d="M250 210 V178 H270 V210" />
      {/* Street lamp. */}
      <P thin d="M117 210 V160 q0 -6 6 -6 h3 M124 154 l4 6 h-8 Z" />
      {/* The sea with a sailing boat. */}
      <P d="M12 230 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
      <P thin d="M22 237 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
      <P d="M44 224 l4 6 h24 l4 -6 Z" />
      <P thin d="M60 224 V204 l12 18 Z M58 206 l-8 16 h8" />
    </>
  ),

  // 2017: Sarvalaya begins, for pooja and temple articles: a temple bell, a standing diya, a kalasam.
  lamps: (
    <>
      {/* Toran across the top. */}
      <P thin d={toran(18, 302, 8, 7, 15)} />
      <P d="M20 214 H300" />
      {/* Kolam dots and a curve along the floor. */}
      <P thin d={[40, 56, 72, 88, 104, 216, 232, 280, 296].map((x) => dot(x, 224)).join(" ")} />
      <P thin d="M126 226 q34 12 68 0 M136 222 q24 8 48 0" />
      {/* Hanging temple bell on a chain, with bands. */}
      <P thin d="M76 22 l-3 4 l6 4 l-6 4 l6 4 l-6 4 l6 4 l-6 4 l3 4" />
      <P d="M70 54 H82 V58 H70 Z" />
      <P d="M76 58 q-22 6 -22 50 h44 q0 -44 -22 -50" />
      <P thin d="M60 80 q16 4 32 0 M57 94 q19 4 38 0 M66 66 q10 -3 20 0" />
      <P d="M48 108 H104" />
      <P d={`M76 108 v8 ${circle(76, 121, 5)}`} />
      {/* Standing diya with its glow, tiers and a lotus base. */}
      <P d={flame(160, 80, 22)} />
      <P thin d={glow(160, 68, 20)} />
      <P d="M134 88 q26 18 52 0 Z" />
      <P thin d="M134 88 H186 M142 93 q18 8 36 0" />
      <P d="M160 98 V194" />
      <P d="M150 126 q10 -6 20 0 q-10 6 -20 0 M150 160 q10 -6 20 0 q-10 6 -20 0 M146 142 q14 -8 28 0" />
      <P thin d="M156 108 h8 M156 176 h8 M154 186 h12" />
      <P d="M132 214 q28 -30 56 0" />
      <P thin d="M144 206 q6 -10 16 -10 q10 0 16 10 M150 210 q4 -6 10 -6 q6 0 10 6" />
      {/* Kalasam: a round pot with thread and kumkum, mango leaves and a coconut. */}
      <P d="M250 214 c-34 0 -40 -18 -36 -32 c4 -16 20 -24 24 -34 h24 c4 10 20 18 24 34 c4 14 -2 32 -36 32 Z" />
      <P d="M234 148 H266" />
      <P thin d="M222 182 q28 9 56 0 M226 172 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6" />
      <P thin d={`${circle(240, 196, 1.6)} ${circle(250, 199, 1.6)} ${circle(260, 196, 1.6)}`} />
      <P d="M238 146 c-14 -2 -28 -10 -34 -20 c14 0 28 8 34 20 Z" />
      <P d="M262 146 c14 -2 28 -10 34 -20 c-14 0 -28 8 -34 20 Z" />
      <P d="M242 140 c-8 -8 -14 -20 -12 -32 c8 8 12 20 12 32 Z" />
      <P d="M258 140 c8 -8 14 -20 12 -32 c-8 8 -12 20 -12 32 Z" />
      <P thin d="M238 146 l-26 -16 M262 146 l26 -16 M242 140 l-8 -24 M258 140 l8 -24" />
      <P d="M250 136 c-10 0 -14 -10 -10 -18 c3 -6 7 -10 10 -16 c3 6 7 10 10 16 c4 8 0 18 -10 18 Z" />
      <P thin d="M247 102 l3 -8 l3 8 M244 122 q6 4 12 0 M243 128 q7 4 14 0" />
      {/* Marigolds on the floor. */}
      <P thin d={`${flower(112, 206, 4.5)} ${flower(204, 207, 4.5)} ${flower(30, 207, 3.5)}`} />
    </>
  ),

  // Today: the store led by Smt. Manisha Rathod; a pooja thali, ready for the occasion.
  thali: (
    <>
      {/* The plate, its inner rim and the dotted engraving. */}
      <P d={ellipse(160, 160, 128, 42)} />
      <P d={ellipse(160, 160, 110, 33)} />
      <P thin d={rimDots(160, 160, 119, 37.5, 44)} />
      {/* Diya at the centre, with its glow. */}
      <P d={diya(160, 154, 46)} />
      <P thin d={glow(160, 128, 16)} />
      <P thin d="M142 154 q18 8 36 0" />
      {/* Kumkum and haldi bowls, each with a small heap. */}
      <P d={`${ellipse(112, 160, 16, 5)} M96 160 q16 12 32 0`} />
      <P thin d="M101 158 q11 -8 22 0" />
      <P d={`${ellipse(128, 182, 13, 4.5)} M115 182 q13 10 26 0`} />
      <P thin d="M119 180 q9 -6 18 0" />
      {/* Rice heap with grains. */}
      <P d="M178 186 q16 -16 32 0" />
      <P thin d={[184, 190, 196, 202, 188, 198, 194].map((x, i) => dot(x, 182 - (i % 3) * 3)).join(" ")} />
      {/* Flowers. */}
      <P thin d={`${flower(204, 148, 4.5)} ${flower(216, 162, 4.5)} ${flower(198, 166, 4)}`} />
      {/* Betel leaves. */}
      <P d="M62 166 q14 -18 32 -8 q-12 18 -32 8 Z" />
      <P thin d="M62 166 L92 159 M70 164 l4 -6 M78 162 l4 -6" />
      {/* Incense holder, stick and curling smoke. */}
      <P d={`${circle(84, 180, 3.5)} M84 177 L72 120`} />
      <P thin d="M72 120 q-8 -10 0 -18 q8 -8 0 -18 q-8 -10 2 -20 q6 -6 2 -12" />
      {/* Small hand bell, standing on the plate. */}
      <P d="M240 128 v10 M236 128 h8" />
      <P d="M228 168 q0 -28 12 -30 q12 2 12 30 Z M224 168 h32" />
      <P thin d="M232 154 q8 3 16 0 M240 168 v4" />
    </>
  ),

  // 2026: the new two-floor showroom inside Rathod Square, Daba Gardens.
  building: (
    <>
      <P thin d="M24 38 q2 -9 12 -7 q5 -8 15 -2 q10 -1 10 8 Z M262 26 q2 -7 10 -6 q5 -7 13 -1 q8 -1 8 7 Z" />
      <P d="M14 226 H306" />
      {/* Building, parapet with little arches, cornice brackets. */}
      <P d="M60 220 V62 H260 V220" />
      <P d="M52 62 H268" />
      <P thin d={steps(64, 250, 14).map((x) => `M${x} 62 v-6 q7 -7 14 0 v6`).join(" ")} />
      <P thin d={steps(66, 254, 12).map((x) => `M${x} 62 v4`).join(" ")} />
      {/* Sign. */}
      <P d="M96 32 H224 V54 H96 Z" />
      <P thin d="M100 36 H220 V50 H100 Z M86 43 l5 -5 l5 5 l-5 5 Z M224 43 l5 -5 l5 5 l-5 5 Z" />
      <Words x={160} y={47} size={9}>RATHOD SQUARE</Words>
      {/* Upper floor: arched windows and a balcony railing. */}
      <P d="M76 126 V94 a20 14 0 0 1 40 0 V126 Z M140 126 V94 a20 14 0 0 1 40 0 V126 Z M204 126 V94 a20 14 0 0 1 40 0 V126 Z" />
      <P thin d="M96 82 V126 M160 82 V126 M224 82 V126 M76 104 H116 M140 104 H180 M204 104 H244" />
      <P d="M60 142 H260" />
      <P d="M64 130 H256" />
      <P thin d={steps(70, 250, 10).map((x) => `M${x} 130 V142`).join(" ")} />
      {/* Ground floor: awnings over the display windows, diyas inside, stone texture. */}
      <P d="M66 152 H130 L126 162 H70 Z M190 152 H254 L250 162 H194 Z" />
      <P thin d={`${scallops(70, 126, 162, 8, 4)} ${scallops(194, 250, 162, 8, 4)}`} />
      <P d="M72 164 H124 V206 H72 Z M196 164 H248 V206 H196 Z" />
      <P d={`${diya(92, 198, 18)} ${diya(110, 200, 12)} ${diya(214, 198, 18)} ${diya(232, 200, 12)}`} />
      <P thin d="M60 212 H134 M186 212 H260 M78 212 v8 M100 212 v8 M122 212 v8 M198 212 v8 M220 212 v8 M242 212 v8" />
      {/* Glass doors with a toran, and the steps. */}
      <P d="M136 220 V156 H184 V220 M160 156 V220" />
      <P thin d={toran(134, 186, 150, 4, 5)} />
      <P thin d="M142 168 l8 -8 M142 180 l14 -14 M166 168 l8 -8 M166 180 l14 -14 M155 190 h2 M163 190 h2" />
      <P d="M120 220 H200 M126 226 H194" />
      {/* Potted plants by the steps. */}
      <P d="M110 226 l-2 -10 h14 l-2 10 Z M208 226 l-2 -10 h14 l-2 10 Z" />
      <P thin d="M115 216 q-6 -8 -2 -16 M115 216 q6 -10 2 -18 M213 216 q-6 -8 -2 -16 M213 216 q6 -10 2 -18" />
      {/* Street lamp and a tree. */}
      <P thin d="M34 226 V170 q0 -6 6 -6 h3 M41 164 l4 6 h-8 Z" />
      <P d="M286 226 V184" />
      <P d="M276 184 q-12 0 -10 -12 q-8 -10 2 -18 q0 -12 14 -12 q8 -8 18 0 q12 2 10 14 q8 10 -2 18 q0 10 -12 10 Z" />
      <P thin d="M286 184 l-6 -10 M286 178 l6 -8 M276 160 q4 -4 8 0 M290 152 q4 -4 8 0 M296 168 q3 -3 6 0 M272 172 q3 -3 6 0" />
    </>
  ),

  // Now: Sarvalaya goes online, on a laptop and a phone.
  online: (
    <>
      <P thin d="M10 226 H310" />
      {/* Laptop. */}
      <P d="M28 42 H212 V160 H28 Z" />
      <P thin d="M36 50 H204 V152 H36 Z" />
      <P d="M8 170 H232 l-12 16 H20 Z" />
      <P thin d="M28 160 l-6 10 M212 160 l6 10 M104 178 h32" />
      {/* On the screen: a header, three product tiles and a cart button. */}
      <P thin d="M36 62 H204 M44 56 h20 M176 56 h4 M184 56 h4 M192 56 h4" />
      <P thin d="M44 70 H88 V126 H44 Z M98 70 H142 V126 H98 Z M152 70 H196 V126 H152 Z" />
      <P d={`${diya(66, 102, 22)} M120 84 v4 M116 88 h8 M114 106 q0 -16 6 -18 q6 2 6 18 Z M112 106 h16`} />
      <P d="M174 108 c-11 0 -13 -6 -12 -10 c1 -5 6 -7 8 -10 h8 c2 3 7 5 8 10 c1 4 -1 10 -12 10 Z M168 88 h12 M174 88 v-4" />
      <P thin d="M48 116 h24 M48 121 h14 M102 116 h24 M102 121 h14 M156 116 h24 M156 121 h14" />
      <P thin d="M90 134 H150 q4 0 4 4 v4 q0 4 -4 4 H90 q-4 0 -4 -4 v-4 q0 -4 4 -4 Z" />
      <P thin d="M96 140 h6 l2 4 h8 l2 -4" />
      {/* Phone, showing a product. */}
      <P d="M248 60 H296 q6 0 6 6 V158 q0 6 -6 6 H248 q-6 0 -6 -6 V66 q0 -6 6 -6 Z" />
      <P thin d="M264 68 h16 M264 156 h16 M250 78 H294 V120 H250 Z" />
      <P d={diya(272, 108, 22)} />
      <P thin d="M252 128 h28 M252 134 h18 M252 142 H292 V150 H252 Z" />
      {/* A parcel on its way. */}
      <P d="M240 196 l28 -8 l28 8 v26 l-28 6 l-28 -6 Z M240 196 l28 6 l28 -6 M268 202 v26" />
      <P thin d="M254 192 l28 8 v8 M248 206 l12 3 M248 212 l12 3" />
      {/* Sparkles. */}
      <P thin d="M228 30 v14 M221 37 h14 M306 40 v10 M301 45 h10 M18 30 v8 M14 34 h8" />
    </>
  ),

  // 1977, second: the kitchen utensils Rathod Sons began with.
  utensils: (
    <>
      <P d="M16 212 H304" />
      <P thin d="M16 218 H304" />
      {/* A rail of ladles, a spatula and a sieve. */}
      <P thin d="M150 34 H300 M164 34 v6 M196 34 v6 M228 34 v6 M262 34 v6" />
      <P d={`M164 40 V82 ${ellipse(164, 88, 8, 5)}`} />
      <P d="M196 40 V80 M189 80 H203 V94 H189 Z" />
      <P thin d="M192 84 h8 M192 88 h8" />
      <P d={`M228 40 V62 ${circle(228, 74, 12)}`} />
      <P thin d="M220 70 h16 M220 76 h16 M224 66 v16 M232 66 v16" />
      <P d={`M262 40 V74 ${ellipse(262, 80, 6, 4)}`} />
      {/* Tiffin carrier, three tiers with a handle. */}
      <P d="M44 212 V186 H92 V212 M44 186 V162 H92 V186 M46 162 V140 H90 V162" />
      <P d="M46 140 q22 -14 44 0" />
      {/* Side clamps rising to a curved carrying grip. */}
      <P d="M40 200 V118 M96 200 V118 M40 118 q28 -22 56 0" />
      <P thin d="M44 198 H92 M44 174 H92 M46 152 H90 M36 200 h8 M92 200 h8 M60 112 q8 -4 16 0" />
      {/* A brass handi. */}
      <P d="M136 212 c-28 0 -32 -16 -28 -28 c4 -12 14 -18 16 -28 h24 c2 10 12 16 16 28 c4 12 0 28 -28 28 Z" />
      <P d="M120 156 h32" />
      <P thin d="M112 186 q24 8 48 0 M116 198 q20 6 40 0 M124 166 q12 3 24 0" />
      {/* A kadai with handles, and tumblers. */}
      <P d="M172 194 q38 26 76 0 Z" />
      <P thin d="M166 194 q-6 -8 4 -8 M254 194 q6 -8 -4 -8 M184 200 q26 10 52 0" />
      <P d="M262 212 l3 -30 h22 l3 30 Z M270 182 l2 -16 h14 l2 16" />
      <P thin d="M266 196 h20 M272 172 h12" />
    </>
  ),

  // 1977 to now, second: the shop counter where the business was kept.
  counter: (
    <>
      {/* A hanging sign. */}
      <P thin d="M130 30 V14 M190 30 V14" />
      <P d="M118 30 H202 V54 H118 Z" />
      <P thin d="M122 34 H198 V50 H122 Z" />
      <Words x={160} y={46} size={10}>EST. 1977</Words>
      {/* Shelves on the wall behind, with pots and tumblers. */}
      <P thin d="M24 84 H124 M196 84 H296" />
      <P thin d="M36 84 c-6 -4 -6 -12 1 -15 v-4 h8 v4 c7 3 7 11 1 15 M60 84 c-8 -5 -8 -16 1 -20 v-5 h10 v5 c9 4 9 15 1 20 M88 84 c-6 -4 -6 -12 1 -15 v-4 h8 v4 c7 3 7 11 1 15 M206 84 l2 -16 h10 l2 16 M226 84 l2 -16 h10 l2 16 M246 84 l2 -16 h10 l2 16 M268 84 l1 -12 h8 l1 12" />
      {/* The counter. */}
      <P d="M24 150 H296" />
      <P d="M30 150 V216 H290 V150" />
      <P thin d="M40 160 H110 V206 H40 Z M120 160 H200 V206 H120 Z M210 160 H280 V206 H210 Z M14 216 H306" />
      {/* Balance scale with pans and weights. */}
      <P d="M70 150 h40 M90 150 V94 M58 100 H122" />
      <P d={circle(90, 91, 3)} />
      <P thin d="M60 100 l-8 24 M60 100 l8 24 M120 100 l-8 24 M120 100 l8 24" />
      <P d="M48 124 q12 8 24 0 Z M108 124 q12 8 24 0 Z" />
      <P thin d="M114 122 h6 v-5 h-6 Z M121 122 h4 v-4 h-4 Z" />
      {/* An open ledger. */}
      <P d="M138 150 l4 -20 q22 -6 26 4 q4 -10 26 -4 l4 20 q-22 -6 -30 2 q-8 -8 -30 -2 Z" />
      <P thin d="M168 134 V152 M146 136 q8 -3 16 0 M145 141 q8 -3 16 0 M144 146 q8 -3 16 0 M174 136 q8 -3 16 0 M175 141 q8 -3 16 0 M176 146 q8 -3 16 0" />
      {/* A cash box. */}
      <P d="M222 150 V124 H272 V150 M222 132 H272" />
      <P thin d={`${circle(247, 140, 3)} M247 143 v4`} />
    </>
  ),

  // 2017: a seated Ganesha with his crown, lotus flowers, four hands and mouse, traced from the
  // line drawing supplied for the site (see idol-trace.ts); a lit diya on either side.
  idol: (
    <>
      <P d="M16 224 H304" />
      <P thin d={[24, 36, 284, 296].map((x) => dot(x, 231)).join(" ")} />
      {/* The longest traced strokes use the main pen, the rest the fine pen, like the other sketches. */}
      {idolTrace.outline.map((d) => (
        <P key={d.slice(0, 24)} d={d} />
      ))}
      {idolTrace.detail.map((d) => (
        <P key={d.slice(0, 24)} thin d={d} />
      ))}
      {/* The Om between the eyes, set as the character itself (Mukta has Devanagari); it fades in
          with the drawing's lettering. */}
      <text
        x={idolTrace.om.x}
        y={idolTrace.om.y}
        fontSize={idolTrace.om.size}
        textAnchor="middle"
        dominantBaseline="central"
        fill="currentColor"
        stroke="none"
        className="sketch-words font-sans"
      >
        ॐ
      </text>
      <P d={`${diya(46, 220, 22)} ${diya(274, 220, 22)}`} />
      <P thin d={`${glow(46, 208, 12)} ${glow(274, 208, 12)}`} />
    </>
  ),

  // Today, second: the store's shelves, stocked under Smt. Manisha Rathod.
  shelves: (
    <>
      {/* Sign above the shelves. */}
      <P d="M110 14 H210 V34 H110 Z" />
      <P thin d="M114 18 H206 V30 H114 Z" />
      <Words x={160} y={28} size={9}>SARVALAYA</Words>
      <P d="M40 218 V42 H280 V218" />
      <P d="M40 92 H280 M40 144 H280 M40 196 H280" />
      <P thin d="M44 92 v4 h232 v-4 M44 144 v4 h232 v-4 M44 196 v4 h232 v-4 M30 218 H290" />
      {/* Top shelf: a Ganesha, a standing lamp, a bell, a pot and a plate. */}
      <P d={`M64 92 q-2 -18 14 -22 q16 4 14 22 Z ${circle(78, 62, 8)}`} />
      <P thin d="M70 60 q-6 0 -6 6 M86 60 q6 0 6 6 M78 66 q-2 6 2 10" />
      <P d="M120 92 h16 M128 92 V64 M120 64 q8 7 16 0 Z" />
      <P thin d={flame(128, 62, 9)} />
      <P d="M158 92 q0 -22 10 -24 q10 2 10 24 Z M154 92 h28 M168 68 v-8" />
      <P d="M214 92 c-12 0 -14 -8 -12 -14 c2 -6 8 -10 9 -14 h6 c1 4 7 8 9 14 c2 6 0 14 -12 14 Z" />
      <P d={circle(256, 76, 14)} />
      <P thin d={circle(256, 76, 9)} />
      {/* Middle shelf: diyas, an urli with flowers, stacked plates. */}
      <P d={`${diya(64, 142, 20)} ${diya(92, 142, 20)}`} />
      <P d="M140 128 q34 26 68 0 Z" />
      <P thin d={`${flower(162, 130, 3)} ${flower(186, 130, 3)} M146 134 q28 14 56 0`} />
      <P thin d={`${ellipse(252, 140, 22, 4)} ${ellipse(252, 134, 20, 4)} ${ellipse(252, 128, 18, 3.5)}`} />
      {/* Bottom shelf: kalash pots and copper bottles. */}
      <P d="M70 196 c-14 0 -16 -10 -14 -16 c2 -8 10 -12 11 -18 h6 c1 6 9 10 11 18 c2 6 0 16 -14 16 Z M110 196 c-12 0 -14 -8 -12 -14 c2 -6 8 -10 9 -14 h6 c1 4 7 8 9 14 c2 6 0 14 -12 14 Z" />
      <P d="M200 196 V166 q0 -6 6 -8 V150 h8 v8 q6 2 6 8 V196 Z M234 196 V166 q0 -6 6 -8 V150 h8 v8 q6 2 6 8 V196 Z" />
      <P thin d="M200 178 h20 M234 178 h20 M150 196 l4 -24 h16 l4 24" />
      {/* Price tags hanging from the shelf edges. */}
      <P thin d="M88 96 v6 m-4 0 h8 v6 h-8 Z M178 148 v6 m-4 0 h8 v6 h-8 Z M232 200 v6 m-4 0 h8 v6 h-8 Z" />
    </>
  ),

  // 2026, second: inside the new showroom, across two floors.
  interior: (
    <>
      <P thin d="M10 18 H310" />
      <P d="M10 222 H310" />
      {/* Second floor and its railing. */}
      <P d="M150 110 H310" />
      <P thin d={`M150 92 H310 ${steps(158, 302, 12).map((x) => `M${x} 92 V110`).join(" ")}`} />
      <P thin d="M170 70 H300 M182 70 q0 -16 8 -18 q8 2 8 18 M214 70 q0 -16 8 -18 q8 2 8 18 M246 70 q0 -16 8 -18 q8 2 8 18 M278 70 q0 -12 6 -14 q6 2 6 14" />
      {/* Staircase up to it, with a handrail. */}
      <P d="M50 222 h14 v-14 h14 v-14 h14 v-14 h14 v-14 h14 v-14 h14 v-14 h14 v-14 h14 v-14" />
      <P thin d="M58 200 L150 88 M64 222 L150 118" />
      {/* Chandelier with small lamps. */}
      <P thin d="M84 18 V40" />
      <P d="M62 52 q22 16 44 0 Z M66 52 H102" />
      <P thin d={`${flame(68, 48, 7)} ${flame(84, 46, 8)} ${flame(100, 48, 7)} M72 60 v8 M84 62 v10 M96 60 v8`} />
      {/* Display case on the ground floor. */}
      <P d="M176 222 V168 H304 V222 M172 168 H308" />
      <P thin d="M180 196 H300 M196 168 v54 M240 168 v54 M284 168 v54" />
      <P thin d={`${diya(188, 194, 14)} ${diya(216, 194, 14)} M254 194 q0 -16 7 -18 q7 2 7 18 Z M290 194 c-6 0 -7 -4 -6 -7 c1 -4 4 -5 4 -8 h4 c0 3 3 4 4 8 c1 3 0 7 -6 7 Z`} />
      <P thin d="M190 216 h16 M226 216 h16 M262 216 h16" />
    </>
  ),

  // Now, second: orders on their way, by scooter to the customer's door.
  delivery: (
    <>
      <P d="M10 216 H310" />
      {/* Speed lines. */}
      <P thin d="M24 168 h26 M14 180 h30 M30 192 h18" />
      {/* A classic scooter: rounded rear body, low floorboard, leg shield and handlebar. */}
      <P d={`${circle(98, 200, 15)} ${circle(212, 200, 15)}`} />
      <P thin d={`${circle(98, 200, 5)} ${circle(212, 200, 5)}`} />
      <P d="M80 198 q-4 -38 32 -42 h24 q12 0 14 12 l4 30 Z" />
      <P d="M154 198 H194" />
      <P d="M194 198 q8 -32 2 -62" />
      <P d="M196 136 l4 -18 M190 116 h22" />
      <P d={circle(206, 128, 4)} />
      <P d="M102 154 q20 -10 44 0" />
      <P thin d="M212 200 l-12 -40 M88 182 q24 6 56 0" />
      {/* The parcel strapped to a rear rack, with a small diya mark. */}
      <P thin d="M66 150 H104 M70 150 v8" />
      <P d="M68 112 H110 V150 H68 Z" />
      <P thin d={`M89 112 V150 M68 124 H110 ${diya(80, 142, 12)}`} />
      {/* Route to the customer, and a map pin over a house. */}
      <P thin d="M222 128 l6 -6 M234 116 l6 -6 M246 104 l6 -6 M258 92 l6 -6" />
      <P d="M278 76 c-10 -14 -18 -22 -18 -32 a18 18 0 0 1 36 0 c0 10 -8 18 -18 32 Z" />
      <P thin d={circle(278, 44, 6)} />
      <P thin d="M262 104 l16 -12 l16 12 M266 102 V120 H290 V102 M275 120 V110 H281 V120" />
    </>
  ),
};

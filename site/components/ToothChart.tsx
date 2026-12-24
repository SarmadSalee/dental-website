"use client";
import { useRef, useState } from "react";
import { lowerTeeth, toothName, upperTeeth } from "@clinic/shared";

/* Width along the arch and depth across it, by tooth position 1 (front) to 8 (back). */
const size: Record<number, [number, number]> = { 1: [35, 25], 2: [28, 24], 3: [31, 32], 4: [30, 38], 5: [31, 39], 6: [43, 43], 7: [41, 42], 8: [36, 38] };
const A = 214, B = 150, CX = 290;
const f = (n: number) => n.toFixed(1);

/** Lays 16 teeth along half an ellipse, spaced by their real relative widths. */
function layout(ids: number[], upper: boolean) {
  const cy = upper ? 180 : 232;
  const N = 1200, pts: { x: number; y: number; s: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = Math.PI - (Math.PI * i) / N;
    const x = CX + A * Math.cos(t), y = cy + (upper ? -1 : 1) * B * Math.sin(t);
    const p = pts[i - 1];
    pts.push({ x, y, s: p ? p.s + Math.hypot(x - p.x, y - p.y) : 0 });
  }
  const total = pts[N]!.s;
  const widths = ids.map((n) => size[n % 10]![0] * (upper ? 1 : n % 10 <= 2 ? 0.8 : 1));
  const gap = (total - widths.reduce((a, b) => a + b, 0)) / (ids.length - 1);
  let s = 0;
  return ids.map((n, i) => {
    const w = widths[i]!, mid = s + w / 2;
    s += w + gap;
    const k = Math.min(N - 1, Math.max(1, pts.findIndex((p) => p.s >= mid)));
    const p = pts[k]!, a = pts[k - 1]!, b = pts[k + 1]!;
    const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    return { n, x: p.x, y: p.y, turn: upper ? turn : turn + 180, w: w - 1.5, d: size[n % 10]![1] };
  });
}

/* Outlines seen from the biting side. Negative y faces the cheek. */
function crown(kind: number, w: number, d: number) {
  const x = w / 2, y = d / 2;
  if (kind <= 2) return `M${f(-x)} ${f(-y * 0.3)}Q${f(-x * 0.9)} ${f(-y)} 0 ${f(-y)}Q${f(x * 0.9)} ${f(-y)} ${f(x)} ${f(-y * 0.3)}Q${f(x * 0.85)} ${f(y)} 0 ${f(y)}Q${f(-x * 0.85)} ${f(y)} ${f(-x)} ${f(-y * 0.3)}Z`;
  if (kind === 3) return `M0 ${f(-y)}Q${f(x * 0.95)} ${f(-y * 0.8)} ${f(x)} 0Q${f(x * 0.8)} ${f(y)} 0 ${f(y)}Q${f(-x * 0.8)} ${f(y)} ${f(-x)} 0Q${f(-x * 0.95)} ${f(-y * 0.8)} 0 ${f(-y)}Z`;
  if (kind <= 5) return `M0 ${f(-y)}C${f(x * 1.1)} ${f(-y)} ${f(x * 1.15)} ${f(-y * 0.2)} ${f(x * 0.92)} ${f(y * 0.25)}C${f(x * 0.8)} ${f(y * 1.1)} ${f(-x * 0.8)} ${f(y * 1.1)} ${f(-x * 0.92)} ${f(y * 0.25)}C${f(-x * 1.15)} ${f(-y * 0.2)} ${f(-x * 1.1)} ${f(-y)} 0 ${f(-y)}Z`;
  return `M0 ${f(-y * 0.9)}C${f(x * 0.5)} ${f(-y * 1.12)} ${f(x)} ${f(-y)} ${f(x)} ${f(-y * 0.4)}C${f(x * 0.93)} 0 ${f(x)} ${f(y * 0.4)} ${f(x * 0.9)} ${f(y * 0.7)}C${f(x * 0.6)} ${f(y * 1.1)} ${f(x * 0.3)} ${f(y * 0.95)} 0 ${f(y * 0.9)}C${f(-x * 0.3)} ${f(y * 0.95)} ${f(-x * 0.6)} ${f(y * 1.1)} ${f(-x * 0.9)} ${f(y * 0.7)}C${f(-x)} ${f(y * 0.4)} ${f(-x * 0.93)} 0 ${f(-x)} ${f(-y * 0.4)}C${f(-x)} ${f(-y)} ${f(-x * 0.5)} ${f(-y * 1.12)} 0 ${f(-y * 0.9)}Z`;
}
function groove(kind: number, w: number, d: number) {
  const x = w / 2, y = d / 2;
  if (kind <= 3) return "";
  if (kind <= 5) return `M${f(-x * 0.5)} 0Q0 ${f(y * 0.18)} ${f(x * 0.5)} 0`;
  return `M${f(-x * 0.62)} ${f(-y * 0.05)}Q0 ${f(y * 0.2)} ${f(x * 0.62)} ${f(-y * 0.05)}M${f(-x * 0.1)} ${f(-y * 0.6)}L0 ${f(y * 0.08)}L${f(x * 0.12)} ${f(y * 0.62)}`;
}

const teeth = [...layout(upperTeeth, true), ...layout(lowerTeeth, false)];
const arc = (upper: boolean) => { const y = upper ? 180 : 232; return `M${CX - A} ${y}A${A} ${B} 0 0 ${upper ? 1 : 0} ${CX + A} ${y}`; };

export function ToothChart({ value, onToggle }: { value: number[]; onToggle: (n: number) => void }) {
  const refs = useRef<(SVGGElement | null)[]>([]);
  const [tab, setTab] = useState(0);
  const [over, setOver] = useState<number | null>(null);
  const move = (i: number) => { const k = (i + 32) % 32; setTab(k); refs.current[k]?.focus(); };

  return (
    <div className="mouth" id="teeth">
      <svg viewBox="40 0 500 412" role="group" aria-label="Tooth chart. Use the arrow keys to move and Space to mark a tooth.">
        <path className="gumline" d={arc(true)} /><path className="gumline" d={arc(false)} />
        <text className="side" x="126" y="211">Your right</text>
        <text className="side" x="454" y="211" textAnchor="end">Your left</text>
        {teeth.map((t, i) => {
          const on = value.includes(t.n), kind = t.n % 10;
          return (
            <g key={t.n} ref={(el) => { refs.current[i] = el; }} className="tooth" style={{ "--i": i } as React.CSSProperties} role="checkbox" aria-checked={on} aria-label={toothName(t.n)}
              tabIndex={i === tab ? 0 : -1} transform={`translate(${f(t.x)} ${f(t.y)})`}
              onClick={() => { setTab(i); onToggle(t.n); }}
              onMouseEnter={() => setOver(t.n)} onMouseLeave={() => setOver(null)} onFocus={() => setOver(t.n)} onBlur={() => setOver(null)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") { e.preventDefault(); onToggle(t.n); }
                else if (e.key === "ArrowRight") { e.preventDefault(); move(i + 1); }
                else if (e.key === "ArrowLeft") { e.preventDefault(); move(i - 1); }
                else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(i + 16); }
              }}>
              <g transform={`rotate(${f(t.turn)})`}>
                <path className="crown" d={crown(kind, t.w, t.d)} />
                {!on && groove(kind, t.w, t.d) && <path className="groove" d={groove(kind, t.w, t.d)} />}
              </g>
              {on && <text>{t.n}</text>}
            </g>
          );
        })}
      </svg>
      <p className="hint">{over ? toothName(over) : value.length ? "Select a marked tooth again to clear it" : "Select the tooth that bothers you, or skip this if you are not sure"}</p>
    </div>
  );
}

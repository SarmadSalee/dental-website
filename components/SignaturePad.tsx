"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

export interface PadHandle { image: () => Promise<string | null>; method: "drawn" | "typed" }
const INK = "#0f2e35";

export function SignaturePad({ name, ref, onChange }: { name: string; ref: Ref<PadHandle>; onChange: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<{ x: number; y: number }[][]>([]);
  const active = useRef(false);
  const [mode, setMode] = useState<"drawn" | "typed">("drawn");

  const paint = () => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) c.width = Math.round(w * dpr);
    if (c.height !== Math.round(h * dpr)) c.height = Math.round(h * dpr);
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = INK; g.lineWidth = 2.6; g.lineCap = g.lineJoin = "round";
    for (const l of lines.current) {
      const a = l[0]!;
      g.beginPath();
      if (l.length < 3) { g.arc(a.x, a.y, 1.6, 0, 7); g.fill(); continue; }
      g.moveTo(a.x, a.y);
      for (let i = 1; i < l.length - 1; i++) { const p = l[i]!, q = l[i + 1]!; g.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2); }
      g.stroke();
    }
  };
  useEffect(() => {
    if (mode !== "drawn") return;
    paint();
    window.addEventListener("resize", paint);
    return () => window.removeEventListener("resize", paint);
  }, [mode]);

  useImperativeHandle(ref, () => ({
    method: mode,
    image: async () => {
      if (mode === "drawn") return lines.current.reduce((n, l) => n + l.length, 0) >= 8 ? canvas.current!.toDataURL("image/png") : null;
      if (name.trim().length < 2) return null;
      await document.fonts.load('80px "Caveat"');
      const c = document.createElement("canvas"); c.width = 900; c.height = 260;
      const g = c.getContext("2d")!; g.fillStyle = INK; g.textBaseline = "middle";
      let px = 130;
      do { px -= 6; g.font = `${px}px "Caveat", cursive`; } while (g.measureText(name).width > 850 && px > 30);
      g.fillText(name, 20, 130);
      return c.toDataURL("image/png");
    },
  }), [mode, name]);

  const at = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  return (
    <fieldset><legend className="legend">Your signature</legend>
      <div className="duo">
        {([["drawn", "Draw it"], ["typed", "Type it"]] as const).map(([v, label]) =>
          <label className="pick" key={v}><input type="radio" name="signmode" checked={mode === v} onChange={() => { lines.current = []; setMode(v); onChange(); }} /><span>{label}</span></label>)}
      </div>
      <div className="pad">
        {mode === "drawn"
          ? <canvas ref={canvas} role="img" aria-label="Signature area. If you cannot draw, choose Type it."
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); active.current = true; onChange(); lines.current.push([at(e)]); paint(); }}
              onPointerMove={(e) => { if (active.current) { lines.current.at(-1)!.push(at(e)); paint(); } }}
              onPointerUp={() => { active.current = false; }} onPointerCancel={() => { active.current = false; }} />
          : <div className="typed" aria-label={`Signature preview: ${name}`}>{name}</div>}
      </div>
      <div className="padbar"><p className="note">{mode === "drawn" ? "Use your finger, a pen or the mouse." : "Your name above becomes your signature."}</p>
        {mode === "drawn" && <button type="button" className="linkish" onClick={() => { lines.current = []; paint(); }}>Clear signature</button>}</div>
    </fieldset>);
}

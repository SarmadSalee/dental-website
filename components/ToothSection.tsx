"use client";
import Link from "next/link";
import { useState } from "react";
import { toothParts, treatmentName } from "@clinic/shared";

type Id = (typeof toothParts)[number]["id"];
/* Where each label's line meets the drawing, and where the label sits. */
const pins: Record<Id, { x: number; y: number; lx: number; ly: number }> = {
  enamel: { x: 316, y: 82, lx: 452, ly: 62 },
  dentine: { x: 322, y: 160, lx: 452, ly: 148 },
  pulp: { x: 250, y: 178, lx: 48, ly: 118 },
  gum: { x: 122, y: 250, lx: 48, ly: 226 },
  bone: { x: 404, y: 392, lx: 452, ly: 330 },
};
const outer = "M250 62C222 40 178 34 154 62C126 94 134 158 146 206C152 230 156 246 158 262C164 330 176 412 204 446C218 462 226 446 226 424C228 378 230 332 250 326C270 332 272 378 274 424C274 446 282 462 296 446C324 412 336 330 342 262C344 246 348 230 354 206C366 158 374 94 346 62C322 34 278 40 250 62Z";
const dentine = "M250 92C228 72 190 68 174 88C156 112 162 164 168 204C171 226 170 244 170 262C176 330 186 404 208 432C216 440 216 430 216 420C218 370 222 318 250 312C278 318 282 370 284 420C284 430 284 440 292 432C314 404 324 330 330 262C330 244 329 226 332 204C338 164 344 112 326 88C310 68 272 72 250 92Z";
const pulp = "M250 158C240 142 214 132 208 146C202 162 212 190 208 226C202 290 198 360 207 416C211 424 213 414 212 404C212 350 218 290 236 262C244 252 256 252 264 262C282 290 288 350 288 404C287 414 289 424 293 416C302 360 298 290 292 226C288 190 298 162 292 146C286 132 260 142 250 158Z";

export function ToothSection() {
  const [on, setOn] = useState<Id>("pulp");
  const part = toothParts.find((p) => p.id === on)!;
  const cls = (id: Id) => `part ${id}${on === id ? " on" : ""}`;
  return (
    <div className="xray">
      <svg viewBox="0 0 500 480" role="group" aria-label="Cut-through drawing of a tooth">
        <path className={cls("bone")} onClick={() => setOn("bone")} d="M24 300Q70 276 128 288L372 288Q430 276 476 300V466Q476 478 464 478H36Q24 478 24 466Z" />
        <path className={cls("gum")} onClick={() => setOn("gum")} d="M24 252Q60 214 118 216Q142 216 152 236L164 306Q90 290 24 322ZM476 252Q440 214 382 216Q358 216 348 236L336 306Q410 290 476 322Z" />
        <path className="root" d={outer} />
        <clipPath id="crown"><rect x="100" y="20" width="300" height="222" /></clipPath>
        <path className={cls("enamel")} onClick={() => setOn("enamel")} d={outer} clipPath="url(#crown)" />
        <path className={cls("dentine")} onClick={() => setOn("dentine")} d={dentine} />
        <path className={cls("pulp")} onClick={() => setOn("pulp")} d={pulp} />
        {toothParts.map((p) => { const a = pins[p.id]; return (
          <g key={p.id} className={`pin${on === p.id ? " on" : ""}`} role="button" tabIndex={0} aria-pressed={on === p.id} aria-label={p.name} onClick={() => setOn(p.id)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOn(p.id); } }}>
            <path pathLength={1} d={`M${a.x} ${a.y}L${a.lx} ${a.ly}`} /><circle cx={a.x} cy={a.y} r="4.500" />
            <rect x={a.lx - 46} y={a.ly - 18} width="92" height="36" rx="6" /><text x={a.lx} y={a.ly}>{p.name}</text>
          </g>); })}
      </svg>
      <div className="about" aria-live="polite"><div key={on}>
        <h3>{part.name}</h3><p>{part.what}</p>
        <p><b>What you might notice:</b> {part.sign.charAt(0).toLowerCase() + part.sign.slice(1)}.</p>
        <Link href={`/treatments/${part.treatment}`}>See {treatmentName(part.treatment).toLowerCase()}</Link>
      </div></div>
    </div>);
}

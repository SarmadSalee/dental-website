import { clinic } from "@clinic/shared";

/** The clinic's photo when there is one, otherwise a drawing of a treatment room. */
export function ClinicRoom() {
  if (clinic.photo) return <div className="room"><img src={clinic.photo} alt={`Inside ${clinic.name}`} /></div>;
  return (
    <div className="room"><svg viewBox="0 0 900 760" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Drawing of a treatment room with a dental chair, a lamp and a tall arched window">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9dcde" /><stop offset="1" stopColor="#e6f0f0" /></linearGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7fbfb" /><stop offset="1" stopColor="#fdf6e8" /></linearGradient>
        <linearGradient id="seat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b6f7a" /><stop offset="1" stopColor="#0f4e58" /></linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id="pane"><path d="M112 610V262a116 116 0 0 1 232 0V610Z" /></clipPath>
      </defs>
      <rect width="900" height="760" fill="url(#wall)" />
      {/* window */}
      <path d="M96 610V262a132 132 0 0 1 264 0V610Z" fill="#f4f8f8" /><path d="M112 610V262a116 116 0 0 1 232 0V610Z" fill="url(#sky)" />
      <g clipPath="url(#pane)" fill="#fff">
        <path className="r-cloud" d="M130 262q4-20 24-18q10-22 32-12q20-6 24 14q18 0 18 16Z" /><path className="r-cloud" d="M222 356q4-16 20-14q8-18 26-10q16-4 20 12q14 0 14 12Z" />
      </g>
      <g clipPath="url(#pane)"><path className="r-hill" stroke="#a9c6bd" strokeWidth="14" d="M112 520q40-46 84-20q34-52 82-14q34-20 66 4V610H112Z" fill="#a9c6bd" /></g><path d="M112 560q60-34 118-6t114-10V610H112Z" fill="#8bb0a5" />
      <path d="M228 146V610M112 300H344M112 455H344" stroke="#f4f8f8" strokeWidth="8" /><rect x="84" y="606" width="288" height="14" rx="2" fill="#fff" />
      {/* light on the wall and floor */}
      <rect y="640" width="900" height="120" fill="#b3cbce" /><rect y="632" width="900" height="10" fill="#f4f8f8" />
      <path d="M170 760L250 642H470L520 760Z" fill="#d9e7e6" opacity=".7" />
      {/* cabinet */}
      <rect x="690" y="430" width="240" height="202" fill="#f4f8f8" /><rect x="678" y="418" width="260" height="14" fill="#0c363f" />
      <path d="M690 498H930M690 565H930M812 432V632" stroke="#c5d7d9" strokeWidth="3" />{[465, 532, 598].map((y) => <path key={y} d={`M738 ${y}h28M848 ${y}h28`} stroke="#c39a58" strokeWidth="5" strokeLinecap="round" />)}
      <path d="M748 418V366q0-16 16-16h14q14 0 14 14" fill="none" stroke="#c39a58" strokeWidth="8" strokeLinecap="round" />
      <path d="M852 418l-8-58h48l-8 58Z" fill="#fff" /><path className="r-leaf" d="M868 360q-34-40-30-86q30 30 30 86q-6-66 26-112q18 58-26 112q14-46 48-58q-4 44-48 58Z" fill="#4e8578" />
      {/* framed tooth */}
      <rect x="700" y="150" width="120" height="150" fill="#fff" stroke="#c39a58" strokeWidth="4" /><path transform="translate(729 188) scale(2.2)" fill="#0f5a64" d="M7 1c3 0 4 1.600 7 1.600S18 1 21 1c4 0 6 3.500 6 8 0 7-3 9-3.600 14-.4 3.500-1.200 6-3 6-3 0-2-9-6.400-9s-3.400 9-6.400 9c-1.800 0-2.600-2.500-3-6C4 18 1 16 1 9c0-4.500 2-8 6-8Z" />
      <path className="r-glint" d="M788 182l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="#c39a58" opacity="0" />
      {/* lamp */}
      <path d="M548 0V96" stroke="#f9fcfc" strokeWidth="14" />
      <g className="r-lamp"><path d="M548 96L446 186" stroke="#f9fcfc" strokeWidth="14" strokeLinecap="round" />
      <path className="r-beam" d="M392 226L250 480H610L478 200Z" fill="url(#beam)" /><g transform="rotate(-16 434 206)"><rect x="372" y="184" width="124" height="34" rx="15" fill="#fbfdfd" /><rect x="386" y="212" width="96" height="9" rx="4" fill="#f6e6c4" /><circle cx="434" cy="186" r="10" fill="#c39a58" /></g></g>
      <circle cx="548" cy="96" r="13" fill="#c39a58" />
      <g fill="#fff">{[[380, 330, 3], [430, 400, 2.5], [470, 300, 3], [405, 440, 2], [500, 420, 3], [350, 420, 2.5]].map(([x, y, r], i) => <circle key={i} className="r-mote" style={{ "--i": i } as React.CSSProperties} cx={x} cy={y} r={r} opacity="0" />)}</g>
      {/* chair */}
      <ellipse cx="478" cy="706" rx="190" ry="15" fill="#7fa1a5" opacity=".55" />
      <rect x="392" y="684" width="172" height="20" rx="10" fill="#0c363f" /><path d="M446 684L454 588H512L522 684Z" fill="#fbfdfd" /><path d="M448 660H520" stroke="#c39a58" strokeWidth="5" />
      <g className="r-chair"><path d="M372 566H590q16 0 16 14t-16 14H396Z" fill="#fbfdfd" />
      <g fill="url(#seat)"><path d="M250 372q14-12 30 0L414 528q12 18-2 32t-34 4L236 412q-10-24 14-40Z" /><path d="M372 520H574q30 0 32 24t-26 26H392q-26 0-30-22t10-28Z" /><path d="M570 522q18-6 34 6L742 604q16 12 8 26t-26 8L572 570Z" /><path d="M196 330q22-18 42 2l24 28q8 14-4 26t-26 0L190 362q-12-18 6-32Z" /></g>
      <path d="M262 392L396 542M392 538H574L726 618" fill="none" stroke="#5fa0a8" strokeWidth="3" opacity=".7" />
      <path d="M420 500q0-14 14-14h72q12 0 12 11t-12 11h-62v18h-24Z" fill="#fbfdfd" />
      </g>
      {/* tray */}
      <path d="M640 690V474H590" fill="none" stroke="#fbfdfd" strokeWidth="11" strokeLinejoin="round" /><rect x="608" y="684" width="64" height="12" rx="6" fill="#0c363f" /><rect x="528" y="462" width="104" height="11" rx="4" fill="#fbfdfd" stroke="#a9c1c4" strokeWidth="1.500" /><path d="M544 458h34M586 458h28" stroke="#6f949a" strokeWidth="4" strokeLinecap="round" />
    </svg></div>);
}

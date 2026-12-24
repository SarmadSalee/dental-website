const tooth = "M7 1c3 0 4 1.600 7 1.600S18 1 21 1c4 0 6 3.500 6 8 0 7-3 9-3.600 14-.4 3.500-1.200 6-3 6-3 0-2-9-6.400-9s-3.400 9-6.400 9c-1.800 0-2.600-2.500-3-6C4 18 1 16 1 9c0-4.500 2-8 6-8Z";
const cap = "M7 1c3 0 4 1.600 7 1.600S18 1 21 1c4 0 6 3.500 6 8 0 2-.3 3.600-.7 5H1.700C1.300 12.600 1 11 1 9c0-4.500 2-8 6-8Z";
const fill = { fill: "currentColor", stroke: "none" } as const;

/* One tooth, changed by what the treatment does to it. */
const marks: Record<string, React.ReactNode> = {
  checkup: <><path d={tooth} /><path d="m9 10 4 4 7-7" /></>,
  filling: <><path d={tooth} /><path {...fill} d="M15 5.500c3-.8 6 .8 6 3.800s-2 5.200-4.800 5.200-4.700-2-4.700-4.500 1.300-3.900 3.500-4.500Z" /></>,
  "root-canal": <><path d={tooth} /><path d="M10 8c1.500 2 6.500 2 8 0M10 8c.8 5-.5 11-2 16M18 8c-.8 5 .5 11 2 16" /></>,
  crown: <><path d={tooth} /><path {...fill} d={cap} /></>,
  implant: <><path d={cap} /><path d="M14 14v15M9.500 18h9M10.500 22h7M11.500 26h5" /></>,
  aligners: <><path d={tooth} /><path d="M-3 11h34" /><rect {...fill} x="9.500" y="6.500" width="9" height="9" rx="1.500" /></>,
  whitening: <><path d={tooth} /><path {...fill} d="m14 4.500 1.700 4.800L20.500 11l-4.800 1.700L14 17.500l-1.700-4.800L7.500 11l4.800-1.700Z" /></>,
  kids: <><path d={tooth} /><path d="M9.500 12c2 3 7 3 9 0" /><circle {...fill} cx="10" cy="8" r="1.300" /><circle {...fill} cx="18" cy="8" r="1.300" /></>,
};

export const TreatmentIcon = ({ id }: { id: string }) =>
  <svg viewBox="-4 -1 36 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round">{marks[id] ?? <path d={tooth} />}</svg>;

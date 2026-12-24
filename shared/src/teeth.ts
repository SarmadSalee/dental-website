/** FDI tooth numbers in the order a dentist sees them, patient's right to left. */
export const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const allTeeth = [...upperTeeth, ...lowerTeeth];

const kinds = ["", "central incisor", "lateral incisor", "canine", "first premolar", "second premolar", "first molar", "second molar", "wisdom tooth"];

export const toothName = (n: number) => {
  const q = Math.floor(n / 10);
  return `${q <= 2 ? "Upper" : "Lower"} ${q === 1 || q === 4 ? "right" : "left"} ${kinds[n % 10]}`;
};

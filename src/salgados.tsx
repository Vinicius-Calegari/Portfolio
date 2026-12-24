import type { Produto } from "./domain";

/* Pictures of each kind of salgado, used while a flavor has no photo.
   /salgados/<kind>.webp is the large one; /salgados/pilha.webp holds three
   variants of every kind (one row per kind, in KINDS order) for the piles. */

export const KINDS = [
  "coxinha",
  "kibe",
  "risole",
  "bolinha",
  "enroladinho",
  "pastel",
  "croquete",
] as const;
export type Kind = (typeof KINDS)[number];

export const ATLAS = { src: "/salgados/pilha.webp", cell: 180, variants: 3 };

type Point = [number, number];
const ring = (rx: number, ry: number, n = 14): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [50 + Math.cos(a) * rx, 50 + Math.sin(a) * ry];
  });

/** Convex outlines for the physics, in a 100 × 100 box. */
export const HULLS: Record<Kind, Point[]> = {
  coxinha: [
    [50, 6], [58, 14], [72, 35], [81, 56], [80, 74], [70, 88],
    [50, 95], [30, 88], [20, 74], [19, 56], [28, 35], [42, 14],
  ],
  kibe: [
    [4, 50], [16, 37], [32, 28], [50, 25], [68, 28], [84, 37],
    [96, 50], [84, 63], [68, 72], [50, 75], [32, 72], [16, 63],
  ],
  risole: [
    [6, 78], [7, 62], [16, 40], [33, 24], [50, 20], [67, 24],
    [84, 40], [93, 62], [94, 78], [90, 82], [10, 82],
  ],
  bolinha: ring(36.5, 36.5),
  enroladinho: [
    [3, 50], [8, 40], [16, 31], [50, 28], [84, 31], [92, 40],
    [97, 50], [92, 60], [84, 69], [50, 72], [16, 69], [8, 60],
  ],
  pastel: [
    [5, 26], [10, 21], [90, 21], [95, 26], [95, 74], [90, 79], [10, 79], [5, 74],
  ],
  croquete: [
    [4, 50], [9, 36], [25, 29], [75, 29], [91, 36], [96, 50],
    [91, 64], [75, 71], [25, 71], [9, 64],
  ],
};

const NAMES: [RegExp, Kind][] = [
  [/coxinha/, "coxinha"],
  [/[kq]u?ibe/, "kibe"],
  [/ris+ol/, "risole"],
  [/enrolad|salsicha/, "enroladinho"],
  [/past[eé]l/, "pastel"],
  [/bol(inh|et)|queijo/, "bolinha"],
];

/** Picks the picture from the flavor's name; unknown flavors get a croquete. */
export function kindOf(product: Pick<Produto, "nome"> | undefined): Kind {
  const name = (product?.nome || "").toLowerCase();
  return NAMES.find(([re]) => re.test(name))?.[1] || "croquete";
}

export const salgadoSrc = (kind: Kind) => `/salgados/${kind}.webp`;

export function SalgadoImage({ kind }: { kind: Kind }) {
  return <img src={salgadoSrc(kind)} width={320} height={320} alt="" />;
}

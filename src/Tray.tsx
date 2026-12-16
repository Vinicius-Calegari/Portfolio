import type { CSSProperties } from "react";

/* A tray of salgados: one piece per unit of the order (up to 100 pieces),
   filled with each flavor's colour as the customer picks quantities. */

// Golden, crust and herb tones: one per flavor, in catalog order.
export const FLAVOR_COLORS = [
  "#E9A12B",
  "#B9551C",
  "#F3CB6A",
  "#7A3414",
  "#D9822F",
  "#6F7E2C",
  "#C9402A",
  "#A8743A",
];

export const flavorColor = (index: number) =>
  FLAVOR_COLORS[((index % FLAVOR_COLORS.length) + FLAVOR_COLORS.length) % FLAVOR_COLORS.length];

/* Four silhouettes, so the tray reads as food and not as a chart:
   drop (coxinha-like), oval, ball and half-moon. Purely decorative. */
const SHAPES = [
  "M12 2.5c3.2 4.6 7 8.3 7 12.4A7 7 0 0 1 5 14.9c0-4.1 3.8-7.8 7-12.4Z",
  "M12 5c5 0 9 3.1 9 7s-4 7-9 7-9-3.1-9-7 4-7 9-7Z",
  "M12 4.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15Z",
  "M3.5 15.5a8.5 8.5 0 0 1 17 0Z",
];

export interface TraySlice {
  key: string;
  color: string;
  quantity: number;
}

export default function Tray({
  total,
  slices,
  animate = false,
  label,
}: {
  total: number;
  slices: TraySlice[];
  animate?: boolean;
  label?: string;
}) {
  const cells = Math.max(1, Math.min(100, Math.round(total) || 1));
  const perCell = total > 100 ? total / 100 : 1;
  // Turn quantities into filled cells, in the order the flavors were chosen.
  const colors: (string | null)[] = [];
  for (const s of slices) {
    const n = Math.round(s.quantity / perCell);
    for (let i = 0; i < n && colors.length < cells; i++) colors.push(s.color);
  }
  while (colors.length < cells) colors.push(null);
  return (
    <div
      className={`tray${animate ? " tray--animate" : ""}`}
      role="img"
      aria-label={label}
    >
      <div className="tray__grid">
        {colors.map((color, i) => (
          <svg
            key={i}
            className={color ? "piece is-filled" : "piece"}
            viewBox="0 0 24 24"
            style={
              {
                "--c": color || undefined,
                "--i": i,
                transform: `rotate(${((i * 37) % 50) - 25}deg)`,
              } as CSSProperties
            }
            aria-hidden="true"
          >
            <path d={SHAPES[(i * 7 + (i >> 3)) % SHAPES.length]} />
          </svg>
        ))}
      </div>
      {perCell > 1 && (
        <p className="tray__scale">
          Cada peça representa {perCell.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} salgados.
        </p>
      )}
    </div>
  );
}

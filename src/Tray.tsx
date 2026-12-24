import type { CSSProperties } from "react";
import { SalgadoImage } from "./salgados";
import type { Kind } from "./salgados";

/* The order form's tray: one piece per unit (up to 100 pieces), filled with
   each flavor's salgado as the customer picks quantities. */

export interface TraySlice {
  key: string;
  kind: Kind;
  quantity: number;
}

export default function Tray({
  total,
  slices,
  label,
}: {
  total: number;
  slices: TraySlice[];
  label?: string;
}) {
  const cells = Math.max(1, Math.min(100, Math.round(total) || 1));
  const perCell = total > 100 ? total / 100 : 1;
  // Turn quantities into filled cells, in the order the flavors were chosen.
  const kinds: (Kind | null)[] = [];
  for (const s of slices) {
    const n = Math.round(s.quantity / perCell);
    for (let i = 0; i < n && kinds.length < cells; i++) kinds.push(s.kind);
  }
  while (kinds.length < cells) kinds.push(null);
  return (
    <div className="tray" role="img" aria-label={label}>
      <div className="tray__grid">
        {kinds.map((kind, i) => (
          <span
            key={i}
            className={kind ? "piece is-filled" : "piece"}
            style={{ "--turn": `${((i * 37) % 50) - 25}deg` } as CSSProperties}
          >
            {kind && <SalgadoImage kind={kind} />}
          </span>
        ))}
      </div>
      {perCell > 1 && (
        <p className="tray__scale">
          Cada peça representa{" "}
          {perCell.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} salgados.
        </p>
      )}
    </div>
  );
}

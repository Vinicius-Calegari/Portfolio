import type { DraftGrupo, Produto } from "./domain";

/** Next quantity when the customer taps "+": the minimum first, then by the step. */
export const nextQuantity = (p: Produto, count: number) =>
  count
    ? count + p.multiplo
    : Math.ceil(p.quantidade_minima / p.multiplo) * p.multiplo;

/** Previous quantity when the customer taps "−": below the minimum it goes to zero. */
export const previousQuantity = (p: Produto, count: number) =>
  count - p.multiplo < p.quantidade_minima ? 0 : count - p.multiplo;

export const chosenIn = (g: DraftGrupo) =>
  g.itens.reduce((sum, i) => sum + i.quantidade, 0);

export function withQuantity(g: DraftGrupo, id: string, n: number): DraftGrupo {
  return {
    ...g,
    itens: [
      ...g.itens.filter((i) => i.produto_id !== id),
      ...(n ? [{ produto_id: id, quantidade: n }] : []),
    ],
  };
}

/** Reads the box assembled on the home page from the navigation state. */
export function draftFromState(state: unknown): DraftGrupo | null {
  const g = (state as { grupo?: DraftGrupo } | null)?.grupo;
  if (!g || !Number.isInteger(g.tamanho_total) || g.tamanho_total <= 0) return null;
  if (!Array.isArray(g.itens)) return null;
  const valid = g.itens.every(
    (i) =>
      typeof i?.produto_id === "string" &&
      Number.isInteger(i.quantidade) &&
      i.quantidade > 0,
  );
  return valid && chosenIn(g) <= g.tamanho_total
    ? { tamanho_total: g.tamanho_total, itens: g.itens }
    : null;
}

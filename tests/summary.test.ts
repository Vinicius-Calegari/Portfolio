import { describe, expect, it } from "vitest";
import { summary } from "../src/domain";
import type { Pedido } from "../src/domain";

const base = {
  numero: 7,
  nome_cliente: "Ana",
  grupos_pedido: [
    { itens_pedido: [{ quantidade: 100, nome_produto: "Bolinho" }] },
  ],
  data_entrega: "2026-12-20",
  horario: "10:00:00",
  tipo: "entrega",
  endereco: { rua: "Rua A", numero: "1", bairro: "Centro", cidade: "Ferros", uf: "MG", cep: "", complemento: "" },
  subtotal: 9000,
  desconto: 0,
  frete_modo: "nenhum",
  frete_valor: 0,
  total: 9000,
  forma_pagamento: "dinheiro",
  pagar_depois: false,
  precisa_troco: false,
  pago: false,
  observacoes: "",
} as unknown as Pedido;

describe("resumo do pedido", () => {
  it("omite a referência quando ela não foi informada", () => {
    const text = summary({ ...base, ponto_referencia: "" });
    expect(text).toContain("Rua A, 1");
    expect(text).not.toContain("Referência");
  });
  it("mostra a referência quando informada", () => {
    expect(summary({ ...base, ponto_referencia: "Portão azul" })).toContain(
      "Referência: Portão azul",
    );
  });
});

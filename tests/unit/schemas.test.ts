import { describe, expect, it } from "vitest";
import {
  registerRequestSchema,
  loginRequestSchema,
} from "../../src/schemas/authSchemas.js";
import {
  createGastoRequestSchema,
  gastoListRequestSchema,
  updateGastoRequestSchema,
} from "../../src/schemas/gastoSchemas.js";

describe("Schemas puros", () => {
  it("normaliza e-mail no cadastro", () => {
    const result = registerRequestSchema.parse({
      body: {
        nome: "Larissa",
        email: " TESTE@Example.COM ",
        senha: "SenhaSegura123",
      },
    });
    expect(result.body.email).toBe("teste@example.com");
  });

  it("rejeita cadastro com e-mail inválido", () => {
    expect(() =>
      registerRequestSchema.parse({
        body: { nome: "Larissa", email: "invalido", senha: "SenhaSegura123" },
      }),
    ).toThrow();
  });

  it("rejeita senha menor que oito caracteres", () => {
    expect(() =>
      loginRequestSchema.parse({
        body: { email: "teste@example.com", senha: "123" },
      }),
    ).toThrow();
  });

  it("aceita gasto com data real", () => {
    const result = createGastoRequestSchema.parse({
      body: {
        nome: "Mercado",
        valor: 150,
        categoriaId: 1,
        formaPagamentoId: 1,
        data: "2026-11-04",
      },
    });
    expect(result.body.data).toBeInstanceOf(Date);
  });

  it("rejeita data impossível", () => {
    expect(() =>
      createGastoRequestSchema.parse({
        body: {
          nome: "Mercado",
          valor: 10,
          categoriaId: 1,
          formaPagamentoId: 1,
          data: "2026-02-30",
        },
      }),
    ).toThrow();
  });

  it("exige mês e ano juntos", () => {
    expect(() =>
      gastoListRequestSchema.parse({ query: { mes: "11" } }),
    ).toThrow();
  });

  it("rejeita mês fora de 1 a 12", () => {
    expect(() =>
      gastoListRequestSchema.parse({ query: { mes: "13", ano: "2026" } }),
    ).toThrow();
  });

  it("aceita atualização parcial válida", () => {
    const result = updateGastoRequestSchema.parse({
      params: { id: "1" },
      body: { valor: 25, data: "2026-11-04" },
    });
    expect(result.body.valor).toBe(25);
  });

  it("rejeita atualização vazia", () => {
    expect(() =>
      updateGastoRequestSchema.parse({
        params: { id: "1" },
        body: {},
      }),
    ).toThrow();
  });
});

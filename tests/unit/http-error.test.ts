import { describe, expect, it } from "vitest";
import { HttpError } from "../../src/errors/HttpError.js";

describe("HttpError", () => {
  it("preserva status e mensagem", () => {
    const error = new HttpError(401, "Token não fornecido");
    expect(error.status).toBe(401);
    expect(error.message).toBe("Token não fornecido");
  });

  it("preserva campo associado ao erro", () => {
    const error = new HttpError(409, "E-mail já cadastrado", "email");
    expect(error.field).toBe("email");
  });
});

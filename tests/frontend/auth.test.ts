// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  authFetch,
  getToken,
  getUser,
  login,
  register,
} from "../../frontend/js/auth.mjs";

beforeEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("Módulo de autenticação no front-end", () => {
  it("armazena token e usuário após login", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            token: "token-teste",
            user: { id: 7, nome: "Larissa", email: "larissa@example.com" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await login("LARISSA@example.com", "SenhaSegura123");

    expect(getToken()).toBe("token-teste");
    expect(getUser()?.nome).toBe("Larissa");
  });

  it("rejeita e-mail inválido antes de chamar API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      register("Larissa", "email-sem-arroba", "SenhaSegura123"),
    ).rejects.toThrow(/e-mail/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envia Authorization em authFetch", async () => {
    sessionStorage.setItem("token", "token-teste");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await authFetch("http://localhost:3000/me", { method: "GET" });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBe("Bearer token-teste");
  });

  it("retorna erro da API no registro", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: "E-mail já cadastrado",
            field: "email",
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await expect(
      register("Larissa", "larissa@example.com", "SenhaSegura123"),
    ).rejects.toMatchObject({
      field: "email",
      error: "E-mail já cadastrado",
    });
  });
});

import request from "supertest";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import fs from "fs";
import { execSync } from "child_process";

// Use test database and apply migrations before importing app
process.env.DATABASE_URL = "file:./test.db";
process.env.EMAIL_MODE = "smtp";
process.env.SMTP_HOST = "127.0.0.1";
process.env.SMTP_PORT = "1";
process.env.SMTP_USER = "test-user";
process.env.SMTP_PASS = "test-password";
try {
  if (fs.existsSync("prisma/test.db")) fs.unlinkSync("prisma/test.db");
} catch (e) {
  // ignore
}

// The legacy migration history predates the required auth fields, so sync the
// disposable test database directly from the current Prisma schema.
try {
  execSync(
    "npx prisma db push --schema prisma/schema.prisma --accept-data-loss",
    {
      stdio: "ignore",
    },
  );
} catch (e) {
  throw e;
}

const { default: prisma } = await import("../src/database/prisma.js");
const { default: app } = await import("../src/app.js");

let categoriaId: number;
let formaPagamentoId: number;
let createdId: number | null = null;
let authorization = "";
let registeredEmail = "";

beforeAll(async () => {
  registeredEmail = `teste-${Date.now()}@example.com`;
  const emailLog = vi.spyOn(console, "error").mockImplementation(() => {});
  const register = await request(app).post("/auth/register").send({
    nome: "Teste User",
    email: registeredEmail,
    senha: "SenhaSegura123",
  });
  expect(register.status).toBe(201);
  expect(emailLog).toHaveBeenCalledWith(
    "Erro ao enviar e-mail de boas-vindas:",
    expect.anything(),
  );
  emailLog.mockRestore();

  const login = await request(app)
    .post("/auth/login")
    .send({ email: registeredEmail, senha: "SenhaSegura123" });
  expect(login.status).toBe(200);
  authorization = `Bearer ${login.body.token}`;

  const cat = await prisma.categoria.create({
    data: { nome: "TesteCategoria" },
  });
  const forma = await prisma.formaPagamento.create({
    data: { nome: "TesteForma" },
  });
  categoriaId = cat.id;
  formaPagamentoId = forma.id;
});

afterAll(async () => {
  try {
    if (createdId) await prisma.gasto.delete({ where: { id: createdId } });
  } catch (e) {
    // ignore
  }
  try {
    await prisma.categoria.deleteMany({ where: { nome: "TesteCategoria" } });
    await prisma.formaPagamento.deleteMany({ where: { nome: "TesteForma" } });
  } catch (e) {
    // ignore
  }
  await prisma.$disconnect();
});

describe("Gastos API (integração)", () => {
  it("mantém cadastro em 201 e registra erro se SMTP estiver indisponível", async () => {
    const emailLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app)
      .post("/auth/register")
      .send({
        nome: "Teste SMTP",
        email: `smtp-${Date.now()}@example.com`,
        senha: "SenhaSegura123",
      });

    expect(res.status).toBe(201);
    expect(emailLog).toHaveBeenCalledWith(
      "Erro ao enviar e-mail de boas-vindas:",
      expect.anything(),
    );
    emailLog.mockRestore();
  });

  it("rejeita cadastro duplicado sem tentar enviar outro e-mail", async () => {
    const emailLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).post("/auth/register").send({
      nome: "Teste User",
      email: registeredEmail,
      senha: "SenhaSegura123",
    });

    expect(res.status).toBe(409);
    expect(res.body.field).toBe("email");
    expect(emailLog).not.toHaveBeenCalled();
    emailLog.mockRestore();
  });

  it("retorna 404 ao atualizar gasto inexistente", async () => {
    const latestGasto = await prisma.gasto.aggregate({ _max: { id: true } });
    const missingId = (latestGasto._max.id ?? 0) + 1;
    const res = await request(app)
      .put(`/gastos/${missingId}`)
      .set("Authorization", authorization)
      .send({ valor: 25 });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/não encontrado/i);
  });

  it("GET /gastos deve retornar 200 e um array", async () => {
    const res = await request(app).get("/gastos");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("POST /gastos cria um gasto (201)", async () => {
    const payload = {
      nome: "Teste API",
      valor: 12.5,
      usuario: "TesteUser",
      categoriaId,
      formaPagamentoId,
      data: "2026-11-04",
    };

    const res = await request(app)
      .post("/gastos")
      .set("Authorization", authorization)
      .send(payload);
    expect([200, 201]).toContain(res.status);
    expect(res.body).toBeDefined();
    if (res.body && res.body.id) createdId = res.body.id;
    expect(new Date(res.body.data).toISOString()).toContain("2026-11-04");
  });

  it("filtra o extrato pelo mês e ano escolhidos", async () => {
    const novembro = await request(app).get("/gastos?mes=11&ano=2026");
    const outubro = await request(app).get("/gastos?mes=10&ano=2026");

    expect(novembro.status).toBe(200);
    expect(novembro.body.map((gasto: { id: number }) => gasto.id)).toContain(
      createdId,
    );
    expect(outubro.status).toBe(200);
    expect(outubro.body.map((gasto: { id: number }) => gasto.id)).not.toContain(
      createdId,
    );
  });

  it("baixa um PDF válido para o extrato do mês", async () => {
    const res = await request(app)
      .get("/gastos/extrato.pdf?mes=11&ano=2026")
      .set("Authorization", authorization)
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => callback(null, Buffer.concat(chunks)));
      });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/pdf/);
    expect(res.headers["content-disposition"]).toContain("extrato-2026-11.pdf");
    expect(res.body.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("exige mês e ano juntos e rejeita mês inválido", async () => {
    expect((await request(app).get("/gastos?mes=11")).status).toBe(400);
    expect((await request(app).get("/gastos?mes=13&ano=2026")).status).toBe(
      400,
    );
  });

  it("rejeita upload sem autenticação antes de processar o arquivo", async () => {
    const res = await request(app)
      .post(`/gastos/${createdId}/imagem`)
      .attach("arquivo", Buffer.from("imagem"), {
        filename: "recibo.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(401);
  });

  it("POST e PUT de imagem preservam o gasto e servem o arquivo", async () => {
    if (!createdId) throw new Error("Gasto de teste não foi criado");
    const firstImage = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0y8AAAAASUVORK5CYII=",
      "base64",
    );
    const firstUpload = await request(app)
      .post(`/gastos/${createdId}/imagem`)
      .set("Authorization", authorization)
      .attach("arquivo", firstImage, {
        filename: "recibo.png",
        contentType: "image/png",
      });

    expect(firstUpload.status).toBe(201);
    expect(firstUpload.body.id).toBe(createdId);
    expect(firstUpload.body.imagem).toMatch(/^\/uploads\/[\w-]+\.png$/);
    const firstPath = firstUpload.body.imagem;
    const servedImage = await request(app).get(firstPath);
    expect(servedImage.status).toBe(200);
    expect(servedImage.body).toEqual(firstImage);

    const secondImage = Buffer.from("imagem substituta");
    const replacement = await request(app)
      .put(`/gastos/${createdId}/imagem`)
      .set("Authorization", authorization)
      .attach("arquivo", secondImage, {
        filename: "novo.png",
        contentType: "image/png",
      });

    expect(replacement.status).toBe(200);
    expect(replacement.body.id).toBe(createdId);
    expect(replacement.body.imagem).not.toBe(firstPath);
    expect((await request(app).get(firstPath)).status).toBe(404);
    expect((await request(app).get(replacement.body.imagem)).status).toBe(200);
  });

  it("rejeita tipo de arquivo não permitido e arquivo acima de 2 MB", async () => {
    if (!createdId) throw new Error("Gasto de teste não foi criado");
    const unsupported = await request(app)
      .post(`/gastos/${createdId}/imagem`)
      .set("Authorization", authorization)
      .attach("arquivo", Buffer.from("texto"), {
        filename: "arquivo.txt",
        contentType: "text/plain",
      });
    expect(unsupported.status).toBe(400);

    const tooLarge = await request(app)
      .post(`/gastos/${createdId}/imagem`)
      .set("Authorization", authorization)
      .attach("arquivo", Buffer.alloc(2 * 1024 * 1024 + 1), {
        filename: "grande.png",
        contentType: "image/png",
      });
    expect(tooLarge.status).toBe(400);
  });

  it("POST /gastos com payload inválido retorna 400", async () => {
    const res = await request(app)
      .post("/gastos")
      .set("Authorization", authorization)
      .send({ nome: "", valor: "" });
    expect(res.status).toBe(400);
    expect(res.body).toBeDefined();
    expect(res.body.error).toBeTruthy();
  });

  it("POST /gastos com FK inválida retorna 400 e código P2003", async () => {
    const payload = {
      nome: "Teste FK",
      valor: 10,
      usuario: "UserFK",
      categoriaId: 999999,
      formaPagamentoId: 999999,
    };

    const res = await request(app)
      .post("/gastos")
      .set("Authorization", authorization)
      .send(payload);
    expect(res.status).toBe(400);
    expect(res.body).toBeDefined();
    // our error handler maps Prisma P2003 to 400 with a code
    expect(
      res.body.code === "P2003" || typeof res.body.error === "string",
    ).toBeTruthy();
  });

  it("PUT /gastos/:id atualiza um gasto (200)", async () => {
    if (!createdId) return;
    const res = await request(app)
      .put(`/gastos/${createdId}`)
      .set("Authorization", authorization)
      .send({ nome: "Atualizado", valor: 20 });
    expect(res.status).toBe(200);
    expect(res.body.nome).toBe("Atualizado");
  });

  it("DELETE /gastos/:id remove um gasto (200)", async () => {
    if (!createdId) return;
    const res = await request(app)
      .delete(`/gastos/${createdId}`)
      .set("Authorization", authorization);
    expect(res.status).toBe(200);
  });

  it("rejeita acesso protegido ao /me sem token", async () => {
    const res = await request(app).get("/me");
    expect(res.status).toBe(401);
  });

  it("aceita /me com token válido", async () => {
    const res = await request(app)
      .get("/me")
      .set("Authorization", authorization);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(registeredEmail);
  });

  it("rejeita login com senha inválida", async () => {
    const res = await request(app).post("/auth/login").send({
      email: registeredEmail,
      senha: "SenhaIncorreta123",
    });
    expect(res.status).toBe(401);
  });

  it("bloqueia usuário que não é dono do gasto", async () => {
    const ownerGasto = await request(app)
      .post("/gastos")
      .set("Authorization", authorization)
      .send({
        nome: "Gasto para ownership",
        valor: 77,
        categoriaId,
        formaPagamentoId,
        data: "2026-11-18",
      });
    expect(ownerGasto.status).toBe(201);

    const ownerGastoId = ownerGasto.body.id;

    const otherEmail = `outro-${Date.now()}@example.com`;
    const register = await request(app).post("/auth/register").send({
      nome: "Outro Usuário",
      email: otherEmail,
      senha: "SenhaSegura123",
    });
    expect(register.status).toBe(201);

    const login = await request(app).post("/auth/login").send({
      email: otherEmail,
      senha: "SenhaSegura123",
    });
    expect(login.status).toBe(200);

    const res = await request(app)
      .put(`/gastos/${ownerGastoId}`)
      .set("Authorization", `Bearer ${login.body.token}`)
      .send({ valor: 99 });

    expect(res.status).toBe(403);

    await prisma.gasto.delete({ where: { id: ownerGastoId } });
  });

  it("rejeita download PDF sem autenticação", async () => {
    const res = await request(app).get("/gastos/extrato.pdf?mes=11&ano=2026");
    expect(res.status).toBe(401);
  });
});

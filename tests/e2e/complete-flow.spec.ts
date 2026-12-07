import { test, expect } from "@playwright/test";

const email = `e2e-${Date.now()}@example.com`;

test("cadastro automático, gasto, extrato mensal e PDF", async ({ page }) => {
  await page.goto("/frontend/cadastro.html");

  await page.getByLabel("Nome").fill("Usuária E2E");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("SenhaSegura123");
  await page.getByLabel("Confirmar senha").fill("SenhaSegura123");
  await page.getByRole("button", { name: "Criar conta e entrar" }).click();

  await expect(page).toHaveURL(/tela2\.html/);
  await expect(
    page.getByRole("heading", { name: "Adicionar Gasto" }),
  ).toBeVisible();

  await page.getByLabel("Nome do gasto").fill("Mercado E2E");
  await page.getByLabel("Valor").fill("125");
  await page.getByLabel("Data do gasto").fill("2026-11-18");
  await page.getByLabel("Nome do usuário").fill("Usuária E2E");
  await page.getByRole("button", { name: "Alimentação" }).click();
  await page.getByRole("button", { name: "Pix" }).click();
  await page.getByRole("button", { name: "Salvar" }).click();

  await expect(page).toHaveURL(/tela3\.html/);
  await expect(page.getByText("Mercado E2E")).toBeVisible();
  await expect(page.getByText(/Total: R\$|Total:/)).toBeVisible();

  await page.getByLabel("Mês").selectOption("11");
  await page.getByLabel("Ano").fill("2026");
  await page.getByRole("button", { name: "Consultar extrato" }).click();
  await expect(page.getByText("Mercado E2E")).toBeVisible();
  await expect(page.getByText("18/11/2026")).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Salvar em PDF" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("extrato-2026-11.pdf");
});

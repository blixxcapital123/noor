import { expect, test, type Page } from "@playwright/test";
const video = (p: Page) => p.locator("video").evaluate((v: HTMLVideoElement) => ({ t: v.currentTime, paused: v.paused, w: v.videoWidth, d: v.duration }));
test.describe.serial("jornada da família", () => {
  let page: Page; const mail = `e2e-${Date.now()}@test.local`; const pin = async () => { await page.goto("/pin"); await page.locator("[name=pin]").first().fill("4321"); await page.getByRole("button", { name: "Entrar na área dos pais" }).click(); await page.waitForURL("**/responsaveis"); };
  test.beforeAll(async ({ browser }) => { page = await browser.newPage(); }); test.afterAll(() => page.close());
  test("cria conta, perfil e PIN", async () => {
    await page.goto("/"); await page.getByRole("link", { name: "Assinar agora" }).first().click(); await page.waitForURL("**/cadastro"); await page.fill("[name=full_name]", "Teste E2E"); await page.fill("[name=email]", mail); await page.fill("[name=password]", "senha-segura-1"); await page.check("[name=terms]"); await page.getByRole("button", { name: "Criar conta" }).click(); await page.waitForURL("**/boas-vindas");
    await page.fill("[name=name]", "Nina"); await page.fill("[name=pin]", "4321"); await page.getByRole("button", { name: "Começar a aventura" }).click(); await page.waitForURL("**/perfis"); await page.getByRole("button", { name: "Nina" }).click(); await page.waitForURL("**/inicio"); await expect(page.getByRole("heading", { name: "Explore novos mundos" })).toBeVisible();
  });
  test("assiste, controla o player e continua de onde parou", async () => {
    await page.getByRole("link", { name: "Assistir agora" }).first().click(); await page.waitForURL("**/assistir/**"); await expect.poll(async () => (await video(page)).t, { timeout: 20000 }).toBeGreaterThan(0.3); expect((await video(page)).w).toBeGreaterThan(0);
    await page.mouse.move(300, 300); await page.getByRole("button", { name: "Pular abertura" }).click(); await expect.poll(async () => (await video(page)).t).toBeGreaterThanOrEqual(3); await page.mouse.move(310, 310);
    await page.getByRole("button", { name: "Áudio, legendas e qualidade" }).click(); for (const n of ["Português", "Trilha suave", "480p"]) { await page.getByRole("button", { name: n, exact: true }).click(); await expect(page.getByRole("button", { name: n, exact: true })).toHaveAttribute("aria-pressed", "true"); }
    await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => [...v.textTracks].some((t) => t.mode === "showing" && (t.cues?.length ?? 0) > 0))).toBe(true); await page.getByRole("button", { name: "Áudio, legendas e qualidade" }).click();
    await page.getByRole("button", { name: "Avançar 10 segundos" }).click(); await page.getByRole("button", { name: "Pausar" }).click(); const at = (await video(page)).t; expect(at).toBeGreaterThan(10); await page.waitForTimeout(400);
    await page.getByRole("link", { name: "Sair do vídeo" }).click(); await page.waitForURL("**/t/**"); await page.waitForTimeout(500); await page.goto("/inicio"); await expect(page.getByRole("heading", { name: "Continue sua aventura" })).toBeVisible();
    await page.getByRole("link", { name: "Assistir agora" }).first().click(); await expect.poll(async () => (await video(page)).t, { timeout: 20000 }).toBeGreaterThan(at - 1.5);
  });
  test("minha lista e busca com erro de digitação", async () => {
    await page.goto("/inicio"); await page.getByRole("button", { name: /Minha lista/ }).first().click(); await page.waitForTimeout(600); await page.goto("/lista"); await expect(page.getByRole("main").getByRole("link").first()).toBeVisible();
    await page.goto("/busca"); await page.getByRole("textbox", { name: "Buscar histórias" }).fill("dinosauro"); await expect(page.getByRole("link", { name: /Vale dos Dinos/ }).first()).toBeVisible();
  });
  test("bloqueio dos pais vale no vídeo e na busca", async () => {
    await pin(); await page.goto("/responsaveis/perfis"); await page.getByRole("link", { name: "Editar e definir regras" }).first().click(); await page.getByRole("checkbox", { name: "Vale dos Dinos" }).check(); await page.fill("[name=daily_limit_min]", "5"); await page.getByRole("button", { name: "Salvar regras" }).click(); await expect(page.getByText(/salvas/i)).toBeVisible();
    await page.goto("/busca?q=dinos"); await expect(page.getByRole("link", { name: /Vale dos Dinos/ })).toHaveCount(0); await page.goto("/t/vale-dos-dinos"); await page.waitForLoadState("networkidle"); await expect(page.locator('a[href^="/assistir/"]')).toHaveCount(0); await expect(page.getByRole("heading", { name: "Vale dos Dinos" })).toHaveCount(0);
  });
  test("contrata plano no modo simulado e emite comprovante", async () => {
    await page.goto("/responsaveis/assinatura"); await page.getByRole("radio", { name: /Plus/ }).check(); await page.selectOption("[name=method]", "pix"); await page.getByRole("button", { name: "Confirmar plano" }).click(); await page.getByRole("button", { name: "Simular confirmação" }).click(); await expect(page.getByRole("strong").or(page.locator("strong")).filter({ hasText: "NOOR Plus" }).first()).toBeVisible(); await page.getByRole("link", { name: "Comprovante" }).click(); await expect(page.locator("body")).toContainText("34,90");
  });
  test("PIN errado não abre a área dos pais", async ({ browser }) => { const c = await browser.newContext({ storageState: "test-results/familia.json" }), p = await c.newPage(); await p.goto("/responsaveis"); await p.waitForURL("**/pin**"); await p.locator("[name=pin]").first().fill("0000"); await p.getByRole("button", { name: "Entrar na área dos pais" }).click(); await expect(p.getByText("PIN incorreto.")).toBeVisible(); await c.close(); });
  test("exclui a conta", async () => { await page.goto("/responsaveis/conta"); await page.locator("details summary").filter({ hasText: /Excluir/ }).click().catch(() => {}); await page.locator("form", { has: page.getByRole("button", { name: /Excluir/ }) }).locator("[name=password]").fill("senha-segura-1"); page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: /Excluir/ }).last().click(); await page.waitForURL(/\/(\?.*)?$/); await page.goto("/inicio"); await page.waitForURL("**/entrar"); });
});

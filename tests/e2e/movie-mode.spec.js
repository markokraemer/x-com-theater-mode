const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { test, expect, chromium } = require("@playwright/test");

const EXTENSION_DIR = path.resolve(__dirname, "../..");
const FIXTURE_URL = "http://127.0.0.1:4173/x-post.html";

test.describe("theater mode", () => {
  let context;
  let page;
  let tmpDir;

  test.beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "xvv-"));
    context = await chromium.launchPersistentContext(tmpDir, {
      channel: "chromium",
      viewport: { width: 1400, height: 900 },
      args: [
        `--disable-extensions-except=${EXTENSION_DIR}`,
        `--load-extension=${EXTENSION_DIR}`,
      ],
    });
    page = await context.newPage();
    await page.goto(FIXTURE_URL);
    await page.waitForSelector("[data-xvv-toggle]", { timeout: 5000 });
  });

  test.afterEach(async () => {
    await context?.close();
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  });

  // -----------------------------------------------------------------------
  // 1. Button injection — icon only, inside video card
  // -----------------------------------------------------------------------

  test("injects exactly one icon button inside the video card", async () => {
    const buttons = page.locator("[data-xvv-toggle]");
    await expect(buttons).toHaveCount(1);

    // Icon-only: no visible text content
    const text = await buttons.first().evaluate((el) => el.textContent.trim());
    expect(text).toBe("");

    // Should be inside the video card area
    const isInsideCard = await buttons.first().evaluate((btn) =>
      !!btn.closest('[data-testid="card.wrapper"], [data-xvv-video-shell]')
    );
    expect(isInsideCard).toBe(true);
  });

  // -----------------------------------------------------------------------
  // 2. Button appears on hover
  // -----------------------------------------------------------------------

  test("button appears when hovering over the video card", async () => {
    const btn = page.locator("[data-xvv-toggle]");

    const opacityBefore = await btn.evaluate((el) => getComputedStyle(el).opacity);
    expect(opacityBefore).toBe("0");

    await page.locator('[data-xvv-post-id="main-post"] [data-testid="card.wrapper"]').hover();
    await page.waitForTimeout(200);

    const opacityAfter = await btn.evaluate((el) => getComputedStyle(el).opacity);
    expect(opacityAfter).toBe("1");
  });

  // -----------------------------------------------------------------------
  // 3. Activate theater mode
  // -----------------------------------------------------------------------

  test("clicking the icon activates theater mode", async () => {
    await page.locator("[data-xvv-toggle]").click({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-xvv-movie-mode", "on");
  });

  // -----------------------------------------------------------------------
  // 4. Video expands
  // -----------------------------------------------------------------------

  test("video fills most of the viewport in theater mode", async () => {
    const video = page.locator('[data-xvv-post-id="main-post"] video');
    const before = await video.boundingBox();

    await page.locator("[data-xvv-toggle]").click({ force: true });
    await page.waitForTimeout(300);

    const after = await video.boundingBox();
    expect(after.width).toBeGreaterThan(before.width * 1.5);
    expect(after.width).toBeGreaterThan(1000);
    expect(after.height).toBeGreaterThan(600);
  });

  // -----------------------------------------------------------------------
  // 5. Sidebars hidden
  // -----------------------------------------------------------------------

  test("hides sidebar and header in theater mode", async () => {
    await page.locator("[data-xvv-toggle]").click({ force: true });

    const isHidden = async (sel) =>
      page.locator(sel).evaluate((el) => getComputedStyle(el).display === "none");

    expect(await isHidden('[data-testid="sidebarColumn"]')).toBe(true);
    expect(await isHidden('header[role="banner"]')).toBe(true);
  });

  // -----------------------------------------------------------------------
  // 6. Video still playable
  // -----------------------------------------------------------------------

  test("video remains playable after entering theater mode", async () => {
    await page.locator("[data-xvv-toggle]").click({ force: true });
    const video = page.locator("#main-video");
    await expect(video).toBeAttached();

    const canPlay = await video.evaluate((v) => {
      try { v.play(); return true; } catch { return false; }
    });
    expect(canPlay).toBe(true);
  });

  // -----------------------------------------------------------------------
  // 7. Exit icon always visible in theater mode
  // -----------------------------------------------------------------------

  test("exit icon shows on hover in theater mode", async () => {
    await page.locator("[data-xvv-toggle]").click({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-xvv-movie-mode", "on");

    // Hidden by default, same as entry
    const opacityIdle = await page.locator("[data-xvv-toggle]").evaluate(
      (el) => getComputedStyle(el).opacity
    );
    expect(opacityIdle).toBe("0");

    // Visible on hover
    await page.locator('[data-xvv-post-id="main-post"] [data-testid="card.wrapper"]').hover();
    await page.waitForTimeout(200);
    const opacityHover = await page.locator("[data-xvv-toggle]").evaluate(
      (el) => getComputedStyle(el).opacity
    );
    expect(opacityHover).toBe("1");
  });

  // -----------------------------------------------------------------------
  // 8. Escape exits
  // -----------------------------------------------------------------------

  test("Escape key exits theater mode", async () => {
    await page.locator("[data-xvv-toggle]").click({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-xvv-movie-mode", "on");

    await page.keyboard.press("Escape");
    await expect(page.locator("html")).not.toHaveAttribute("data-xvv-movie-mode");
  });

  // -----------------------------------------------------------------------
  // 9. Click icon again to exit
  // -----------------------------------------------------------------------

  test("clicking the icon again exits theater mode", async () => {
    const btn = page.locator("[data-xvv-toggle]");

    await btn.click({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-xvv-movie-mode", "on");

    await btn.click({ force: true });
    await expect(page.locator("html")).not.toHaveAttribute("data-xvv-movie-mode");
  });

  // -----------------------------------------------------------------------
  // 10. Theme-aware — no color forcing
  // -----------------------------------------------------------------------

  test("does not force background color", async () => {
    const bgBefore = await page.locator("body").evaluate(
      (el) => getComputedStyle(el).backgroundColor
    );
    await page.locator("[data-xvv-toggle]").click({ force: true });
    await page.waitForTimeout(200);
    const bgAfter = await page.locator("body").evaluate(
      (el) => getComputedStyle(el).backgroundColor
    );
    expect(bgAfter).toBe(bgBefore);
  });

  // -----------------------------------------------------------------------
  // 11. Sidebars come back after exit
  // -----------------------------------------------------------------------

  test("sidebars come back after exiting theater mode", async () => {
    const btn = page.locator("[data-xvv-toggle]");
    await btn.click({ force: true });
    await btn.click({ force: true });
    await expect(page.locator("html")).not.toHaveAttribute("data-xvv-movie-mode");

    const isVisible = async (sel) =>
      page.locator(sel).evaluate((el) => getComputedStyle(el).display !== "none");

    expect(await isVisible('[data-testid="sidebarColumn"]')).toBe(true);
    expect(await isVisible('header[role="banner"]')).toBe(true);
  });
});

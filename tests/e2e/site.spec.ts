import { expect, test, type Page } from "@playwright/test";

test("ana sayfa ve temel navigasyon erişilebilir", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /Geleneksel Yöntem/ }),
  ).toBeVisible();
  if (isMobile) {
    await page.getByRole("button", { name: "Menü", exact: true }).click();
  }
  const navigation = page.getByRole("navigation", { name: "Ana menü" });
  await expect(navigation).toBeVisible();
  await expect(
    navigation.getByRole("link", { name: "Faydaları", exact: true }),
  ).toBeVisible();
  await expect(
    navigation.getByRole("link", { name: "Randevu Al", exact: true }),
  ).toBeVisible();
});

test("public içerik sayfaları yükleniyor metnine bağımlı değil", async ({
  page,
}) => {
  for (const path of ["/faydalar", "/hizmetler", "/makaleler", "/videolar", "/iletisim"]) {
    await page.goto(path);
    await expect(page.getByText("İçerik hazırlanıyor…")).toHaveCount(0);
    await expect(page.locator("main h1")).toBeVisible();
  }
});

test("kaldırılan rotalar ve eski html adresleri ana sayfaya yönlenir", async ({
  request,
}) => {
  const removed = await request.get("/hakkinda", { maxRedirects: 0 });
  expect(removed.status()).toBe(308);
  expect(removed.headers().location).toBe("/");
  const articles = await request.get("/makaleler", { maxRedirects: 0 });
  expect(articles.status()).toBe(200);
  const redirect = await request.get("/index.html", { maxRedirects: 0 });
  expect(redirect.status()).toBeGreaterThanOrEqual(300);
  expect(redirect.status()).toBeLessThan(400);
  expect(redirect.headers().location).toBe("/");
});

test("sabit fayda sayfaları açılır, bilinmeyen kimlikler 404 döner", async ({
  page,
  request,
}) => {
  await page.goto("/faydalar/detoks");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Detoks Etkisi ve Ağır Metal Atılımı",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "← Faydalara Dön" })).toHaveAttribute(
    "href",
    "/faydalar",
  );
  for (const path of ["/faydalar/olmayan", "/makaleler/olmayan"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
  }
});

test("menüdeki Makaleler bağlantısı makale listesine gider", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Menü", exact: true }).click();
  }
  await page
    .getByRole("navigation", { name: "Ana menü" })
    .getByRole("link", { name: "Makaleler", exact: true })
    .click();
  await expect(page).toHaveURL(/\/makaleler$/);
  await expect(page.locator("main h1")).toHaveText("Makaleler");
});

test("ana sayfa bağlantıları diğer sayfalardan ana sayfaya gider", async ({
  page,
  isMobile,
}) => {
  await page.goto("/iletisim");
  if (isMobile) {
    await page.getByRole("button", { name: "Menü", exact: true }).click();
  }
  await page
    .getByRole("navigation", { name: "Ana menü" })
    .getByRole("link", { name: "Faydaları", exact: true })
    .click();
  await expect(page).toHaveURL(/\/#faydalar$/);
  await expect(page.locator("#faydalar")).toBeVisible();
});

test("mobil menü Escape ile kapanır", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Yalnız mobil projede çalışır.");
  await page.goto("/");
  const menuButton = page.locator('button[aria-controls="primary-navigation"]');
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
});

test("analiz tercihi saklanır", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("complementary", {
    name: "Çerez tercihleri",
  });
  await expect(banner).toBeVisible();
  await page.getByRole("button", { name: "Reddet" }).click();
  await expect(banner).toHaveCount(0);
  await page.reload();
  await expect(banner).toHaveCount(0);
  await page.getByRole("button", { name: "Çerez tercihleri" }).click();
  await expect(page.getByRole("dialog", { name: "Çerez tercihleri" })).toBeVisible();
});

test("çerez paneli Escape ile kapanır ve odağı geri verir", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("analytics-consent", "rejected"));
  await page.reload();
  const trigger = page.getByRole("button", { name: "Çerez tercihleri" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Çerez tercihleri" });
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(dialog.getByRole("button", { name: "Kapat" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("içeriğe atla bağlantısı ana içeriğe odaklanır", async ({ page }) => {
  await page.goto("/faydalar");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "İçeriğe atla" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toHaveAttribute("href", "#main-content");
});

test("gizlilik sayfası KVKK metnini ve veri sorumlusunu gösterir", async ({
  page,
}) => {
  await page.goto("/gizlilik");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Gizlilik ve Çerez Politikası / KVKK Aydınlatma Metni",
    }),
  ).toBeVisible();
  await expect(page.getByText("Bu metin bir şablondur.")).toHaveCount(0);
  await expect(page.getByText("kampanyasının numarası")).toBeVisible();
});

test("consent varsayılanı reddedilmiş başlar; GTM kabul edilene kadar yüklenmez", async ({
  page,
}) => {
  await page.goto("/iletisim");
  await page.waitForFunction(() =>
    (window.dataLayer ?? []).some(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        (entry as ArrayLike<unknown>)[0] === "consent" &&
        (entry as ArrayLike<unknown>)[1] === "default",
    ),
  );
  await expect(
    page.locator('script[src*="googletagmanager.com/gtm.js"]'),
  ).toHaveCount(0);
  const consentDefault = await page.evaluate(() => {
    const entry = (window.dataLayer ?? []).find(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        (item as ArrayLike<unknown>)[0] === "consent" &&
        (item as ArrayLike<unknown>)[1] === "default",
    ) as ArrayLike<unknown> | undefined;
    return entry?.[2];
  });
  expect(consentDefault).toMatchObject({ ad_storage: "denied" });

  // Bağlantının açılmasını engelleyip yalnız olayı doğrula.
  await page.evaluate(() =>
    document.addEventListener("click", (event) => event.preventDefault()),
  );
  await page
    .getByRole("main")
    .getByRole("link", { name: "WhatsApp üzerinden yaz" })
    .click();
  const events = await page.evaluate(() =>
    (window.dataLayer ?? []).filter(
      (entry) => (entry as { event?: string }).event === "contact_click",
    ),
  );
  expect(events).toContainEqual(
    expect.objectContaining({ contact_method: "whatsapp" }),
  );
});

test("kabul edilene kadar GTM betiği eklenmez, kabulden sonra eklenir", async ({
  page,
}) => {
  await page.goto("/");
  const gtmScript = page.locator('script[src*="googletagmanager.com/gtm.js"]');
  await expect(page.getByRole("button", { name: "Kabul Et" })).toBeVisible();
  await expect(gtmScript).toHaveCount(0);
  await page.getByRole("button", { name: "Kabul Et" }).click();
  await expect(gtmScript).toHaveCount(1);
});

test("BH-15: eşleşmeyen adresin 404 sayfasında çerez tercihi ve sayaç çalışır", async ({
  page,
}) => {
  const landing = page.waitForRequest("**/api/olcum");
  const response = await page.goto("/olmayan-sayfa");
  expect(response?.status()).toBe(404);
  await landing;
  const defaults = await page.evaluate(
    () =>
      (window.dataLayer ?? []).filter(
        (entry) => (entry as ArrayLike<unknown>)[1] === "default",
      ).length,
  );
  expect(defaults).toBe(1);
  await page.getByRole("button", { name: "Çerez tercihleri" }).click();
  await expect(page.getByRole("dialog", { name: "Çerez tercihleri" })).toBeVisible();
});

test("BH-16: başka sekmede verilen onay GTM'den önce iletilir", async ({
  context,
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Kabul Et" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/iletisim");
  await other.getByRole("button", { name: "Kabul Et" }).click();
  await expect(
    page.locator('script[src*="googletagmanager.com/gtm.js"]'),
  ).toHaveCount(1);
  const order = await page.evaluate(() =>
    (window.dataLayer ?? []).map(
      (entry) =>
        (entry as { event?: string }).event ?? (entry as ArrayLike<unknown>)[1],
    ),
  );
  expect(order.indexOf("update")).toBeGreaterThan(-1);
  expect(order.indexOf("update")).toBeLessThan(order.indexOf("gtm.js"));
});

const hiddenReveals = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll("[data-reveal]")].filter(
        (element) => Number(getComputedStyle(element).opacity) === 0,
      ).length,
  );

test("BH-17: ekrana girmemiş bölümler yazdırılırken boş çıkmaz", async ({
  page,
}) => {
  await page.goto("/");
  await expect.poll(() => hiddenReveals(page)).toBeGreaterThan(0);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  expect(await hiddenReveals(page)).toBe(0);
});

test("BH-17: ekrandan çok daha uzun bir öğe ekrana girince görünür", async ({
  page,
}) => {
  await page.goto("/gizlilik");
  await expect.poll(() => hiddenReveals(page)).toBeGreaterThan(0);
  // Gözlemci, sonradan eklenen öğeleri de izler.
  await page.evaluate(() => {
    const tall = document.createElement("div");
    tall.id = "tall";
    tall.dataset.reveal = "";
    tall.style.height = `${window.innerHeight * 12}px`;
    document.body.append(tall);
  });
  const tall = page.locator("#tall");
  await expect(tall).toHaveCSS("opacity", "0");
  await tall.evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
  await expect(tall).toHaveCSS("opacity", "1");
});

test("BH-22: klavye odağı mobil iletişim çubuğunun arkasında kalmaz", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Çubuk yalnız mobilde görünür.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/faydalar");
  await page.evaluate(() => localStorage.setItem("analytics-consent", "rejected"));
  await page.reload();
  const covered: string[] = [];
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press("Tab");
    const hidden = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active?.closest("footer")) return null;
      const box = active.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + 4, box.top + box.height / 2);
      return top && (active.contains(top) || top.contains(active))
        ? null
        : active.textContent;
    });
    if (hidden) covered.push(hidden);
  }
  expect(covered).toEqual([]);
});

test("BH-23: liste sayfalarının HTML'i içerik yerine yükleniyor metni göndermez", async ({
  request,
}) => {
  for (const path of ["/makaleler", "/videolar"]) {
    const html = await (await request.get(path)).text();
    expect(html.includes("İçerik hazırlanıyor"), path).toBe(false);
  }
});

test("BH-24: yönetim adreslerinin 404 sayfasında sayaç ve çerez bandı çalışmaz", async ({
  context,
  page,
}) => {
  await context.addCookies([
    { name: "admin_session", value: "sahte-session", domain: "127.0.0.1", path: "/" },
  ]);
  let counted = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/olcum")) counted++;
  });
  const response = await page.goto("/admin/olmayan-sayfa", { waitUntil: "networkidle" });
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Sayfa bulunamadı" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Kabul Et" })).toHaveCount(0);
  expect(counted).toBe(0);
});

test("BH-26: sabit çubuk, çerez bandı ve atlama bağlantısı yazdırılmaz", async ({
  page,
}) => {
  // A4 sayfa mobil kırılımdan dardır.
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.goto("/hizmetler/bel-agrisinda-hacamat");
  await expect(page.getByRole("button", { name: "Kabul Et" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  const fixed = await page.evaluate(() =>
    [...document.querySelectorAll("body *")]
      .filter((element) => {
        const style = getComputedStyle(element);
        return style.position === "fixed" && style.visibility !== "hidden" &&
          element.getClientRects().length > 0;
      })
      .map((element) => element.textContent?.trim().slice(0, 30)),
  );
  expect(fixed).toEqual([]);
});

test("BH-28: menü düğmesi zorunlu renklerde görünür", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/");
  const [line, header] = await page
    .locator('button[aria-controls="primary-navigation"] span')
    .first()
    .evaluate((span) => [
      getComputedStyle(span).backgroundColor,
      getComputedStyle(span.closest("header")!).backgroundColor,
    ]);
  expect(line).not.toBe(header);
});

test("BH-29: çerez paneli kısa ekranda taşmaz", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto("/iletisim");
  await expect(page.getByRole("button", { name: "Kabul Et" })).toBeAttached();
  await page.evaluate(() => window.dispatchEvent(new Event("open-consent")));
  const dialog = page.getByRole("dialog", { name: "Çerez tercihleri" });
  await expect(dialog).toBeVisible();
  await expect
    .poll(async () => (await dialog.boundingBox())!.y)
    .toBeGreaterThanOrEqual(0);
});

test("BH-30: çerez panelindeki politika bağlantısı paneli kapatır", async ({
  page,
}) => {
  await page.goto("/iletisim");
  await page.getByRole("contentinfo").getByRole("button", { name: "Çerez tercihleri" }).click();
  const dialog = page.getByRole("dialog", { name: "Çerez tercihleri" });
  await dialog.getByRole("link", { name: /Gizlilik/ }).click();
  await expect(page).toHaveURL(/\/gizlilik$/);
  await expect(dialog).toHaveCount(0);
});

test("aktif sayfa bağlantısı işaretlenir", async ({ page, isMobile }) => {
  await page.goto("/iletisim");
  if (isMobile) {
    await page.getByRole("button", { name: "Menü", exact: true }).click();
  }
  const navigation = page.getByRole("navigation", { name: "Ana menü" });
  await expect(
    navigation.getByRole("link", { name: "Randevu Al", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    navigation.getByRole("link", { name: "Faydaları", exact: true }),
  ).not.toHaveAttribute("aria-current", "page");
});

test("anonim admin isteği login sayfasına yönlenir", async ({ page }) => {
  await page.goto("/admin/makaleler");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Admin Girişi" }),
  ).toBeVisible();
});

test("sahte admin cookie'si sunucu doğrulamasını geçemez", async ({
  context,
  page,
}) => {
  await context.addCookies([
    {
      name: "admin_session",
      value: "sahte-session",
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
  await page.goto("/admin/makaleler");
  await expect(page).toHaveURL(/\/login$/);
});

test("sitemap olmayan video detay rotaları üretmez", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  const body = await response.text();
  expect(body).not.toMatch(/\/videolar\/[^<]+/);
  expect(body).toContain("/makaleler</loc>");
  expect(body).toContain("/faydalar/detoks</loc>");
});

test("temel güvenlik başlıkları gönderilir", async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("SAMEORIGIN");
  expect(response.headers()["content-security-policy"]).toContain(
    "default-src 'self'",
  );
});

const adminCredentialsAvailable = Boolean(
  process.env.E2E_ADMIN_EMAIL && process.env.E2E_ADMIN_PASSWORD,
);

// Test yarıda kalsa bile oluşturulan geçici makaleler arayüzden silinir.
async function deleteArticlesMatching(page: Page, title: string) {
  await page.goto("/admin/makaleler");
  if (!/\/admin\/makaleler$/.test(page.url())) return;
  const items = page.getByRole("article").filter({ hasText: title });
  for (let attempt = 0; attempt < 5 && (await items.count()) > 0; attempt++) {
    const remaining = await items.count();
    page.once("dialog", (dialog) => dialog.accept());
    await items.first().getByRole("button", { name: "Sil" }).click();
    await expect(items).toHaveCount(remaining - 1);
  }
}

test("admin login, makale CRUD ve logout akışı", async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "Paylaşılan veriyi değiştirdiği için yalnız desktop projesinde çalışır.",
  );
  test.skip(
    !adminCredentialsAvailable,
    "Firebase admin E2E bilgileri tanımlı değil.",
  );

  const uniqueTitle = `E2E Makale ${Date.now()}`;
  const updatedTitle = `${uniqueTitle} Güncel`;

  await page.goto("/login");
  await page.getByLabel("E-posta").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.getByLabel("Şifre").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/admin\/makaleler$/);

  const adminMenu = page.getByRole("navigation", { name: "Admin menüsü" });
  // Makaleler bağlantısı onay bekleyen sayısını da içerebilir.
  await expect(adminMenu.getByRole("link")).toHaveText([
    /^Makaleler\d*$/,
    "Onay bekleyenler",
    "Videolar",
    "Ölçüm",
  ]);

  try {
    await page.getByRole("link", { name: "Yeni Makale Ekle" }).click();
    await page.getByLabel("Başlık").fill(uniqueTitle);
    await page.getByLabel("Özet").fill("Playwright tarafından oluşturulan geçici makale.");
    await page
      .getByLabel("İçerik (Markdown)")
      .fill("Playwright tarafından oluşturulan geçici makale içeriği.");
    await page.getByRole("button", { name: "Kaydet" }).click();
    await expect(page.getByRole("heading", { name: uniqueTitle })).toBeVisible();

    const createdItem = page
      .getByRole("article")
      .filter({ hasText: uniqueTitle });
    await createdItem.getByRole("link", { name: "Düzenle" }).click();
    await page.getByLabel("Başlık").fill(updatedTitle);
    await page.getByRole("button", { name: "Güncelle" }).click();
    await expect(
      page.getByRole("heading", { name: updatedTitle }),
    ).toBeVisible();

    const updatedItem = page
      .getByRole("article")
      .filter({ hasText: updatedTitle });
    page.once("dialog", (dialog) => dialog.accept());
    await updatedItem.getByRole("button", { name: "Sil" }).click();
    await expect(
      page.getByRole("heading", { name: updatedTitle }),
    ).toHaveCount(0);
  } finally {
    // Güncellenmiş başlık da benzersiz öneki içerir.
    await deleteArticlesMatching(page, uniqueTitle);
  }

  await page.getByRole("button", { name: "Çıkış Yap" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

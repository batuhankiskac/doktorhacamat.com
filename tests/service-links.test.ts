import { describe, expect, it } from "vitest";
import { serviceLinkFor } from "@/data/service-links";
import { getService } from "@/data/services";

describe("makale → hizmet bağlantısı", () => {
  it("her makale sitenin bir sayfasına bağlanır", () => {
    const link = serviceLinkFor({ title: "TAMAMEN İLGİSİZ BAŞLIK" });
    expect(link.href).toBe("/faydalar");
    expect(link.title.length).toBeGreaterThan(3);
  });

  it.each([
    ["HACAMAT VE BEL AĞRISI", "/hizmetler/bel-agrisinda-hacamat"],
    ["Bel Fıtığında Hacamat Yapılır mı?", "/hizmetler/bel-agrisinda-hacamat"],
    ["Siyatik Ağrısı ve Hacamat", "/hizmetler/bel-agrisinda-hacamat"],
    ["Boyun Fıtığı ve Hacamat", "/hizmetler/boyun-agrisinda-hacamat"],
    ["Boynundaki Ağrıya Hacamat", "/hizmetler/boyun-agrisinda-hacamat"],
    ["Fibromiyalji Hastalarında Hacamat", "/hizmetler/fibromiyaljide-hacamat"],
    ["Migren Hastaları İçin Hacamat", "/hizmetler/migren-ve-bas-agrisinda-hacamat"],
    ["Baş Ağrısına Hacamat İyi Gelir mi?", "/hizmetler/migren-ve-bas-agrisinda-hacamat"],
    ["Karpal Tünel Sendromu ve Hacamat", "/hizmetler/karpal-tunel-sendromunda-hacamat"],
    ["Diz Kireçlenmesinde Hacamat", "/hizmetler/diz-osteoartritinde-hacamat"],
  ])("%s → durum sayfası", (title, href) => {
    expect(serviceLinkFor({ title }).href).toBe(href);
  });

  it("durum sayfası eşleşmezse fayda sayfaları ve yedek bağlantı korunur", () => {
    expect(serviceLinkFor({ title: "Hacamat Sonrası Belirtiler" }).href).toBe("/faydalar");
    expect(serviceLinkFor({ title: "Hacamat Uykuya İyi Gelir mi?" }).href).toBe("/faydalar/stres");
    expect(serviceLinkFor({ title: "Eklem Ağrılarında Hacamat" }).href).toBe("/faydalar/agri");
    expect(serviceLinkFor({ title: "Hacamat ve Bağışıklık" }).href).toBe("/faydalar/bagisiklik");
  });

  it("'boyunca' gibi benzer kelimeler boyun sayfasına bağlanmaz", () => {
    expect(serviceLinkFor({ title: "Gün Boyunca Enerji İçin Hacamat" }).href).not.toBe(
      "/hizmetler/boyun-agrisinda-hacamat",
    );
  });

  it("anahtar kelimeler de eşleşmede kullanılır", () => {
    expect(
      serviceLinkFor({ title: "Hacamat Hakkında", keywords: ["migren"] }).href,
    ).toBe("/hizmetler/migren-ve-bas-agrisinda-hacamat");
  });

  it("/hizmetler bağlantıları tanımlı hizmet sayfalarına gider", () => {
    const titles = ["bel", "boyun", "fibromiyalji", "migren", "karpal tünel", "diz"];
    for (const title of titles) {
      const { href } = serviceLinkFor({ title });
      expect(href.startsWith("/hizmetler/"), title).toBe(true);
      expect(getService(href.slice("/hizmetler/".length)), href).toBeDefined();
    }
  });
});

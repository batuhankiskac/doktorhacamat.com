import { describe, expect, it } from "vitest";
import { serviceLinkFor } from "@/data/service-links";

describe("makale → hizmet bağlantısı", () => {
  it("her makale sitenin bir sayfasına bağlanır", () => {
    const link = serviceLinkFor({ title: "TAMAMEN İLGİSİZ BAŞLIK" });
    expect(link.href.startsWith("/")).toBe(true);
    expect(link.title.length).toBeGreaterThan(3);
  });

  it("konuya göre doğru fayda sayfası seçilir", () => {
    expect(serviceLinkFor({ title: "HACAMAT VE BEL AĞRISI" }).href).toBe("/faydalar/agri");
    expect(serviceLinkFor({ title: "Hacamat Sonrası Belirtiler" }).href).toBe("/faydalar");
    expect(serviceLinkFor({ title: "Hacamat Uykuya İyi Gelir mi?" }).href).toBe("/faydalar/stres");
  });
});

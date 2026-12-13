import { describe, expect, it, vi } from "vitest";
import {
  REFERENCES,
  SERVICES,
  SERVICES_INDEX,
  SERVICES_NOTE,
  getService,
  serviceBodyText,
  servicePath,
  wordCount,
} from "@/data/services";
import faydalar from "@/data/faydalar.json";
import site from "@/data/site.json";
import { pageMetadata } from "@/lib/metadata";
import { serviceSchema, servicesIndexSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";

// Site haritası Firestore'a gitmeden test edilir.
vi.mock("@/lib/content", () => ({
  getArticles: async () => [],
  getVideos: async () => [],
}));

const EXPECTED_SLUGS = [
  "bel-agrisinda-hacamat",
  "boyun-agrisinda-hacamat",
  "fibromiyaljide-hacamat",
  "migren-ve-bas-agrisinda-hacamat",
  "karpal-tunel-sendromunda-hacamat",
  "diz-osteoartritinde-hacamat",
];

// Reklam dili, kesinlik vaadi ve sahibin istemediği ayrıntılar. "tek" yalnız
// tam kelime olarak aranır ("tekrar" ve "tek kullanımlık" geçerlidir); diğerleri
// ek almış halleriyle de yakalanır.
const FORBIDDEN = [
  /(^|[^\p{L}])en iyi/iu,
  /(^|[^\p{L}])tek(?![\p{L}])(?! kullanımlık)/iu,
  /(^|[^\p{L}])garanti/iu,
  /(^|[^\p{L}])kesin/iu,
  /(^|[^\p{L}])kalıcı/iu,
  /(^|[^\p{L}])mucize/iu,
  /(^|[^\p{L}])tedavi eder/iu,
  /(^|[^\p{L}])şifa/iu,
  /(^|[^\p{L}])kanıtlanmış/iu,
  /(^|[^\p{L}])komplikasyon/iu,
  /(^|[^\p{L}])morarma/iu,
  /(^|[^\p{L}])yan etki/iu,
  /(^|[^\p{L}])muharrem/iu,
  /(^|[^\p{L}])prof\. dr/iu,
];

function fullTitle(title: string, description: string, path: string): string {
  const metadata = pageMetadata({ title, description, path });
  return String(metadata.openGraph?.title);
}

// Türkçe büyük/küçük harf duyarsız karşılaştırma için.
const lower = (text: string) => text.toLocaleLowerCase("tr-TR");

describe("hizmet sayfaları: adresler", () => {
  it("6 sayfa beklenen kalıcı slug'larla tanımlıdır", () => {
    expect(SERVICES.map((service) => service.slug)).toEqual(EXPECTED_SLUGS);
  });

  it("slug'lar benzersiz ve Türkçe-ASCII biçimindedir", () => {
    const slugs = SERVICES.map((service) => service.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("ilgili hizmet bağlantıları 2-3 tanedir ve geçerli sayfalara gider", () => {
    for (const service of SERVICES) {
      expect(service.related.length).toBeGreaterThanOrEqual(2);
      expect(service.related.length).toBeLessThanOrEqual(3);
      for (const slug of service.related) {
        expect(slug).not.toBe(service.slug);
        expect(getService(slug)).toBeDefined();
      }
    }
  });

  it("fayda sayfaları değişmeden kalır", () => {
    expect(faydalar.map((item) => item.id)).toEqual([
      "agri",
      "bagisiklik",
      "detoks",
      "enerji",
      "stres",
    ]);
  });
});

describe("hizmet sayfaları: SEO", () => {
  it("title en çok 60 karakterdir ve kesilmez", () => {
    for (const service of SERVICES) {
      const title = fullTitle(service.seoTitle, service.description, servicePath(service.slug));
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(title.startsWith(service.seoTitle), service.slug).toBe(true);
    }
    const index = fullTitle(SERVICES_INDEX.seoTitle, SERVICES_INDEX.description, "/hizmetler");
    expect(index.length, index).toBeLessThanOrEqual(60);
  });

  it("meta açıklama 140-155 karakterdir", () => {
    for (const item of [...SERVICES, SERVICES_INDEX]) {
      expect(item.description.length, item.description).toBeGreaterThanOrEqual(140);
      expect(item.description.length, item.description).toBeLessThanOrEqual(155);
    }
  });

  it("hedef anahtar kelime başlıkta, SEO başlığında ve giriş paragrafında geçer", () => {
    for (const service of SERVICES) {
      const keyword = lower(service.shortTitle);
      expect(lower(service.title), service.slug).toContain(keyword);
      expect(lower(service.seoTitle), service.slug).toContain(keyword);
      expect(lower(service.lead), service.slug).toContain(keyword);
      expect(lower(service.description), service.slug).toContain(keyword);
    }
  });

  it("canonical adres sayfanın kendi yoludur", () => {
    for (const service of SERVICES) {
      const path = servicePath(service.slug);
      const metadata = pageMetadata({ title: service.seoTitle, description: service.description, path });
      expect(metadata.alternates?.canonical).toBe(path);
    }
  });

  it("şema düğümleri doğru türlerdedir ve FAQPage görünen SSS ile aynıdır", () => {
    for (const service of SERVICES) {
      const schema = serviceSchema({
        path: servicePath(service.slug),
        title: service.title,
        description: service.description,
        therapyName: service.therapyName,
        conditionName: service.conditionName,
        faq: service.faq,
        citations: [],
        lastReviewed: "2026-12-13",
      });
      const types = schema["@graph"].map((node) => (node as { "@type"?: string })["@type"]);
      expect(types).toEqual(["MedicalWebPage", "MedicalTherapy", "BreadcrumbList", "FAQPage"]);
      const page = schema["@graph"][0] as { about: { "@type"?: string; name?: string }[] };
      expect(page.about[1]).toMatchObject({
        "@type": "MedicalCondition",
        name: service.conditionName,
      });
      const faq = schema["@graph"][3] as {
        mainEntity: { name: string; acceptedAnswer: { text: string } }[];
      };
      expect(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(
        service.faq.map((item) => [item.question, item.answer]),
      );
    }
  });

  it("liste şeması tüm hizmetleri sırayla içerir", () => {
    const schema = servicesIndexSchema({
      path: SERVICES_INDEX.path,
      title: SERVICES_INDEX.title,
      description: SERVICES_INDEX.description,
      items: SERVICES.map((service) => ({ name: service.title, path: servicePath(service.slug) })),
    });
    const list = schema["@graph"][0].mainEntity.itemListElement.map((item) => item.url);
    expect(list).toEqual(EXPECTED_SLUGS.map((slug) => `${SITE_URL}/hizmetler/${slug}`));
  });

  it("site haritası liste sayfasını, hizmet sayfalarını ve fayda sayfalarını içerir", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = (await sitemap()).map((entry) => entry.url);
    const expected = [
      "/hizmetler",
      ...EXPECTED_SLUGS.map((slug) => `/hizmetler/${slug}`),
      "/faydalar",
      "/faydalar/agri",
    ];
    for (const path of expected) expect(urls).toContain(`${SITE_URL}${path}`);
  });

  it("menü ve alt bilgi /hizmetler sayfasına bağlanır", () => {
    expect(site.navigation.map((link) => link.href)).toContain("/hizmetler");
    expect(site.footer.links.map((link) => link.href)).toContain("/hizmetler");
  });
});

describe("hizmet sayfaları: içerik", () => {
  it("her sayfa 600-1000 kelimedir", () => {
    for (const service of SERVICES) {
      const words = wordCount(serviceBodyText(service));
      expect(words, service.slug).toBeGreaterThanOrEqual(600);
      expect(words, service.slug).toBeLessThanOrEqual(1000);
    }
  });

  it("metinde yasaklı ifade yoktur", () => {
    for (const service of SERVICES) {
      const text = [
        service.title,
        service.seoTitle,
        service.description,
        service.cardText,
        serviceBodyText(service),
      ].join("\n");
      for (const pattern of FORBIDDEN) {
        expect(text.match(pattern)?.[0] ?? null, `${service.slug}: ${pattern}`).toBeNull();
      }
    }
  });

  it("zorunlu soru başlıkları ve 3-4 SSS bulunur", () => {
    for (const service of SERVICES) {
      const headings = service.sections.map((section) => section.heading);
      expect(headings.every((heading) => heading.endsWith("?")), service.slug).toBe(true);
      expect(headings.some((h) => h.endsWith("nedir?")), service.slug).toBe(true);
      expect(headings.some((h) => h.endsWith("nasıl uygulanır?")), service.slug).toBe(true);
      expect(headings, service.slug).toContain("Araştırmalar ne gösteriyor?");
      expect(headings.some((h) => h.endsWith("kimler için değerlendirilir?")), service.slug).toBe(true);
      expect(service.faq.length).toBeGreaterThanOrEqual(3);
      expect(service.faq.length).toBeLessThanOrEqual(4);
    }
  });

  it("her sayfada 3-6 doğrulanmış PubMed kaynağı vardır ve [n] atıfları ilk geçiş sırasındadır", () => {
    for (const service of SERVICES) {
      expect(service.references.length).toBeGreaterThanOrEqual(3);
      expect(service.references.length).toBeLessThanOrEqual(6);
      expect(new Set(service.references).size).toBe(service.references.length);
      for (const pmid of service.references) {
        expect(pmid).toMatch(/^\d{6,9}$/);
        expect(REFERENCES[pmid]?.pmid, pmid).toBe(pmid);
      }
      const order: number[] = [];
      for (const match of serviceBodyText(service).matchAll(/\[(\d+)\]/g)) {
        const n = Number(match[1]);
        if (!order.includes(n)) order.push(n);
      }
      expect(order, service.slug).toEqual(service.references.map((_, index) => index + 1));
    }
  });

  it("kaynakçadaki her kayıt en az bir sayfada kullanılır", () => {
    const used = new Set(SERVICES.flatMap((service) => service.references));
    expect(Object.keys(REFERENCES).filter((pmid) => !used.has(pmid))).toEqual([]);
  });

  it("GETAT notu mevzuat ve tamamlayıcı uygulama vurgusunu içerir", () => {
    expect(SERVICES_NOTE).toMatch(/GETAT/);
    expect(SERVICES_NOTE).toMatch(/mevcut tedavinin yerine geçmez/);
  });
});

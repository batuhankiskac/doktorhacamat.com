import { belAgrisi } from "./bel-agrisinda-hacamat";
import { boyunAgrisi } from "./boyun-agrisinda-hacamat";
import { dizOsteoartriti } from "./diz-osteoartritinde-hacamat";
import { fibromiyalji } from "./fibromiyaljide-hacamat";
import { karpalTunel } from "./karpal-tunel-sendromunda-hacamat";
import { migren } from "./migren-ve-bas-agrisinda-hacamat";
import { REFERENCES } from "./references";
import type { PubMedReference, ServicePage } from "./types";

export type { PubMedReference, ServiceFaq, ServicePage, ServiceSection } from "./types";
export { formatReference, pubmedUrl, REFERENCES } from "./references";

// Liste sayfası, menü ve site haritasındaki sıra.
export const SERVICES: ServicePage[] = [
  belAgrisi,
  boyunAgrisi,
  fibromiyalji,
  migren,
  karpalTunel,
  dizOsteoartriti,
];

export const SERVICES_INDEX = {
  path: "/hizmetler",
  title: "Hacamatın Araştırıldığı Durumlar",
  seoTitle: "Hacamat Hizmetleri ve Araştırmalar",
  description:
    "Bel ve boyun ağrısı, fibromiyalji, migren, karpal tünel sendromu ve diz kireçlenmesinde hacamat: uygulama ve bilimsel çalışmaların kaynaklı özeti.",
  lead:
    "Hacamat (yaş kupa), bazı durumlarda klinik çalışmalarla incelenmiş geleneksel bir uygulamadır. Aşağıdaki sayfalarda her durum için uygulamanın genel çerçevesi ve bilimsel yayınların ne bildirdiği kaynaklarıyla özetlenmektedir. Uygulamanın kişiye uygunluğu muayene sonrasında hekim tarafından belirlenir.",
};

// Liste ve detay sayfalarının altında gösterilen bilgilendirme notu.
export const SERVICES_NOTE =
  "Hacamat uygulamaları Sağlık Bakanlığı GETAT mevzuatına uygun olarak sertifikalı hekim tarafından yapılır ve mevcut tedavinin yerine geçmez. Uygulamanın kişiye uygunluğu hekim değerlendirmesiyle belirlenir.";

// Hizmet metinlerinin son gözden geçirilme tarihi (schema lastReviewed).
export const SERVICES_REVIEWED_AT = "2026-12-13";

export function servicePath(slug: string): string {
  return `${SERVICES_INDEX.path}/${slug}`;
}

export function getService(slug: string): ServicePage | undefined {
  return SERVICES.find((service) => service.slug === slug);
}

export function serviceReferences(service: ServicePage): PubMedReference[] {
  return service.references.map((pmid) => {
    const reference = REFERENCES[pmid];
    if (!reference) throw new Error(`Bilinmeyen PMID: ${pmid}`);
    return reference;
  });
}

export function relatedServices(service: ServicePage): ServicePage[] {
  return service.related
    .map((slug) => getService(slug))
    .filter((item): item is ServicePage => item !== undefined);
}

// Görünen metin (H1 dışı): giriş, bölümler ve SSS. Kelime sayımı ve yasaklı
// ifade testleri bu metin üzerinden yapılır.
export function serviceBodyText(service: ServicePage): string {
  return [
    service.lead,
    ...service.sections.flatMap((section) => [
      section.heading,
      ...section.paragraphs,
      ...(section.list ?? []),
    ]),
    ...service.faq.flatMap((item) => [item.question, item.answer]),
  ].join("\n");
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

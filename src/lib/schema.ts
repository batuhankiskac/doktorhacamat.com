import bioData from "@/data/bio.json";
import contactData from "@/data/contact.json";
import siteData from "@/data/site.json";
import { SITE_URL } from "@/lib/site";

// Yapılandırılmış veri düğümleri sabit @id'lerle birbirine bağlanır; makale
// düğümleri klinik kaydına bu kimlikle başvurur.
export const CLINIC_ID = `${SITE_URL}/#clinic`;

// Muayenehane saatleri: görünen "Pazartesi - Cumartesi: 09:00 - 18:00" metniyle
// (contact.json workingHours) aynıdır.
export const OPENING_HOURS = {
  "@type": "OpeningHoursSpecification",
  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  opens: "09:00",
  closes: "18:00",
};

// Klinik kaydı: işletme adı, adres, telefon ve sosyal hesaplar site.json /
// contact.json dosyalarından gelir. Hekim, klinikte çalışan kişi olarak eklenir.
export const clinicSchema = {
  "@context": "https://schema.org",
  "@type": ["MedicalClinic", "MedicalBusiness"],
  "@id": CLINIC_ID,
  name: siteData.brand.siteName,
  description: siteData.brand.shortDescription,
  url: SITE_URL,
  image: `${SITE_URL}/og.jpg`,
  telephone: contactData.tel,
  address: {
    "@type": "PostalAddress",
    ...contactData.addressParts,
  },
  openingHoursSpecification: OPENING_HOURS,
  hasMap: contactData.mapsLink,
  employee: [
    {
      // employee kişi bekler; Physician schema.org'da kurum türüdür.
      "@type": "Person",
      name: bioData.name,
      jobTitle: "İç Hastalıkları Uzmanı",
      url: SITE_URL,
    },
  ],
  sameAs: [contactData.social.instagram, contactData.social.youtube],
};

// Makaleyi yazan/gözden geçiren hekim (Person); tam profil hekimin kendi sitesinde.
const PHYSICIAN = {
  "@type": "Person",
  name: bioData.name,
  jobTitle: "İç Hastalıkları Uzmanı",
  sameAs: ["https://profdrmuharremkiskac.com/hakkinda"],
};

type ArticleSchemaOptions = {
  path: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  publishedAt?: string | null;
  citations?: string[];
};

function breadcrumb(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

// Makale sayfası: MedicalWebPage + Article + BreadcrumbList.
export function articleSchema({
  path,
  title,
  description,
  imageUrl,
  createdAt,
  updatedAt,
  publishedAt,
  citations = [],
}: ArticleSchemaOptions) {
  const url = `${SITE_URL}${path}`;
  const modified = updatedAt ?? createdAt;
  const published = publishedAt ?? createdAt;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MedicalWebPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: "tr-TR",
        reviewedBy: PHYSICIAN,
        ...(modified ? { lastReviewed: modified.slice(0, 10) } : {}),
        ...(imageUrl ? { primaryImageOfPage: imageUrl } : {}),
      },
      {
        "@type": "Article",
        headline: title,
        description,
        mainEntityOfPage: { "@id": `${url}#webpage` },
        author: PHYSICIAN,
        publisher: { "@id": CLINIC_ID },
        inLanguage: "tr-TR",
        ...(imageUrl ? { image: imageUrl } : {}),
        ...(published ? { datePublished: published } : {}),
        ...(modified ? { dateModified: modified } : {}),
        ...(citations.length > 0 ? { citation: citations } : {}),
      },
      breadcrumb([
        { name: "Ana Sayfa", path: "" },
        { name: "Makaleler", path: "/makaleler" },
        { name: title, path },
      ]),
    ],
  };
}

// JSON-LD betiğine gömülecek metin; içerikten gelen "<" betiği kapatamasın.
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

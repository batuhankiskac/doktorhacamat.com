import bioData from "@/data/bio.json";
import contactData from "@/data/contact.json";
import siteData from "@/data/site.json";
import { cleanCitation } from "@/lib/markdown-media";
import { istanbulDayKey } from "@/lib/publish-schedule";
import { SITE_URL } from "@/lib/site";

// Yapılandırılmış veri düğümleri sabit @id'lerle birbirine bağlanır; makale
// düğümleri klinik kaydına bu kimlikle başvurur.
export const CLINIC_ID = `${SITE_URL}/#clinic`;

// Muayenehane saatleri: görünen "Pazartesi - Cuma: 09:30 - 19:00, Cumartesi: 10:00 - 16:00" metniyle
// (contact.json workingHours) aynıdır.
export const OPENING_HOURS = [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:30",
    closes: "19:00",
  },
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Saturday"],
    opens: "10:00",
    closes: "16:00",
  },
];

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
  // A scheduled article is last edited (approved) before it is published.
  const dateModified =
    modified && published && modified < published ? published : modified;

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
        ...(modified ? { lastReviewed: istanbulDayKey(new Date(modified)) } : {}),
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
        ...(dateModified ? { dateModified } : {}),
        ...(citations.length > 0 ? { citation: citations.map(cleanCitation) } : {}),
      },
      breadcrumb([
        { name: "Ana Sayfa", path: "" },
        { name: "Makaleler", path: "/makaleler" },
        { name: title, path },
      ]),
    ],
  };
}

type ServiceSchemaOptions = {
  path: string;
  title: string;
  description: string;
  therapyName: string;
  conditionName: string;
  alternateNames?: string[];
  faq: { question: string; answer: string }[];
  citations: string[];
  lastReviewed: string;
};

// Hizmet sayfası: MedicalWebPage (konusu MedicalTherapy ve ilgili durum),
// BreadcrumbList ve görünen SSS ile birebir aynı FAQPage düğümleri. Uygulayan
// kurum klinik düğümü, gözden geçiren hekimdir.
export function serviceSchema({
  path,
  title,
  description,
  therapyName,
  conditionName,
  alternateNames = [],
  faq,
  citations,
  lastReviewed,
}: ServiceSchemaOptions) {
  const url = `${SITE_URL}${path}`;
  const therapyId = `${url}#therapy`;
  const breadcrumbId = `${url}#breadcrumb`;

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
        about: [
          { "@id": therapyId },
          {
            "@type": "MedicalCondition",
            name: conditionName,
            possibleTreatment: { "@id": therapyId },
          },
        ],
        mainEntity: { "@id": therapyId },
        breadcrumb: { "@id": breadcrumbId },
        publisher: { "@id": CLINIC_ID },
        reviewedBy: PHYSICIAN,
        lastReviewed,
        ...(citations.length > 0 ? { citation: citations } : {}),
      },
      {
        "@type": "MedicalTherapy",
        "@id": therapyId,
        name: therapyName,
        ...(alternateNames.length > 0 ? { alternateName: alternateNames } : {}),
        description,
        url,
        provider: { "@id": CLINIC_ID },
      },
      {
        "@id": breadcrumbId,
        ...breadcrumb([
          { name: "Ana Sayfa", path: "" },
          { name: "Hizmetler", path: "/hizmetler" },
          { name: title, path },
        ]),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  };
}

// Hizmetler liste sayfası: CollectionPage, gezinme yolu ve hizmet listesi.
export function servicesIndexSchema({
  path,
  title,
  description,
  items,
}: {
  path: string;
  title: string;
  description: string;
  items: { name: string; path: string }[];
}) {
  const url = `${SITE_URL}${path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: "tr-TR",
        publisher: { "@id": CLINIC_ID },
        breadcrumb: breadcrumb([
          { name: "Ana Sayfa", path: "" },
          { name: "Hizmetler", path },
        ]),
        mainEntity: {
          "@type": "ItemList",
          itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            url: `${SITE_URL}${item.path}`,
          })),
        },
      },
    ],
  };
}

// JSON-LD betiğine gömülecek metin; içerikten gelen "<" betiği kapatamasın.
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

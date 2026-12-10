// Article -> the site's own service/topic page (first matching rule wins,
// otherwise the fallback). Patterns use ASCII-folded text (see fold()).
type Topic = { title: string; keywords?: string[] };
export type ServiceLink = { href: string; title: string };

const RULES: (ServiceLink & { pattern: RegExp })[] = [
  { pattern: /agri|\bbel\b|boyun|migren|fibromiyalji|eklem|\bkas\b/, href: "/faydalar/agri", title: "Ağrı Yönetimi ve Tedavisi" },
  { pattern: /bagisiklik|immun|enfeksiyon|alerji/, href: "/faydalar/bagisiklik", title: "Bağışıklık Sistemi ve İmmünomodülasyon" },
  { pattern: /detoks|toksin|metal/, href: "/faydalar/detoks", title: "Detoks Etkisi ve Ağır Metal Atılımı" },
  { pattern: /stres|anksiyete|kaygi|uyku|rahatla/, href: "/faydalar/stres", title: "Stres, Anksiyete ve Rahatlama" },
  { pattern: /enerji|yorgun|dolasim|zindelik/, href: "/faydalar/enerji", title: "Enerji, Zindelik ve Kan Dolaşımı" },
];
const FALLBACK: ServiceLink = { href: "/faydalar", title: "Hacamatın Faydaları" };

// ASCII-folded lowercase text so "SIBO", "SİBO" and slugs all match.
function fold(topic: Topic): string {
  return [topic.title, ...(topic.keywords ?? [])]
    .join(" ")
    .replace(/[İIı]/g, "i")
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğöşüâîû]/g, (ch) => "cgosuaiu"["çğöşüâîû".indexOf(ch)])
    .replace(/[^a-z0-9]+/g, " ");
}

export function serviceLinkFor(topic: Topic): ServiceLink {
  const text = fold(topic);
  const rule = RULES.find((candidate) => candidate.pattern.test(text));
  return rule ? { href: rule.href, title: rule.title } : FALLBACK;
}

// BH-11..BH-14: citations, admin preview, CSP and approval messages.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { loadNextConfig } from "./load-next-config";
import ArticlePreview from "@/components/admin/ArticlePreview";
import ContentDetail from "@/components/ContentDetail";
import {
  ALLOWED_IMAGE_HOSTS,
  citationParts,
  cleanCitation,
  EXTERNAL_LINK,
} from "@/lib/markdown-media";
import { articleSchema } from "@/lib/schema";
import type { Article } from "@/types/content";

const links = (value: string) =>
  citationParts(cleanCitation(value)).filter((part) => EXTERNAL_LINK.test(part));

describe("BH-11 addresses in citations", () => {
  it.each([
    ["<https://doi.org/10.1/abc>", "https://doi.org/10.1/abc"],
    ["**https://x.com/a**", "https://x.com/a"],
    ["“https://x.com/a”", "https://x.com/a"],
    ["«https://x.com/a»", "https://x.com/a"],
    ["https://x.com/a…", "https://x.com/a"],
    ["[Rapor](https://who.int/a_(b))", "https://who.int/a_(b)"],
    [
      "https://doi.org/10.1002/(SICI)1097-4571(199806)49:8<693::AID>3.0.CO;2-O",
      "https://doi.org/10.1002/(SICI)1097-4571(199806)49:8<693::AID>3.0.CO;2-O",
    ],
  ])("%s", (input, url) => {
    expect(links(input)).toEqual([url]);
  });

  it("shows no Markdown around the address", () => {
    expect(cleanCitation("1. **Yazar.** <https://x.com/a>")).toBe("Yazar. https://x.com/a");
    expect(cleanCitation("WHO [Rapor](https://who.int/a)")).toBe("WHO Rapor (https://who.int/a)");
  });

  it("sends the cleaned text in JSON-LD too", () => {
    const [, node] = articleSchema({
      path: "/makaleler/a",
      title: "A",
      description: "A",
      citations: ["1. **Yazar.** <https://x.com/a>"],
    })["@graph"] as Record<string, unknown>[];
    expect(node.citation).toEqual(["Yazar. https://x.com/a"]);
  });
});

describe("BH-12 admin preview", () => {
  it("renders the same contact links as the public page", () => {
    const content = "[Ara](tel:+905322193364) [Yaz](whatsapp://send?phone=1) [x](javascript:alert)";
    const article = { id: "a", title: "t", summary: "", content, citations: [], imageUrl: null } as unknown as Article;
    for (const html of [
      renderToStaticMarkup(<ArticlePreview article={article} />),
      renderToStaticMarkup(<ContentDetail backHref="/m" backLabel="b" title="t" markdown={content} />),
    ]) {
      expect(html).toContain('<a href="tel:+905322193364">Ara</a>');
      expect(html).toContain('<a href="whatsapp://send?phone=1">Yaz</a>');
      expect(html).not.toContain("javascript:");
    }
  });
});

describe("BH-13 content security policy", () => {
  it("allows every host that article images may use", async () => {
    const nextConfig = await loadNextConfig();
    const headers = (await nextConfig.headers!()).flatMap((rule) => rule.headers);
    const csp = headers.find((header) => header.key === "Content-Security-Policy")!.value;
    const imgSrc = csp.split("; ").find((part) => part.startsWith("img-src "))!.split(" ");
    for (const host of ALLOWED_IMAGE_HOSTS) expect(imgSrc).toContain(`https://${host}`);
  });
});

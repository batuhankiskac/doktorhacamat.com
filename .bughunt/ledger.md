# Bug Hunt Ledger

Security-sensitive reproduction details are not recorded here (public repository).
Baseline 2026-12-21: lint, typecheck, 400 tests and build green; `npm audit` 0.
"Live" checks ran the production build against an in-memory Firebase fake.

## Risk map
| rank | unit | why | categories |
|---|---|---|---|
| 1 | `src/app/admin/**`, `lib/auth.ts`, `proxy.ts`, `api/session` | auth boundary | SEC, STATE |
| 2 | `lib/content-admin.ts`, `lib/uploads.ts`, admin forms | Firestore/Storage writes, doctor's typed text | ERR, BND |
| 3 | `lib/article-approval.ts`, `publish-schedule.ts`, `article-status.ts` | publication time, time zone | BND, CONC |
| 4 | `lib/slug.ts`, `lib/content.ts` | public URLs, caching | STATE, CONTRACT |
| 5 | `lib/markdown-media.ts`, `ContentDetail`, `ArticlePreview`, `schema.ts` | untrusted text to HTML/JSON-LD | SEC, BND |
| 6 | `AnalyticsConsent`, `contact-stats*`, `api/olcum` | consent, public endpoint | STATE, SEC |
| 7 | `next.config.ts`, `sitemap.ts`, `metadata.ts`, not-found | SEO, headers | CONTRACT |
| 8 | `HomeHero`, `MotionObserver`, `Header` | first screen, reduced motion | BND, STATE |
| 9 | `scripts/*` | bulk writes | ERR |

## Findings
| id | file | cat | sev | defect | status | test |
|---|---|---|---|---|---|---|
| BH-01 | `src/app/admin/**/page.tsx` | SEC | high | session was checked in the shared admin layout, not in each page | fixed | `admin-session-guard.test.ts` |
| BH-02 | `src/app/admin/actions.ts`, `src/proxy.ts` | ERR | medium | saving with an expired session redirected and discarded the typed article | fixed | `admin-session-guard.test.ts` |
| BH-03 | `src/app/api/olcum/route.ts` | RES | low | request body was fully read before the size limit, which counted characters | fixed | `contact-route.test.ts` |
| BH-04 | `src/components/admin/*Form*.tsx`, `ApprovalActions.tsx`, `lib/form-action.ts` | ERR | medium | a failed request (offline, timeout, new deployment) threw into the error boundary and discarded the typed article or rejection note | fixed | `admin-forms-hardening.test.tsx`, live |
| BH-05 | `lib/validation.ts`, `lib/article-approval.ts` | BND | low | submitted CRLF counted twice, so text within the visible limit was refused; CRLF was stored | fixed | `admin-forms-hardening.test.tsx` |
| BH-06 | `lib/uploads.ts` | ERR | low | `deleteImage` could throw without a bucket, so a completed delete was reported as failed | fixed | `admin-forms-hardening.test.tsx` |
| BH-07 | `lib/firebase-admin.ts`, `next.config.ts`, `scripts/*.mjs` | BND | low | empty env values (as in `env-example.txt`) blocked the public fallback | fixed | `admin-forms-hardening.test.tsx` |
| BH-08 | `components/admin/VideoFields.tsx` | CONTRACT | low | browser refused addresses without a scheme although the server accepts them | fixed | `admin-forms-hardening.test.tsx` |
| BH-09 | `lib/schema.ts`, `app/sitemap.ts`, `makaleler/[id]/page.tsx` | CONTRACT | low | scheduled articles reported a modification date (approval) earlier than their publication date | fixed | `publication-dates.test.ts` |
| BH-10 | `lib/schema.ts` | BND | low | `lastReviewed` used the UTC day; edits between 00:00 and 03:00 in Istanbul showed the previous day | fixed | `publication-dates.test.ts` |
| BH-11 | `lib/markdown-media.ts`, `lib/schema.ts` | BND | medium | citation addresses in `<...>`, `**...**`, closing quotes or before an ellipsis produced broken links; JSON-LD carried raw Markdown | fixed | `markdown-hardening.test.tsx` |
| BH-12 | `admin/ArticlePreview.tsx`, `lib/markdown-url.ts` | CONTRACT | low | approval preview dropped `tel:`/`whatsapp:` links that the public page shows | fixed | `markdown-hardening.test.tsx` |
| BH-13 | `next.config.ts` | CONTRACT | low | the CSP blocked images from a host the Markdown renderer allows | fixed | `markdown-hardening.test.tsx` |
| BH-14 | `admin/AdminNotice.tsx`, `ApprovalActions.tsx`, `UnscheduleForm.tsx` | STATE | low | approve/reject/unschedule messages (with the publication date) unmounted together with the card and were never seen | fixed | live |
| BH-15 | `app/not-found.tsx` | CONTRACT | medium | 404 page of unmatched addresses: the cookie preferences button did nothing, contact clicks and the landing were not counted, no skip link | fixed | e2e BH-15 |
| BH-16 | `AnalyticsConsent.tsx` | CONC | low | consent accepted in another tab loaded GTM before the consent update was written | fixed | e2e BH-16 |
| BH-17 | `motion/MotionObserver.tsx` | BND | low | sections not scrolled to yet printed blank; an element more than about nine screens tall (long reference list) never became visible | fixed | e2e BH-17 (2 tests) |
| BH-18 | `lib/contact-stats.ts` | BND | low | visitors with Cubot phones were dropped as bots | fixed | `contact-stats.test.ts` |
| BH-19 | `scripts/seed-content.mjs` | BND | low | a too long YouTube id was cut to 11 characters; a repeated record id silently overwrote the first record | fixed | `seed-script.test.ts` |
| BH-20 | `data/sister-sites.ts` | BND | low | Turkish lowercasing hid "SIBO" from the topic match (helper unused on this site) | fixed | `sister-sites.test.ts` |
| BH-21 | `lib/content-admin.ts`, `lib/slug.ts` | STATE | medium | deleting the first of several articles with the same address moved the numbered ones, whose published addresses then returned 404 | fixed | `slug-after-delete.test.ts` |
| BH-22 | `MobileCtaBar.module.css` | CONTRACT | low | a link reached with the keyboard could stay hidden behind the fixed contact bar on small screens | fixed | e2e BH-22 |
| BH-23 | `(site)/makaleler/page.tsx`, `(site)/videolar/page.tsx` | STATE | medium | the prepared HTML showed "loading" instead of the list: nothing without JavaScript, a needless flash with it | fixed | e2e BH-23 |
| BH-24 | `AnalyticsConsent.tsx` | STATE | low | side effect of BH-15: the 404 page under `/admin` counted staff visits and offered analytics cookies | fixed | e2e BH-24 |
| BH-25 | `admin/AdminNotice.tsx` | STATE | low | side effect of BH-14: the success message of one article stayed next to the failure of the next | fixed | `admin-notice.test.ts` |
| BH-26 | src/components/MobileCtaBar.module.css, src/components/AnalyticsConsent.module.css, src/app/(site)/layout.module.css | CONTRACT | medium | Printed pages carried the fixed contact bar, cookie card and skip link on every sheet, over the text | fixed | e2e BH-26 |
| BH-27 | src/components/admin/AdminNotice.tsx | CONTRACT | low | The approval message appeared thousands of pixels above the pressed button when several long articles were waiting | fixed | browser script against the fake (message at -4029px before, on screen after); no test in the repo, the admin e2e needs credentials |
| BH-28 | src/components/Header.module.css | CONTRACT | low | The mobile menu button was invisible with forced colours | fixed | e2e BH-28 |
| BH-29 | src/components/AnalyticsConsent.module.css | BND | low | The cookie dialog ran off the top of short or strongly zoomed screens, its close button out of reach | fixed | e2e BH-29 |
| BH-30 | src/components/AnalyticsConsent.tsx | STATE | low | The policy link inside the cookie dialog opened the page with the dialog still over it | fixed | e2e BH-30 |
| BH-31 | README.md | CONTRACT | low | Production notes left out the public Firebase values the login needs at build time | fixed | documentation |
| BH-32 | src/app/login/LoginForm.tsx, src/lib/login-error.ts | ERR | low | A connection lost after an accepted password was reported as wrong details | fixed | tests/login-error.test.ts |
| BH-33 | src/lib/slug.ts | CONTRACT | medium | Side effect of BH-21: a stored slug over 80 characters that ends in a year became valid, which would move a published address | fixed | tests/slug-after-delete.test.ts |

## Eliminated bug classes
| pattern | instances fixed | guard |
|---|---|---|
| admin page without its own session check | 9 pages | test enumerates every `page.tsx` under `src/app/admin` |
| server action that redirects on a missing session | 8 actions | test enumerates every export of `actions.ts` |
| `useActionState` over a bare server action | 5 forms | `keepFormOnFailure` |
| `process.env.X ?? fallback` | 5 | `\|\|` |
| two lists of allowed image hosts drifting apart | 1 | test compares the CSP with `ALLOWED_IMAGE_HOSTS` |

## Yield
| round | targets | findings | confirmed | rejected | medium+ |
|---|---|---|---|---|---|
| 1 | admin auth SEC, session STATE, counter endpoint RES | 4 | 3 | 1 | 2 |
| 2 | admin forms ERR, content writes BND/ERR, env BND | 6 | 5 | 1 | 1 |
| 3 | scheduling BND/CONC, slugs STATE, publication dates CONTRACT | 6 | 2 | 4 | 0 |
| 4 | Markdown/citations BND, media CONTRACT, approval UI STATE | 6 | 4 | 2 | 1 |
| 5 | consent STATE, 404 CONTRACT, motion BND, hero layout, bot filter | 5 | 4 | 1 | 1 |
| 6 | scripts BND, sister/service/related link helpers BND, public components STATE, counters page | 5 | 2 | 3 | 0 |
| 7 | full diff of rounds 1-6 (all categories), auth, form, publishing and outage flows repeated in a browser | 0 | 0 | 0 | 0 |
| 8 | slug stability on delete, random-input checks of the slug, citation, text, schedule and link parsers | 1 | 1 | 0 | 1 |
| 9 | public pages without JavaScript, by keyboard, at 320 px and with reduced motion; diff read by a fresh reviewer | 5 | 4 | 1 | 1 |
| 10 | publishing time against page caches (11 minutes live), two admin tabs, double submit, slow backend, random records, image formats, link/redirect/metadata crawl | 0 | 0 | 0 | 0 |
| 11 | fresh review of the whole code base, print, forced colours, high zoom, dialog navigation, docs | 8 | 6 | 0 | 1 |
| 12 | regression review of the whole diff, contrast, names, focus and headings on 19 pages at two widths, back navigation, anchors, login errors | 3 | 2 | 1 | 1 |
| 13 | admin saving with an expired session, no connection, a broken image, unreachable storage and a failing database; unit tests in three other time zones | 0 | 0 | 0 | 0 |

## Rejected
- R1: `500` for malformed percent-encoding in dynamic routes: raised by Next.js before app code runs.
- R2: deleting an article may remove an image shared with its revision: depends on how makale-studio reuses images; open question.
- R3: approval lock, slot choice around 10:00 and midnight, unschedule guard, slug freeze on first edit: checked live, correct.
- R3: when an article with a shared slug is deleted, the `-2` article moves to the bare slug and its old address returns 404. Real but rare; a suffix redirect would also catch titles such as `omega-3`, so nothing was changed (open question). Later confirmed and fixed as BH-21.
- R3: Firestore outage: cached pages, lists and sitemap keep answering; only an uncached article page returns 500 (not 404), which is right for search engines.
- R4: raw HTML, `javascript:` links, foreign images and `</script>` in JSON-LD: escaped or dropped as intended.
- R4: GFM footnotes get English labels (`Footnotes`): screen-reader only, no evidence that articles use footnotes.
- R5: hero clipping or horizontal overflow at 9 screen sizes, reduced motion, mobile hero animation, menu to section links: checked in a browser, correct.
- R5: stale e2e expectations (`/hakkinda` redirect, admin menu entries) were updated. The admin CRUD e2e test needs credentials and was skipped.
- R6: `retry` prop of the error pages: provided by this Next.js version.
- R6: `/agri/` in `service-links.ts` also matches "çağrı": no article title triggers it, link target would still be a valid page.
- R6: article cover on `storage.googleapis.com` would not pass the image optimizer: no evidence that any record uses that host for covers.
- R8: 100,000 random inputs: no lost citation text, broken emoji, taken or past publishing slot, or article address moved by adding or editing another article.
- R9: headings, labels, ids, image texts, horizontal overflow and hydration at 320 px on 12 pages: no defect. The mobile menu needs JavaScript; the footer has the same links.
- R9: until the cookie notice is answered it can cover a focused footer link on a small screen: the notice comes with its own buttons, left as is.
- R10: a scheduled article reaches cached lists within five minutes plus one visit, as designed; an address requested before its time keeps answering 404 for the same period.
- R10: two tabs approving, unscheduling, editing or deleting the same article: the later one gets a clear message and keeps the typed text. Two tabs editing the same article: the last save wins (open question).
- R11: search title and description missing from the article edit form (already an open question); wording of the anonymous count in the privacy text (open question, legal text).
- R12: contrast of the pending count badge in the admin menu (3.56:1): a design colour, left alone.
- R13: every failed save keeps the typed text, stores nothing and succeeds on retry.

## Stop
Rounds 1-7 ended by the stop rule; from round 8 on the hunt was extended by time.
Round 13 was the last: the planned angles were covered and two of the last four rounds found nothing.

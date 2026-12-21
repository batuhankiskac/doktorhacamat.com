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

## Rejected
- R1: `500` for malformed percent-encoding in dynamic routes: raised by Next.js before app code runs.
- R2: deleting an article may remove an image shared with its revision: depends on how makale-studio reuses images; open question.
- R3: approval lock, slot choice around 10:00 and midnight, unschedule guard, slug freeze on first edit: checked live, correct.
- R3: when an article with a shared slug is deleted, the `-2` article moves to the bare slug and its old address returns 404. Real but rare; a suffix redirect would also catch titles such as `omega-3`, so nothing was changed (open question).
- R3: Firestore outage: cached pages, lists and sitemap keep answering; only an uncached article page returns 500 (not 404), which is right for search engines.
- R4: raw HTML, `javascript:` links, foreign images and `</script>` in JSON-LD: escaped or dropped as intended.
- R4: GFM footnotes get English labels (`Footnotes`): screen-reader only, no evidence that articles use footnotes.

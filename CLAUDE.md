# Marcus Holden portfolio

Static HTML, no build step. Every page carries its own `<style>` block.
Palette lives in `theme.css` (linked from every page): near-black surfaces, silver text, gold accent `#DAA520`. Page-only colors stay in that page's own `:root`.
New project pages start from `" project-template.html"` (the filename has a leading space).

## Preview

Built-in browser, server name `portfolio` (python http.server on http://127.0.0.1:8420).
Add `?v=N` to the URL after edits to dodge the cache.

## Definition of done

A change is not done until it passes every check below. Fix what fails, re-check, then report.

1. **Look at it.** Open each changed page at 1440, 768 and 375 px wide. Check for:
   horizontal overflow, broken or stretched images, awkward line breaks (one word alone on a line),
   overlapping elements, empty bands.
2. **Contrast.** Body text ≥ 4.5:1, large text and UI ≥ 3:1, measured in the browser.
3. **Design rules (Impeccable).** No small label/kicker above headings, no gradient text,
   heading levels in order, real `<a href>` links, every `<img>` has alt text and width/height,
   motion respects `prefers-reduced-motion`.
4. **Console.** No errors, no 404s for images or links.
5. **Copy.** When page text was written or rewritten, run `slop-stopper:final-review` on it so it reads
   like Marcus, not like AI. Keep his facts; never add claims.
6. **Report.** Say what was checked, what was fixed, and anything still open. Never say "done" for a check that did not run.

Taste is Marcus's call: flag it, don't decide it.

## Content rules

- **Villa Albertine (SCADpro):** title "Villa Albertine x SCADpro – Sponsored Course"; affiliation is SCAD,
  never imply he worked for Villa Albertine; describe only his individual role. No project claims beyond
  the partner-approved statement.
- **Apple "Hand to Hand":** a student concept, not affiliated with Apple. Say so on the page.
- Never invent metrics, quotes, testimonials or outcomes. Ask.

## Git

- Commit only when Marcus says so.
- Never commit the full-size photo originals (`UXClubShoot-*.jpg`, ~15 MB each). Use resized copies.

import { describe, expect, it } from "vitest";
import { customCodeSchema, isCompleteHtml, parseHead, readCustomCode } from "./custom-code";

const ANALYTICS = `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-1&amp;l=x"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  if (1 < 2 && "<b>") dataLayer.push(1);
</script>`;

const TAG_MANAGER = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-1"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;

describe("custom code", () => {
  it("reads header code of the usual services", () => {
    const [loader, inline] = parseHead(ANALYTICS)!;
    expect(loader).toEqual({
      name: "script",
      props: { async: true, src: "https://www.googletagmanager.com/gtag/js?id=G-1&l=x" },
      content: "",
    });
    expect(inline.content).toContain('if (1 < 2 && "<b>")');
    expect(parseHead(`<META name=google-site-verification content='a"b' />`)).toEqual([
      { name: "meta", props: { name: "google-site-verification", content: 'a"b' } },
    ]);
    expect(parseHead('<noscript><img src="https://facebook.com/tr" /></noscript>')).toHaveLength(1);
    expect(parseHead("")).toEqual([]);
  });

  it("refuses header code that would end the head or cannot be shown", () => {
    for (const code of [
      "hello",
      "<div></div>",
      "<title>x</title>",
      "<script>",
      "<!-- open",
      '<meta name="a',
      '<link rel="preload" onload="x()">',
      '<script children="x"></script>',
      "</script>",
      "<script><!-- <script> </script>",
    ])
      expect(parseHead(code), code).toBeNull();
  });

  it("accepts complete page code and refuses code that would swallow the page", () => {
    for (const code of [
      "",
      TAG_MANAGER,
      ANALYTICS,
      "Hi <b>you</b><br><p>One<p>Two",
      '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>',
    ])
      expect(isCompleteHtml(code), code).toBe(true);
    for (const code of [
      "<div>",
      "</div>",
      "</div><div>",
      "<script>x()",
      "<style>a{}",
      "<!-- x",
      '<a href="',
      "<div",
      "</body>",
    ])
      expect(isCompleteHtml(code), code).toBe(false);
  });

  it("starts empty and limits the length", () => {
    expect(readCustomCode(null)).toEqual({ head: "", body: "", footer: "" });
    const input = { head: "", body: "x".repeat(10_001), footer: "" };
    expect(customCodeSchema.safeParse(input).success).toBe(false);
  });

  it("checks hostile input quickly", () => {
    const start = Date.now();
    for (const part of ["<a ", "<script>", "<!--", "<a '", "<"])
      isCompleteHtml(part.repeat(10_000 / part.length));
    expect(Date.now() - start).toBeLessThan(2000);
  });
});

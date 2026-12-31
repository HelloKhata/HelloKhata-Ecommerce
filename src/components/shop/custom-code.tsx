import { createElement } from "react";
import { parseHead } from "@/lib/custom-code";

/*
 * Both are part of the server's HTML: Google and Facebook look for their verification tags
 * without running scripts. Scripts may change their surroundings before React starts, so
 * differences are not reported.
 */

/** The merchant's tags for `<head>`. */
export function HeadCode({ code }: { code: string }) {
  return parseHead(code)?.map(({ name, props, content }, index) =>
    createElement(name, {
      ...props,
      key: index,
      suppressHydrationWarning: true,
      ...(content && { dangerouslySetInnerHTML: { __html: content } }),
    }),
  );
}

/** The merchant's HTML in the page itself. */
export function PageCode({ code }: { code: string }) {
  if (!code) return null;
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: code }} />;
}

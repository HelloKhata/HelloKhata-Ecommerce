import { z } from "zod";

export const CODE_PLACES = ["head", "body", "footer"] as const;
export type CodePlace = (typeof CODE_PLACES)[number];

export const MAX_CODE_LENGTH = 10_000;

export type HeadTag = { name: string; props: Record<string, string | true>; content?: string };

type Tag = {
  name: string;
  attributes: string;
  isClosing: boolean;
  /** Everything up to the closing tag, for tags whose content is not HTML */
  content?: string;
};

const ATTRIBUTES = `((?:"[^"]*"|'[^']*'|[^'">])*)`;
const RAW_TAGS = ["script", "style", "noscript", "iframe", "textarea", "title"];
const PATTERN = new RegExp(
  `<!--[\\s\\S]*?-->` +
    `|<(${RAW_TAGS.join("|")})(?=[\\s/>])${ATTRIBUTES}>([\\s\\S]*?)</\\1\\s*>` +
    `|<(/?)([a-z][^\\s/>]*)${ATTRIBUTES}>`,
  "gi",
);

/** Splits code into its tags and the text between them. Null when a tag or comment stays open. */
function readTags(code: string): { tags: Tag[]; text: string } | null {
  const tags: Tag[] = [];
  let isBroken = false;
  const text = code.replace(PATTERN, (_, raw, rawAttributes, content, slash, name, attributes) => {
    if (raw) {
      tags.push({ name: raw.toLowerCase(), attributes: rawAttributes, isClosing: false, content });
      // Browsers then ignore the first </script> and swallow the rest of the page
      if (/<!--[\s\S]*<script/i.test(content)) isBroken = true;
    } else if (name) {
      tags.push({ name: name.toLowerCase(), attributes, isClosing: slash === "/" });
      if (RAW_TAGS.includes(name.toLowerCase())) isBroken = true;
    }
    return " ";
  });
  return isBroken || /<[a-z/!?]/i.test(text) ? null : { tags, text };
}

/** Tags without an end, and tags whose end HTML lets people leave out. */
const NEVER_COUNTED = new Set(
  (
    "area base br col embed hr img input link meta source track wbr " +
    "p li dt dd tr td th thead tbody tfoot option"
  ).split(" "),
);
const PAGE_TAGS = ["html", "head", "body"];

/**
 * Whether code can stand in the page without damaging what follows it. It says nothing about
 * what the code does: that is up to the merchant.
 */
export function isCompleteHtml(code: string): boolean {
  const result = readTags(code);
  if (!result) return false;
  const open = new Map<string, number>();
  for (const { name, attributes, isClosing, content } of result.tags) {
    if (PAGE_TAGS.includes(name)) return false;
    if (content !== undefined || NEVER_COUNTED.has(name) || attributes.endsWith("/")) continue;
    const count = (open.get(name) ?? 0) + (isClosing ? -1 : 1);
    if (count < 0) return false;
    open.set(name, count);
  }
  return [...open.values()].every((count) => count === 0);
}

const WITH_CONTENT = ["script", "style", "noscript"];
const WITHOUT_CONTENT = ["meta", "link"];

/** React's names for attributes that it does not accept as HTML writes them. */
const PROP_NAMES: Record<string, string> = {
  charset: "charSet",
  class: "className",
  crossorigin: "crossOrigin",
  fetchpriority: "fetchPriority",
  "http-equiv": "httpEquiv",
  hreflang: "hrefLang",
  imagesizes: "imageSizes",
  imagesrcset: "imageSrcSet",
  itemprop: "itemProp",
  nomodule: "noModule",
  referrerpolicy: "referrerPolicy",
};
const SWITCHES = ["async", "defer", "disabled", "nomodule"];
/** `on…` needs a function in React, and the others mean something else there. */
const UNUSABLE = /^(on.*|style|key|ref|children)$/;

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', "#39": "'", lt: "<", gt: ">" };

function readProps(attributes: string): HeadTag["props"] | null {
  const props: HeadTag["props"] = {};
  const pattern = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  for (const [, rawName, double, single, plain] of attributes.matchAll(pattern)) {
    const name = rawName.toLowerCase();
    if (UNUSABLE.test(name) || !/^[a-z][a-z0-9:_.-]*$/.test(name)) return null;
    const value = (double ?? single ?? plain ?? "").replace(
      /&(amp|quot|#39|lt|gt);/g,
      (_, entity: string) => ENTITIES[entity],
    );
    props[PROP_NAMES[name] ?? name] = SWITCHES.includes(name) ? true : value;
  }
  return props;
}

/**
 * Reads code for `<head>` tag by tag, because React cannot put plain HTML there. Null when it
 * has anything that does not belong there: browsers would end the head at that point.
 */
export function parseHead(code: string): HeadTag[] | null {
  const result = readTags(code);
  if (!result || result.text.trim()) return null;
  const head: HeadTag[] = [];
  for (const { name, attributes, isClosing, content } of result.tags) {
    const isAllowed = (content === undefined ? WITHOUT_CONTENT : WITH_CONTENT).includes(name);
    const props = readProps(attributes);
    if (!isAllowed || isClosing || !props) return null;
    head.push({ name, props, content });
  }
  return head;
}

const code = z.string().trim().max(MAX_CODE_LENGTH);

/** Code of the merchant, such as Google Analytics, for every page of the shop. */
export const customCodeSchema = z.object({
  head: code.refine((value) => parseHead(value) !== null),
  body: code.refine(isCompleteHtml),
  footer: code.refine(isCompleteHtml),
} satisfies Record<CodePlace, z.ZodType>);

export type CustomCode = z.infer<typeof customCodeSchema>;

export const readCustomCode = (saved: unknown): CustomCode =>
  customCodeSchema.catch({ head: "", body: "", footer: "" }).parse(saved);

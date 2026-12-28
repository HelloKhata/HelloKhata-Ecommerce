/** Subdomains that a merchant cannot have. */
const RESERVED = new Set(
  "www app api admin dashboard shop shops store stores mail smtp ftp cdn static media assets img images help support blog docs status billing pay payment payments login auth account accounts dev test staging demo hellokhata hello-khata erp".split(
    " ",
  ),
);

export type Host = { kind: "platform" } | { kind: "shop"; slug: string } | { kind: "unknown" };

/** Decides from the `Host` header whether a request is for the platform or a shop. */
export function parseHost(host: string | null, rootDomain: string): Host {
  const name = host?.toLowerCase();
  if (name === rootDomain) return { kind: "platform" };
  if (name?.endsWith(`.${rootDomain}`)) {
    const slug = name.slice(0, -rootDomain.length - 1);
    if (isSlug(slug)) return { kind: "shop", slug };
  }
  return { kind: "unknown" };
}

export const isSlug = (value: string) => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(value);

export const isAllowedSlug = (value: string) => isSlug(value) && !RESERVED.has(value);

const isLocal = (rootDomain: string) => /^localhost(:|$)/.test(rootDomain);

export const shopUrl = (slug: string, rootDomain: string) =>
  `${isLocal(rootDomain) ? "http" : "https"}://${slug}.${rootDomain}`;

/**
 * Whether a form was sent by the ERP's own website, judged by the `Origin` header.
 * On a computer for development the ERP may use https and this app http. Browsers then send
 * "null" as the origin, which is accepted there and nowhere else.
 */
export const isFromErp = (
  origin: string | null,
  erpOrigin: string | undefined,
  rootDomain: string,
) =>
  erpOrigin !== undefined && (origin === erpOrigin || (origin === "null" && isLocal(rootDomain)));

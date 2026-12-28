import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { parseHost } from "@/lib/hosts";

/** Sends each domain to its part of the app: `app/(platform)` or `app/shop`. */
export function proxy(request: NextRequest) {
  const host = parseHost(request.headers.get("host"), env().ROOT_DOMAIN);
  const url = request.nextUrl.clone();
  const isShopPath = url.pathname === "/shop" || url.pathname.startsWith("/shop/");

  if (host.kind === "unknown") return new NextResponse("Unknown address", { status: 404 });
  if (host.kind === "platform") {
    // Shop pages exist only on the shop's own domain
    if (isShopPath) url.pathname = "/not-found";
    return isShopPath ? NextResponse.rewrite(url) : NextResponse.next();
  }
  url.pathname = `/shop${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Build files and pictures are the same on every domain
  matcher: ["/((?!_next/|media/|product-image/).*)"],
};

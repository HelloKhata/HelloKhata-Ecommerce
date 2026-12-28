import { NextResponse, type NextRequest } from "next/server";
import { isPreviewToken } from "@/lib/crypto";
import { findSite, PREVIEW_COOKIE } from "@/lib/shop";

/** `/preview?token=...` starts a preview of the draft design; `/preview` ends it. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const site = await findSite();
  // A relative address keeps the shop's domain; request.url has the internal one
  const response = new NextResponse(null, { status: 307, headers: { Location: "/" } });
  if (site && isPreviewToken(site.id, token))
    response.cookies.set(PREVIEW_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  else response.cookies.delete(PREVIEW_COOKIE);
  return response;
}

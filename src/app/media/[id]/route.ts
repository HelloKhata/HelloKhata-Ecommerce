import { z } from "zod";
import { db } from "@/lib/db";

/** Serves a logo or banner. The content behind an ID never changes. */
export async function GET(_: Request, { params }: RouteContext<"/media/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const media = id.success && (await db().media.findUnique({ where: { id: id.data } }));
  if (!media) return new Response(null, { status: 404 });
  return new Response(media.data, {
    headers: {
      "Content-Type": media.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

import { z } from "zod";
import { db } from "@/lib/db";
import { ErpError, fetchAsSite } from "@/lib/erp";
import { detectImage } from "@/lib/image";

const MAX_BYTES = 8 * 1024 * 1024;

/** Serves a product picture from the ERP. It is copied once, as loading it needs a token. */
export async function GET(_: Request, { params }: RouteContext<"/product-image/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const product =
    id.success &&
    (await db().product.findUnique({
      where: { id: id.data },
      include: { site: true, picture: true },
    }));
  if (!product || !product.image?.startsWith("/")) return new Response(null, { status: 404 });

  const version = `${product.image} ${product.erpUpdatedAt.getTime()}`;
  let { picture } = product;
  if (picture?.version !== version) {
    try {
      const path = `/products/${encodeURIComponent(product.sku)}/image`;
      const data = Buffer.from(await (await fetchAsSite(product.site, "GET", path)).arrayBuffer());
      const mime = detectImage(data);
      if (!mime || data.length > MAX_BYTES) return new Response(null, { status: 404 });
      picture = await db().productImage.upsert({
        where: { productId: product.id },
        update: { version, mime, data },
        create: { productId: product.id, version, mime, data },
      });
    } catch (error) {
      if (!(error instanceof ErpError)) throw error;
      // An older picture is better than none while the ERP is away
      if (!picture) return new Response(null, { status: 404 });
    }
  }
  return new Response(picture.data, {
    headers: { "Content-Type": picture.mime, "Cache-Control": "public, max-age=86400" },
  });
}

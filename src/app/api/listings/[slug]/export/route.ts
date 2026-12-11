import { getListing, readImage } from "@/lib/server/listings";
import { renderStaticPage } from "@/lib/server/staticPage";

export async function GET(req: Request, ctx: RouteContext<"/api/listings/[slug]/export">) {
  const { slug } = await ctx.params;
  const listing = await getListing(slug);
  if (!listing) return new Response("Not found", { status: 404 });
  const image = await readImage(listing.image);
  if (!image) return new Response("Image missing", { status: 404 });

  const mime = listing.image.endsWith(".png") ? "image/png" : listing.image.endsWith(".webp") ? "image/webp" : "image/jpeg";
  const pageUrl = new URL(`/s/${slug}`, req.url).toString();
  const html = await renderStaticPage(listing, image, mime, pageUrl);
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.html"`,
      "Cache-Control": "no-store",
    },
  });
}

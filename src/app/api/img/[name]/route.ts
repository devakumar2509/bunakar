import { readImage } from "@/lib/server/listings";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, ctx: RouteContext<"/api/img/[name]">) {
  const { name } = await ctx.params;
  const data = await readImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  const ext = name.split(".").pop()?.toLowerCase() || "";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": TYPES[ext] || "application/octet-stream",
      // Images are content-addressed by listing slug and never change.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

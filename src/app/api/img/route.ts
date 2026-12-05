import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// Hanya boleh mengambil gambar dari server MangaDex.
const allowed = (host: string) =>
  host === "uploads.mangadex.org" || host.endsWith(".mangadex.network");

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u");
  if (!u) return new Response("Missing url", { status: 400 });

  let target: URL;
  try {
    target = new URL(u);
  } catch {
    return new Response("Bad url", { status: 400 });
  }
  if (target.protocol !== "https:" || !allowed(target.hostname)) {
    return new Response("Forbidden", { status: 403 });
  }

  const upstream = await fetch(target.toString(), {
    headers: { "User-Agent": "SYRAEN/0.1" },
  });
  if (!upstream.ok || !upstream.body) {
    return new Response("Upstream error", { status: 502 });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      // Penting: biar Netlify membedakan gambar berdasarkan alamat lengkapnya.
      "Netlify-Vary": "query",
    },
  });
}

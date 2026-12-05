import type { MangaProvider, MangaItem, MangaType } from "../types";

const BASE = process.env.MANGA_API_BASE ?? "https://mangamint.kaedenoki.net/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(path: string): Promise<any> {
  const res = await fetch(`${BASE}${path}`, { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

// Pembaca yang toleran: nama field API ini bisa beda-beda, jadi kita coba beberapa kunci.
const str = (o: any, ...keys: string[]): string => {
  for (const k of keys) {
    const v = o?.[k];
    if (typeof v === "string" && v) return v;
  }
  return "";
};

const firstArray = (o: any): any[] => {
  if (Array.isArray(o)) return o;
  if (o && typeof o === "object") {
    for (const v of Object.values(o)) if (Array.isArray(v)) return v;
  }
  return [];
};

// Endpoint bisa berupa slug atau URL penuh. Ambil bagian terakhirnya saja.
const slugOf = (s: string) => s.split("/").filter(Boolean).pop() ?? "";

const toItem = (x: any): MangaItem => ({
  slug: slugOf(str(x, "endpoint", "slug")),
  title: str(x, "title"),
  cover: str(x, "thumb", "thumbnail", "cover", "image"),
  type: str(x, "type") || undefined,
  latest: str(x, "chapter", "latest_chapter") || undefined,
});

const valid = (i: MangaItem) => i.slug && i.title;

const listPath: Record<MangaType, (p: number) => string> = {
  manga: (p) => `/manga/popular/${p}`,
  manhwa: (p) => `/manhwa/${p}`,
  manhua: (p) => `/manhua/${p}`,
};

export const mangamint: MangaProvider = {
  async list(type, page) {
    const raw = await get(listPath[type](page));
    return firstArray(raw).map(toItem).filter(valid);
  },

  async search(query) {
    const raw = await get(`/search/${encodeURIComponent(query)}`);
    return firstArray(raw).map(toItem).filter(valid);
  },

  async detail(slug) {
    const raw = await get(`/manga/detail/${slug}/`);
    if (!raw || typeof raw !== "object") return null;
    const title = str(raw, "title");
    if (!title) return null;
    return {
      slug,
      title,
      cover: str(raw, "thumb", "thumbnail", "cover", "image"),
      synopsis: str(raw, "synopsis", "description"),
      status: str(raw, "status"),
      author: str(raw, "author"),
      genres: firstArray(raw.genre ?? raw.genres)
        .map((g: any) => (typeof g === "string" ? g : str(g, "genre_name", "name")))
        .filter(Boolean),
      chapters: firstArray(raw.chapter ?? raw.chapters)
        .map((c: any) => ({
          slug: slugOf(str(c, "chapter_endpoint", "endpoint", "slug")),
          title: str(c, "chapter_title", "title"),
        }))
        .filter((c) => c.slug),
    };
  },

  async chapter(slug) {
    const raw = await get(`/chapter/${slug}/`);
    const images = firstArray(raw?.chapter_image ?? raw?.images ?? raw)
      .map((x: any) => (typeof x === "string" ? x : str(x, "chapter_image_link", "image", "url", "src")))
      .filter((u: string) => u.startsWith("http"));
    if (!images.length) return null;
    return { title: str(raw, "title", "chapter_title") || slug, images };
  },
};
    

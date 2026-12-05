import type { MangaProvider } from "./types";
import { mangadex } from "./providers/mangadex";

// Gambar dilewatkan lewat server kita sendiri (/api/img),
// supaya tetap muncul walau jaringan pengguna memblokir MangaDex.
const proxy = (url: string) => (url ? `/api/img?u=${encodeURIComponent(url)}` : "");

export const provider: MangaProvider = {
  async list(type, page) {
    const items = await mangadex.list(type, page);
    return items.map((i) => ({ ...i, cover: proxy(i.cover) }));
  },

  async search(query) {
    const items = await mangadex.search(query);
    return items.map((i) => ({ ...i, cover: proxy(i.cover) }));
  },

  async detail(slug) {
    const d = await mangadex.detail(slug);
    return d ? { ...d, cover: proxy(d.cover) } : null;
  },

  async chapter(slug) {
    const c = await mangadex.chapter(slug);
    return c ? { ...c, images: c.images.map(proxy) } : null;
  },
};

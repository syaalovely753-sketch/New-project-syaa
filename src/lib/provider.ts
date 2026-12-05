import type { MangaProvider } from "./types";
import { jikan } from "./providers/jikan";
import { anilist } from "./providers/anilist";

// Jikan duluan. Kalau gagal atau hasilnya kosong, pindah ke AniList.
async function withFallback<T>(
  run: (p: MangaProvider) => Promise<T>,
  isEmpty: (r: T) => boolean
): Promise<T> {
  try {
    const r = await run(jikan);
    if (!isEmpty(r)) return r;
  } catch {
    // lanjut ke cadangan
  }
  return run(anilist);
}

export const provider: MangaProvider = {
  list: (type, page) => withFallback((p) => p.list(type, page), (r) => r.length === 0),
  search: (q) => withFallback((p) => p.search(q), (r) => r.length === 0),
  detail: (slug) => withFallback((p) => p.detail(slug), (r) => r === null),
  chapter: async () => null,
};

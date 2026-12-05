import type { MangaProvider, MangaItem, MangaType, LinkRef } from "../types";

const API = "https://api.jikan.moe/v4";
const PAGE_SIZE = "24";

type Params = [string, string][];

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(path: string, params: Params = [], revalidate = 3600): Promise<any> {
  const qs = new URLSearchParams();
  params.forEach(([k, v]) => qs.append(k, v));
  const query = qs.toString();
  const res = await fetch(`${API}${path}${query ? `?${query}` : ""}`, {
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`Jikan ${res.status}`);
  return res.json();
}

const toItem = (x: any, kind: "anime" | "manga"): MangaItem => ({
  slug: `${kind}-${x.mal_id}`,
  title: x.title_english || x.title || "",
  cover: x.images?.jpg?.large_image_url || x.images?.jpg?.image_url || "",
  type: x.type || undefined,
  latest:
    kind === "anime"
      ? x.episodes
        ? `${x.episodes} episode`
        : undefined
      : x.chapters
        ? `${x.chapters} chapter`
        : undefined,
});

const valid = (i: MangaItem) => i.title && !i.slug.endsWith("undefined");

export const jikan: MangaProvider = {
  async list(type: MangaType, page) {
    const base: Params = [
      ["page", String(page)],
      ["limit", PAGE_SIZE],
      ["sfw", "true"],
    ];
    if (type === "anime") {
      const raw = await get("/top/anime", base);
      return (raw.data ?? []).map((x: any) => toItem(x, "anime")).filter(valid);
    }
    const raw = await get("/top/manga", [...base, ["type", type]]);
    return (raw.data ?? []).map((x: any) => toItem(x, "manga")).filter(valid);
  },

  async search(query) {
    const params: Params = [
      ["q", query],
      ["limit", "12"],
      ["sfw", "true"],
    ];
    const [a, m] = await Promise.all([
      get("/anime", params, 600),
      get("/manga", params, 600),
    ]);
    return [
      ...(a.data ?? []).map((x: any) => toItem(x, "anime")),
      ...(m.data ?? []).map((x: any) => toItem(x, "manga")),
    ].filter(valid);
  },

  async detail(slug) {
    const match = /^(anime|manga)-(\d+)$/.exec(slug);
    if (!match) return null;
    const kind = match[1] as "anime" | "manga";
    const raw = await get(`/${kind}/${match[2]}/full`);
    const d = raw?.data;
    if (!d) return null;

    // Jaga-jaga: buang konten dewasa.
    if ((d.explicit_genres ?? []).length > 0) return null;
    if (typeof d.rating === "string" && d.rating.startsWith("Rx")) return null;

    const links: LinkRef[] = [];
    const seen = new Set<string>();
    const addLinks = (arr: any[]) =>
      arr.forEach((l: any) => {
        if (l?.url && !seen.has(l.url)) {
          seen.add(l.url);
          links.push({ name: l.name || "Link", url: l.url });
        }
      });
    addLinks(d.streaming ?? []);
    addLinks(d.external ?? []);
    if (d.url) addLinks([{ name: "MyAnimeList", url: d.url }]);

    const people = kind === "manga" ? d.authors : d.studios;
    return {
      slug,
      title: d.title_english || d.title || "",
      cover: d.images?.jpg?.large_image_url || d.images?.jpg?.image_url || "",
      synopsis: d.synopsis ?? "",
      status: d.status ?? "",
      author: (people ?? []).map((p: any) => p.name).filter(Boolean).join(", "),
      genres: [...(d.genres ?? []), ...(d.themes ?? [])].map((g: any) => g.name).filter(Boolean),
      chapters: [],
      links,
    };
  },

  // Jikan hanya menyediakan info, bukan isi chapter.
  async chapter() {
    return null;
  },
};

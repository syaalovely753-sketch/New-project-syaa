import type { MangaProvider, MangaItem, MangaType, ChapterRef } from "../types";

const API = "https://api.mangadex.org";
const PAGE_SIZE = 24;
const LANGS = ["id", "en"];

type Params = [string, string][];

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(path: string, params: Params = [], noStore = false): Promise<any> {
  const qs = new URLSearchParams();
  params.forEach(([k, v]) => qs.append(k, v));
  const query = qs.toString();
  const url = `${API}${path}${query ? `?${query}` : ""}`;
  const res = await fetch(url, noStore ? { cache: "no-store" } : { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`MangaDex ${res.status}`);
  return res.json();
}

// Ambil teks dari objek bahasa, misal { en: "...", id: "..." }
const pickText = (o: any, ...prefer: string[]): string => {
  if (!o || typeof o !== "object") return "";
  for (const k of prefer) if (o[k]) return o[k];
  const first = Object.values(o)[0];
  return typeof first === "string" ? first : "";
};

const coverOf = (m: any): string => {
  const rel = (m.relationships ?? []).find((r: any) => r.type === "cover_art");
  const file = rel?.attributes?.fileName;
  return file ? `https://uploads.mangadex.org/covers/${m.id}/${file}.256.jpg` : "";
};

const toItem = (m: any, type?: string): MangaItem => ({
  slug: m.id,
  title: pickText(m.attributes?.title, "en"),
  cover: coverOf(m),
  type,
});

const safeRatings: Params = [
  ["contentRating[]", "safe"],
  ["contentRating[]", "suggestive"],
];

const langParams = (): Params =>
  LANGS.map((l): [string, string] => ["availableTranslatedLanguage[]", l]);

const listBase = (): Params => [
  ["limit", String(PAGE_SIZE)],
  ["includes[]", "cover_art"],
  ["hasAvailableChapters", "true"],
  ...safeRatings,
  ...langParams(),
];

const origin: Record<MangaType, string[]> = {
  manga: ["ja"],
  manhwa: ["ko"],
  manhua: ["zh", "zh-hk"],
};

const chapterTitle = (a: any): string => {
  const base = a.chapter ? `Chapter ${a.chapter}` : "Oneshot";
  const lang = a.translatedLanguage ? ` (${String(a.translatedLanguage).toUpperCase()})` : "";
  return [base, a.title].filter(Boolean).join(" - ") + lang;
};

export const mangadex: MangaProvider = {
  async list(type, page) {
    const params: Params = [
      ...listBase(),
      ["offset", String((page - 1) * PAGE_SIZE)],
      ["order[followedCount]", "desc"],
      ...origin[type].map((l): [string, string] => ["originalLanguage[]", l]),
    ];
    const raw = await get("/manga", params);
    return (raw.data ?? []).map((m: any) => toItem(m, type));
  },

  async search(query) {
    const params: Params = [...listBase(), ["title", query], ["order[relevance]", "desc"]];
    const raw = await get("/manga", params);
    return (raw.data ?? []).map((m: any) => toItem(m));
  },

  async detail(slug) {
    const [mRaw, fRaw] = await Promise.all([
      get(`/manga/${slug}`, [
        ["includes[]", "cover_art"],
        ["includes[]", "author"],
      ]),
      get(`/manga/${slug}/feed`, [
        ["limit", "500"],
        ["order[chapter]", "desc"],
        ...safeRatings,
        ...LANGS.map((l): [string, string] => ["translatedLanguage[]", l]),
      ]),
    ]);

    const m = mRaw?.data;
    const attr = m?.attributes;
    if (!attr) return null;
    if (!["safe", "suggestive"].includes(attr.contentRating)) return null;

    // Satu entri per nomor chapter. Kalau ada versi Indonesia, utamakan itu.
    const seen = new Map<string, any>();
    for (const c of fRaw?.data ?? []) {
      const a = c.attributes ?? {};
      if (a.externalUrl || !a.pages) continue; // tidak bisa dibaca di MangaDex
      const key: string = a.chapter ?? c.id;
      const prev = seen.get(key);
      if (!prev || (a.translatedLanguage === "id" && prev.attributes.translatedLanguage !== "id")) {
        seen.set(key, c);
      }
    }
    const chapters: ChapterRef[] = Array.from(seen.values()).map((c: any) => ({
      slug: c.id,
      title: chapterTitle(c.attributes),
    }));

    return {
      slug,
      title: pickText(attr.title, "en"),
      cover: coverOf(m),
      synopsis: pickText(attr.description, "id", "en"),
      status: attr.status ?? "",
      author: (m.relationships ?? [])
        .filter((r: any) => r.type === "author")
        .map((r: any) => r.attributes?.name)
        .filter(Boolean)
        .join(", "),
      genres: (attr.tags ?? [])
        .filter((t: any) => t.attributes?.group === "genre")
        .map((t: any) => t.attributes?.name?.en)
        .filter(Boolean),
      chapters,
    };
  },

  async chapter(slug) {
    const [srv, info] = await Promise.all([
      get(`/at-home/server/${slug}`, [], true),
      get(`/chapter/${slug}`),
    ]);
    const hash = srv?.chapter?.hash;
    const files: string[] = srv?.chapter?.data ?? [];
    if (!srv?.baseUrl || !hash || files.length === 0) return null;
    return {
      title: chapterTitle(info?.data?.attributes ?? {}),
      images: files.map((f) => `${srv.baseUrl}/data/${hash}/${f}`),
    };
  },
};

import type { ChapterRef } from "./types";

const API = "https://api.mangadex.org";
const LANGS = ["id", "en"];

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(path: string, params: [string, string][]): Promise<any> {
  const qs = new URLSearchParams();
  params.forEach(([k, v]) => qs.append(k, v));
  const res = await fetch(`${API}${path}?${qs.toString()}`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`MangaDex ${res.status}`);
  return res.json();
}

// Cari judul yang sama di MangaDex (dicocokkan lewat ID MyAnimeList),
// lalu ambil daftar chapter yang benar-benar bisa dibaca di sana.
export async function findReadable(title: string, malId: string): Promise<ChapterRef[]> {
  const search = await get("/manga", [
    ["title", title],
    ["limit", "10"],
    ["contentRating[]", "safe"],
    ["contentRating[]", "suggestive"],
  ]);
  const match = (search.data ?? []).find(
    (m: any) => String(m.attributes?.links?.mal ?? "") === malId
  );
  if (!match) return [];

  const feed = await get(`/manga/${match.id}/feed`, [
    ["limit", "500"],
    ["order[chapter]", "desc"],
    ["contentRating[]", "safe"],
    ["contentRating[]", "suggestive"],
    ...LANGS.map((l): [string, string] => ["translatedLanguage[]", l]),
  ]);

  // Satu entri per nomor chapter. Kalau ada versi Indonesia, utamakan itu.
  const seen = new Map<string, any>();
  for (const c of feed?.data ?? []) {
    const a = c.attributes ?? {};
    if (a.externalUrl || !a.pages) continue;
    const key: string = a.chapter ?? c.id;
    const prev = seen.get(key);
    if (!prev || (a.translatedLanguage === "id" && prev.attributes.translatedLanguage !== "id")) {
      seen.set(key, c);
    }
  }

  return Array.from(seen.values()).map((c: any) => {
    const a = c.attributes;
    const base = a.chapter ? `Chapter ${a.chapter}` : "Oneshot";
    const lang = a.translatedLanguage ? ` (${String(a.translatedLanguage).toUpperCase()})` : "";
    return { slug: c.id, title: [base, a.title].filter(Boolean).join(" - ") + lang };
  });
}

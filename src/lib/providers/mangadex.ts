import type { ChapterData } from "../types";

const API = "https://api.mangadex.org";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(path: string, noStore = false): Promise<any> {
  const res = await fetch(
    `${API}${path}`,
    noStore ? { cache: "no-store" } : { next: { revalidate: 3600 } }
  );
  if (!res.ok) throw new Error(`MangaDex ${res.status}`);
  return res.json();
}

const chapterTitle = (a: any): string => {
  const base = a.chapter ? `Chapter ${a.chapter}` : "Oneshot";
  const lang = a.translatedLanguage ? ` (${String(a.translatedLanguage).toUpperCase()})` : "";
  return [base, a.title].filter(Boolean).join(" - ") + lang;
};

export const mangadex = {
  async chapter(slug: string): Promise<ChapterData | null> {
    const [srv, info] = await Promise.all([
      get(`/at-home/server/${slug}`, true),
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

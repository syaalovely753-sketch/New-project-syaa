export type MangaType = "anime" | "manga" | "manhwa" | "manhua";

export interface MangaItem {
  slug: string;
  title: string;
  cover: string;
  type?: string;
  latest?: string;
}

export interface ChapterRef {
  slug: string;
  title: string;
}

export interface LinkRef {
  name: string;
  url: string;
}

export interface MangaDetail {
  slug: string;
  title: string;
  cover: string;
  synopsis: string;
  status: string;
  author: string;
  genres: string[];
  chapters: ChapterRef[];
  links: LinkRef[];
}

export interface ChapterData {
  title: string;
  images: string[];
}

// Semua sumber data harus mengikuti kontrak ini.
export interface MangaProvider {
  list(type: MangaType, page: number): Promise<MangaItem[]>;
  search(query: string): Promise<MangaItem[]>;
  detail(slug: string): Promise<MangaDetail | null>;
  chapter(slug: string): Promise<ChapterData | null>;
}

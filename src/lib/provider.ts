import type { MangaProvider } from "./types";
import { mangadex } from "./providers/mangadex";

// Satu-satunya tempat yang perlu diubah kalau mau ganti sumber data.
export const provider: MangaProvider = mangadex;

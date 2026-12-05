import type { MangaProvider } from "./types";
import { mangamint } from "./providers/mangamint";

// Satu-satunya tempat yang perlu diubah kalau mau ganti sumber data.
export const provider: MangaProvider = mangamint;

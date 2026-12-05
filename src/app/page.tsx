import Link from "next/link";
import { provider } from "@/lib/provider";
import type { MangaItem, MangaType } from "@/lib/types";
import MangaCard from "@/components/MangaCard";
import ErrorBox from "@/components/ErrorBox";

export const revalidate = 3600;

const TYPES: { id: MangaType; label: string }[] = [
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
  { id: "manhwa", label: "Manhwa" },
  { id: "manhua", label: "Manhua" },
];

export default async function Home({
  searchParams,
}: {
  searchParams: { type?: string; page?: string };
}) {
  const type = (TYPES.find((t) => t.id === searchParams.type)?.id ?? "anime") as MangaType;
  const page = Math.max(1, Number(searchParams.page) || 1);

  let items: MangaItem[] = [];
  let error = "";
  try {
    items = await provider.list(type, page);
  } catch {
    error = "Sumber data lagi bermasalah. Coba lagi sebentar lagi ya.";
  }

  return (
    <>
      <section className="py-14 sm:py-20">
        <h1 className="font-display text-5xl font-semibold tracking-wide text-lav sm:text-7xl">SYRAEN</h1>
        <p className="mt-4 max-w-md text-lg text-ink/80">
          Semesta buat pecinta anime, manga, manhwa &amp; manhua.
        </p>
      </section>

      <nav className="mb-6 flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <Link
            key={t.id}
            href={`/?type=${t.id}`}
            className={`rounded-full px-4 py-1.5 text-sm ${
              t.id === type ? "bg-lav font-medium text-night" : "bg-plum text-mute"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {error ? (
        <ErrorBox message={error} />
      ) : items.length === 0 ? (
        <ErrorBox message="Belum ada judul di halaman ini." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((it) => (
            <MangaCard key={it.slug} item={it} />
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-between text-sm">
        {page > 1 ? (
          <Link href={`/?type=${type}&page=${page - 1}`} className="text-lav">
            Sebelumnya
          </Link>
        ) : (
          <span />
        )}
        {items.length > 0 && (
          <Link href={`/?type=${type}&page=${page + 1}`} className="text-lav">
            Berikutnya
          </Link>
        )}
      </div>
    </>
  );
}

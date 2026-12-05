import { provider } from "@/lib/provider";
import type { MangaItem } from "@/lib/types";
import MangaCard from "@/components/MangaCard";
import ErrorBox from "@/components/ErrorBox";

export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const q = (searchParams.q ?? "").trim();
  let items: MangaItem[] = [];
  let error = "";

  if (q) {
    try {
      items = await provider.search(q);
    } catch {
      error = "Pencarian lagi bermasalah. Coba lagi sebentar lagi ya.";
    }
  }

  return (
    <section className="py-8">
      <h1 className="mb-6 font-display text-2xl text-lav">{q ? `Hasil untuk "${q}"` : "Cari judul"}</h1>
      {error ? (
        <ErrorBox message={error} />
      ) : q && items.length === 0 ? (
        <ErrorBox message="Nggak ada hasil. Coba kata kunci lain." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((it) => (
            <MangaCard key={it.slug} item={it} />
          ))}
        </div>
      )}
    </section>
  );
                                                            }
      

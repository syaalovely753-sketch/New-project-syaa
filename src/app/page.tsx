import Link from "next/link";
import { provider } from "@/lib/provider";
import { findReadable } from "@/lib/readable";
import type { ChapterRef, MangaDetail } from "@/lib/types";
import ErrorBox from "@/components/ErrorBox";

export default async function MangaPage({ params }: { params: { slug: string } }) {
  let data: MangaDetail | null = null;
  let error = "";
  try {
    data = await provider.detail(params.slug);
  } catch {
    error = "Detail lagi nggak bisa dimuat. Coba lagi sebentar lagi ya.";
  }

  if (error) return <div className="py-8"><ErrorBox message={error} /></div>;
  if (!data) return <div className="py-8"><ErrorBox message="Judul ini nggak ketemu." /></div>;

  const isAnime = params.slug.startsWith("anime-");

  // Untuk manga/manhwa/manhua: cek apakah chapter-nya bisa dibaca langsung di sini.
  let chapters: ChapterRef[] = [];
  if (!isAnime) {
    try {
      chapters = await findReadable(data.title, params.slug.replace("manga-", ""));
    } catch {
      chapters = [];
    }
  }

  return (
    <article className="py-8">
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="w-40 shrink-0 overflow-hidden rounded-lg bg-plum sm:w-52">
          {data.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.cover} alt={data.title} className="w-full" />
          )}
        </div>
        <div>
          <h1 className="font-display text-3xl font-semibold text-lav">{data.title}</h1>
          <p className="mt-2 text-sm text-mute">
            {[data.author, data.status].filter(Boolean).join(" · ")}
          </p>
          {data.genres.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {data.genres.map((g) => (
                <span key={g} className="rounded-full bg-plum px-3 py-1 text-xs text-ink/80">
                  {g}
                </span>
              ))}
            </div>
          )}
          {data.synopsis && (
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink/80">{data.synopsis}</p>
          )}
        </div>
      </div>

      {!isAnime && (
        <>
          <h2 className="mb-3 mt-10 font-display text-xl text-lav">Chapter</h2>
          {chapters.length === 0 ? (
            <p className="text-sm text-mute">
              Chapter judul ini belum tersedia untuk dibaca di SYRAEN. Cek sumber resmi di bawah.
            </p>
          ) : (
            <ul className="divide-y divide-iris/50 rounded-lg bg-plum/60">
              {chapters.map((c) => (
                <li key={c.slug}>
                  <Link href={`/read/${c.slug}`} className="block px-4 py-3 text-sm hover:bg-iris/40">
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <h2 className="mb-3 mt-10 font-display text-xl text-lav">
        {isAnime ? "Tonton di sumber resmi" : "Sumber resmi"}
      </h2>
      {data.links.length === 0 ? (
        <p className="text-sm text-mute">Belum ada tautan sumber untuk judul ini.</p>
      ) : (
        <ul className="divide-y divide-iris/50 rounded-lg bg-plum/60">
          {data.links.slice(0, 10).map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-4 py-3 text-sm hover:bg-iris/40"
              >
                {l.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
      }

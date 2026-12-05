import Link from "next/link";
import { mangadex } from "@/lib/providers/mangadex";
import type { ChapterData } from "@/lib/types";
import ErrorBox from "@/components/ErrorBox";

// Gambar dilewatkan lewat server kita sendiri supaya tetap muncul
// walau jaringan pembaca memblokir server gambar MangaDex.
const proxy = (url: string) => `/api/img?u=${encodeURIComponent(url)}`;

export default async function ReadPage({ params }: { params: { slug: string } }) {
  let data: ChapterData | null = null;
  let error = "";
  try {
    data = await mangadex.chapter(params.slug);
  } catch {
    error = "Chapter lagi nggak bisa dimuat. Coba lagi sebentar lagi ya.";
  }

  if (error) return <div className="py-8"><ErrorBox message={error} /></div>;
  if (!data) return <div className="py-8"><ErrorBox message="Chapter ini nggak ketemu." /></div>;

  return (
    <article className="mx-auto max-w-2xl py-6">
      <Link href="/" className="text-sm text-lav">Kembali ke beranda</Link>
      <h1 className="my-4 font-display text-xl text-lav">{data.title}</h1>
      <div className="flex flex-col">
        {data.images.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={proxy(src)} alt={`Halaman ${i + 1}`} loading="lazy" className="w-full" />
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-mute">Chapter ini dimuat dari MangaDex.</p>
    </article>
  );
      }

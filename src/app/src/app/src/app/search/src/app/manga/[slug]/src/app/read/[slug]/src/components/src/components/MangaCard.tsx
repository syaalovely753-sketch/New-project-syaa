import Link from "next/link";
import type { MangaItem } from "@/lib/types";

export default function MangaCard({ item }: { item: MangaItem }) {
  return (
    <Link href={`/manga/${item.slug}`} className="group block">
      <div className="aspect-[3/4] overflow-hidden rounded-lg bg-plum">
        {item.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.cover}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug">{item.title}</p>
      {item.latest && <p className="mt-0.5 text-xs text-mute">{item.latest}</p>}
    </Link>
  );
        }
        

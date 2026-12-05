import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-10 border-b border-iris/60 bg-night/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <Link href="/" className="font-display text-xl font-semibold tracking-wide text-lav">
          SYRAEN
        </Link>
        <form action="/search" className="ml-auto flex w-full max-w-xs gap-2">
          <input
            name="q"
            required
            placeholder="Cari judul..."
            className="w-full rounded-full border border-iris bg-plum px-4 py-2 text-sm text-ink placeholder:text-mute"
          />
          <button className="rounded-full bg-lav px-4 py-2 text-sm font-medium text-night">Cari</button>
        </form>
      </div>
    </header>
  );
          }

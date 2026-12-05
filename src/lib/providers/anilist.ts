import type { MangaProvider, MangaItem, LinkRef } from "../types";

const API = "https://graphql.anilist.co";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function gql(
  query: string,
  variables: Record<string, unknown>,
  revalidate = 3600
): Promise<any> {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error("AniList query error");
  return json.data;
}

const FIELDS = `idMal title { romaji english } coverImage { large } format episodes chapters`;
const COUNTRY: Record<string, string> = { manga: "JP", manhwa: "KR", manhua: "CN" };

// Slug memakai ID MyAnimeList supaya sama dengan Jikan (jadi bisa saling cadangan).
const toItem = (x: any, kind: "anime" | "manga"): MangaItem => ({
  slug: `${kind}-${x.idMal}`,
  title: x.title?.english || x.title?.romaji || "",
  cover: x.coverImage?.large || "",
  type: x.format ? String(x.format).replace(/_/g, " ") : undefined,
  latest:
    kind === "anime"
      ? x.episodes
        ? `${x.episodes} episode`
        : undefined
      : x.chapters
        ? `${x.chapters} chapter`
        : undefined,
});

const valid = (x: any) => x.idMal && (x.title?.english || x.title?.romaji);

export const anilist: MangaProvider = {
  async list(type, page) {
    const kind = type === "anime" ? "anime" : "manga";
    const vars: Record<string, unknown> = { page, perPage: 24 };
    let q: string;
    if (type === "anime") {
      q = `query ($page: Int, $perPage: Int) { Page(page: $page, perPage: $perPage) { media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${FIELDS} } } }`;
    } else {
      q = `query ($page: Int, $perPage: Int, $country: CountryCode) { Page(page: $page, perPage: $perPage) { media(type: MANGA, format_in: [MANGA, ONE_SHOT], countryOfOrigin: $country, sort: POPULARITY_DESC, isAdult: false) { ${FIELDS} } } }`;
      vars.country = COUNTRY[type];
    }
    const data = await gql(q, vars);
    return (data.Page?.media ?? []).filter(valid).map((x: any) => toItem(x, kind));
  },

  async search(query) {
    const q = `query ($search: String) {
      anime: Page(perPage: 12) { media(search: $search, type: ANIME, isAdult: false) { ${FIELDS} } }
      manga: Page(perPage: 12) { media(search: $search, type: MANGA, isAdult: false) { ${FIELDS} } }
    }`;
    const d = await gql(q, { search: query }, 600);
    return [
      ...(d.anime?.media ?? []).filter(valid).map((x: any) => toItem(x, "anime")),
      ...(d.manga?.media ?? []).filter(valid).map((x: any) => toItem(x, "manga")),
    ];
  },

  async detail(slug) {
    const match = /^(anime|manga)-(\d+)$/.exec(slug);
    if (!match) return null;
    const kind = match[1] as "anime" | "manga";
    const q = `query ($id: Int, $type: MediaType) {
      Media(idMal: $id, type: $type) {
        idMal isAdult title { romaji english } coverImage { extraLarge large }
        description(asHtml: false) status genres
        studios(isMain: true) { nodes { name } }
        staff(perPage: 2, sort: RELEVANCE) { nodes { name { full } } }
        externalLinks { site url }
      }
    }`;
    const data = await gql(q, { id: Number(match[2]), type: kind.toUpperCase() });
    const m = data?.Media;
    if (!m || m.isAdult) return null;

    const links: LinkRef[] = (m.externalLinks ?? [])
      .filter((l: any) => l?.url)
      .map((l: any) => ({ name: l.site || "Link", url: l.url }));
    links.push({ name: "MyAnimeList", url: `https://myanimelist.net/${kind}/${m.idMal}` });

    const people = [
      ...(m.studios?.nodes ?? []).map((n: any) => n.name),
      ...(m.staff?.nodes ?? []).map((n: any) => n.name?.full),
    ].filter(Boolean);

    return {
      slug,
      title: m.title?.english || m.title?.romaji || "",
      cover: m.coverImage?.extraLarge || m.coverImage?.large || "",
      synopsis: String(m.description ?? "").replace(/<[^>]*>/g, " ").trim(),
      status: m.status ? String(m.status).replace(/_/g, " ").toLowerCase() : "",
      author: people.join(", "),
      genres: m.genres ?? [],
      chapters: [],
      links,
    };
  },

  // AniList hanya menyediakan info, bukan isi chapter.
  async chapter() {
    return null;
  },
};

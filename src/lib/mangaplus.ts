// Cliente server-side da API web oficial do MangaPlus (Shueisha).
// Piloto da Fase 1 do KAIRO — ver docs/API_REFERENCE.md §7.
//
// Endpoints (web API, JSON): base `jumpg-webapi.tokyo-cdn.com/api`
//   /title_list/all?format=json&lng=ptbr      → catálogo completo
//   /title_list/ranking?format=json&lng=ptbr  → ranking
//   /web/manga/detail?manga_id={id}&format=json
//   /web/page/viewer?chapter_id={id}&format=json
//
// ⚠️ Risco conhecido: 403 para IPs de datacenter (nginx da Shueisha).
// Este é exatamente o cenário que o piloto precisa medir: se as faixas
// da Netlify forem bloqueadas, a resposta traz `blocked: true` e o plano
// B documentado (Cloudflare Worker na frente) entra em cena.
//
// IDs compostos no padrão do projeto: `mpls__{titleId}__{chapterId}`.

const BASE = "https://jumpg-webapi.tokyo-cdn.com/api";

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "pt-BR,pt;q=0.9",
  Referer: "https://mangaplus.shueisha.co.jp/",
};

export interface MplsTitle {
  id: string; // titleId (string p/ UI)
  name: string;
  author: string | null;
  portraitImage: string | null;
  landscapeImage: string | null;
  language: string | null;
  hasChapters: boolean;
}

export interface MplsCatalog {
  titles: MplsTitle[];
  ranking: MplsTitle[];
}

/** Erro específico quando a Shueisha bloqueia o IP de origem (403). */
export class MplsBlockedError extends Error {
  readonly upstreamStatus: number;
  constructor(message: string, upstreamStatus = 403) {
    super(message);
    this.name = "MplsBlockedError";
    this.upstreamStatus = upstreamStatus;
  }
}

/** Fetch com timeout curto (teto de Functions: 10s) e detecção de bloqueio. */
async function mplsFetch<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: BROWSER_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    });
  } catch {
    throw new Error("MangaPlus indisponível (timeout/rede)");
  }
  if (res.status === 403 || res.status === 436) {
    throw new MplsBlockedError(
      `MangaPlus bloqueou o IP de origem (HTTP ${res.status})`,
      res.status,
    );
  }
  if (!res.ok) {
    throw new Error(`MangaPlus respondeu HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

/** Normaliza o node `title` do JSON protobuf-like do MangaPlus. */
function parseTitle(raw: unknown): MplsTitle | null {
  const t = raw as {
    titleId?: number;
    name?: string;
    author?: string;
    portraitImage?: string;
    landscapeImage?: string;
    language?: string;
    hidden?: number;
    titleStatus?: string;
  } | null;
  if (!t || typeof t.titleId !== "number" || !t.name) return null;
  return {
    id: String(t.titleId),
    name: t.name,
    author: t.author ?? null,
    portraitImage: t.portraitImage ?? null,
    landscapeImage: t.landscapeImage ?? null,
    language: t.language ?? null,
    hasChapters: t.titleStatus !== "REQUEST_CLOSED",
  };
}

/** Lista plana de títulos de qualquer resposta title_list/*. */
function extractTitles(json: unknown): MplsTitle[] {
  const root = json as {
    title_list_all?: { titleList?: { title?: unknown }[] };
    title_list_ranking?: { titleList?: { title?: unknown }[] };
  } | null;
  const list =
    root?.title_list_all?.titleList ?? root?.title_list_ranking?.titleList ?? [];
  const out: MplsTitle[] = [];
  for (const node of list) {
    const t = parseTitle(node?.title ?? node);
    if (t && t.hasChapters) out.push(t);
  }
  return out;
}

/** Catálogo completo (Webtoon + Magazine) em pt-BR. */
export async function mplsAllTitles(): Promise<MplsTitle[]> {
  const json = await mplsFetch<unknown>("/title_list/all?format=json&lng=ptbr");
  return extractTitles(json);
}

/** Ranking oficial em pt-BR. */
export async function mplsRanking(): Promise<MplsTitle[]> {
  const json = await mplsFetch<unknown>(
    "/title_list/ranking?format=json&lng=ptbr",
  );
  return extractTitles(json);
}

/** Piloto: catálogo + ranking em uma chamada (para medir viabilidade). */
export async function mplsCatalogPilot(): Promise<MplsCatalog> {
  const [all, ranking] = await Promise.allSettled([
    mplsAllTitles(),
    mplsRanking(),
  ]);
  const titles = all.status === "fulfilled" ? all.value : [];
  const rank = ranking.status === "fulfilled" ? ranking.value : [];
  if (all.status === "rejected" && ranking.status === "rejected") {
    throw all.reason instanceof Error ? all.reason : ranking.reason;
  }
  return { titles, ranking: rank };
}

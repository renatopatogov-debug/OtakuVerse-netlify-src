import { NextResponse } from "next/server";
import { cached, edgeCacheHeaders, NO_STORE_HEADERS } from "@/lib/cache";
import { mplsCatalogPilot, MplsBlockedError } from "@/lib/mangaplus";

// Piloto MangaPlus (Fase 1 do KAIRO) — endpoint de diagnóstico para medir
// a viabilidade real da fonte oficial da Shueisha DENTRO das Functions da
// Netlify (ver §7 do docs/API_REFERENCE.md). Não alimenta a UI ainda.
//
// Resposta OK  → { ok: true,  blocked: false, titles: amostra, counts }
// IP bloqueado → { ok: false, blocked: true,  upstream, hint } (HTTP 200
//                para o diagnóstico ficar explícito e NUNCA cachear erro)
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SAMPLE = 12;

export async function GET() {
  try {
    const data = await cached(
      "mangaplus:pilot:v1",
      15 * 60_000,
      mplsCatalogPilot,
    );
    return NextResponse.json(
      {
        ok: true,
        blocked: false,
        counts: { titles: data.titles.length, ranking: data.ranking.length },
        sample: {
          titles: data.titles.slice(0, SAMPLE).map((t) => ({
            id: t.id,
            name: t.name,
            author: t.author,
            language: t.language,
          })),
          ranking: data.ranking.slice(0, 5).map((t) => t.name),
        },
      },
      { headers: edgeCacheHeaders(900, 3600) },
    );
  } catch (err) {
    if (err instanceof MplsBlockedError) {
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          upstream: err.upstreamStatus,
          hint: "IP de origem bloqueado pela Shueisha — plano B: Cloudflare Worker / proxy residencial na frente (docs/API_REFERENCE.md §7.3)",
        },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      {
        ok: false,
        blocked: false,
        error: err instanceof Error ? err.message : "Erro MangaPlus",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}

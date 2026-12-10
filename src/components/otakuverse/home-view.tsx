"use client";

import { BookOpen, Clapperboard, Flame } from "lucide-react";
import { fetchJson, useAniListScores, useAsync } from "./use-async";
import { TrendingSection } from "./hero";
import { ContinueWatching } from "./continue-watching";
import {
  AnimeCard,
  GridSkeleton,
  MangaCard,
  Poster,
  type AnimeItemUI,
  type MangaItemUI,
} from "./cards";
import type { Nav } from "./types";

function ShelfTitle({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
      <span className="text-brand-ink">{icon}</span>
      {children}
    </h2>
  );
}

export function HomeView({ nav }: { nav: Nav }) {
  const animes = useAsync<{ total: number; items: AnimeItemUI[] }>(
    (signal) => fetchJson("/api/anime/latest?limit=14", { signal }),
    "home:latest",
  );
  const mangas = useAsync<{ total: number; items: MangaItemUI[] }>(
    (signal) => fetchJson("/api/manga/popular?limit=14", { signal }),
    "home:popular",
  );
  const scores = useAniListScores(animes.data?.items);

  const featured = animes.data?.items?.[0];

  return (
    <div className="space-y-10">
      {/* Hero carrossel + Em alta agora (AniList) com fallback estático */}
      <TrendingSection nav={nav} />

      {/* Continuar assistindo (histórico local do navegador) */}
      <ContinueWatching nav={nav} />

      {/* Destaque do dia (primeiro anime dos lançamentos) */}
      {featured ? (
        <section className="overflow-hidden rounded-2xl border border-border/60 bg-card">
          <button
            type="button"
            onClick={() => nav.push({ t: "anime-detail", cid: featured.upstreamCid })}
            className="group relative block h-44 w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 md:h-60"
          >
            <Poster
              src={featured.posterUrl}
              alt=""
              icon="anime"
              className="absolute inset-0 h-full w-full scale-110 opacity-30 blur-md"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
            <div className="absolute inset-0 flex items-center gap-4 p-5 md:gap-6 md:p-8">
              <div className="hidden w-28 shrink-0 overflow-hidden rounded-xl shadow-2xl sm:block md:w-36">
                <Poster
                  src={featured.posterUrl}
                  alt={featured.name}
                  icon="anime"
                  className="aspect-[2/3] h-auto w-full"
                />
              </div>
              <div className="min-w-0">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-ink">
                  <Flame className="h-3.5 w-3.5" /> Lançamento recente
                </p>
                <h3 className="truncate text-xl font-bold md:text-3xl">
                  {featured.name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {featured.year ?? ""} {featured.audioMix ? `• ${featured.audioMix}` : ""}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border/70 bg-secondary/90 px-4 py-2 text-sm font-semibold text-foreground transition-colors group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-white">
                  Ver episódios →
                </span>
              </div>
            </div>
          </button>
        </section>
      ) : null}

      {/* Últimos animes */}
      <section>
        <ShelfTitle icon={<Clapperboard className="h-5 w-5" />}>
          Últimos animes lançados
        </ShelfTitle>
        {animes.loading ? (
          <GridSkeleton count={6} />
        ) : animes.error ? (
          <p className="text-sm text-destructive">Erro: {animes.error}</p>
        ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7">
            {animes.data?.items.map((a) => (
              <AnimeCard
                key={a.id}
                anime={a}
                score={scores?.[a.id] ?? null}
                onClick={() => nav.push({ t: "anime-detail", cid: a.upstreamCid })}
              />
            ))}
          </div>
        )}
      </section>

      {/* Mangás em alta */}
      <section>
        <ShelfTitle
          icon={
            <span className="text-success-ink">
              <BookOpen className="h-5 w-5" />
            </span>
          }
        >
          Mangás em alta
        </ShelfTitle>
        {mangas.loading ? (
          <GridSkeleton count={6} />
        ) : mangas.error ? (
          <p className="text-sm text-destructive">Erro: {mangas.error}</p>
        ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7">
            {mangas.data?.items.map((m) => (
              <MangaCard
                key={m.id}
                manga={m}
                onClick={() => nav.push({ t: "manga-detail", id: m.id })}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

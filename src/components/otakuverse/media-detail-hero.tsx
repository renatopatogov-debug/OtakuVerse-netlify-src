"use client";

// Cabeçalho único das telas de detalhe de anime (catálogo principal, fonte
// HLS animesfhd e fonte alternativa). Mesma hierarquia, espaçamento e
// tokens de cor para as três — só os dados mudam (Familiarity).

import type { ReactNode } from "react";
import { GENRE_PT, Poster } from "./cards";

export interface MediaDetailHeroProps {
  title: string;
  /** Capa vertical (2:3). */
  posterUrl?: string | null;
  /** Banner horizontal; sem ele, a capa vira fundo desfocado. */
  bannerUrl?: string | null;
  /** Linha acima do título (selo da fonte, favorito, nota…). */
  eyebrow?: ReactNode;
  /** Títulos alternativos logo abaixo do título. */
  subtitle?: ReactNode;
  /** Chips de metadados (ano, status, áudio…). */
  meta?: ReactNode;
  genres?: readonly string[];
  description?: string | null;
  /** Corta a sinopse neste tamanho (com reticências). Sem valor = completa. */
  descriptionLimit?: number;
  /** Ações e extras (trailer, retomar, atalhos de versão…). */
  children?: ReactNode;
}

export function MediaDetailHero({
  title,
  posterUrl,
  bannerUrl,
  eyebrow,
  subtitle,
  meta,
  genres,
  description,
  descriptionLimit,
  children,
}: MediaDetailHeroProps) {
  const text =
    description && descriptionLimit && description.length > descriptionLimit
      ? `${description.slice(0, descriptionLimit)}…`
      : description;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/60">
      <div className="absolute inset-0">
        {bannerUrl ? (
          <img src={bannerUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <Poster
            src={posterUrl}
            alt=""
            icon="anime"
            className="h-full w-full scale-110 opacity-25 blur-lg"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/30" />
        {bannerUrl ? (
          <div className="absolute inset-0 bg-gradient-to-r from-background/70 to-transparent" />
        ) : null}
      </div>

      <div className="relative flex flex-col gap-5 p-5 sm:flex-row md:p-8">
        <div className="w-32 shrink-0 self-start overflow-hidden rounded-xl shadow-2xl sm:w-40 md:w-48">
          <Poster
            src={posterUrl}
            alt={title}
            icon="anime"
            className="aspect-[2/3] h-auto w-full"
          />
        </div>

        <div className="min-w-0 flex-1">
          {eyebrow ? (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {eyebrow}
            </div>
          ) : null}
          <h1 className="text-2xl font-extrabold leading-tight md:text-4xl">
            {title}
          </h1>
          {subtitle}

          {meta ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {meta}
            </div>
          ) : null}

          {genres && genres.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {genres.slice(0, 6).map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-0.5 text-xs font-medium text-brand-ink"
                >
                  {GENRE_PT[g] ?? g}
                </span>
              ))}
            </div>
          ) : null}

          {children}

          {text ? (
            <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {text}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

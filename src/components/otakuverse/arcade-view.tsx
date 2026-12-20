"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Gamepad2,
  ExternalLink,
  Layers,
  MonitorPlay,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GameItem {
  id: string;
  title: string;
  category: "Jogo" | "RPG" | "Utilitário" | "Laboratório";
  badgeColor: string;
  icon: string;
  description: string;
  url: string;
}

const ARCADE_ITEMS: GameItem[] = [
  {
    id: "rogue-v2",
    title: "Roguelike RPG V2",
    category: "RPG",
    badgeColor: "bg-success-500/10 text-success-ink border-success-500/25",
    icon: "🏥",
    description: "Terror psicológico e sobrevivência no asilo em pixel art. Cuidado com as sombras.",
    url: "/arcade/GAMES/ROGUELIKERPG/asylum_horror_enhanced/asylum_horror_enhanced.html",
  },
  {
    id: "rogue-ascii",
    title: "Roguelike RPG Clássico",
    category: "RPG",
    badgeColor: "bg-success-500/10 text-success-ink border-success-500/25",
    icon: "🕯️",
    description: "Experiência imersiva de sobrevivência e terror em arte ASCII pura.",
    url: "/arcade/GAMES/ROGUELIKERPG/RPGROGUELIKE%201/RPGROGUELIKE.html",
  },
  {
    id: "spyfall",
    title: "Spyfall",
    category: "Jogo",
    badgeColor: "bg-info-500/10 text-info-ink border-info-500/25",
    icon: "🕵️‍♂️",
    description: "O espião está entre nós! Faça perguntas, blefe e descubra-o antes que o tempo acabe.",
    url: "/arcade/GAMES/SPYFALLS/SPYFALLS1+1.html",
  },
  {
    id: "sueca",
    title: "Sueca",
    category: "Jogo",
    badgeColor: "bg-info-500/10 text-info-ink border-info-500/25",
    icon: "🃏",
    description: "Estratégia, blefe e parceria no tradicional jogo de cartas em duplas.",
    url: "/arcade/GAMES/SUECATXT/PRJB20.html",
  },
  {
    id: "ghostchat",
    title: "GhostChat",
    category: "Utilitário",
    badgeColor: "bg-warning-500/10 text-warning-ink border-warning-500/25",
    icon: "👻",
    description: "Chat P2P anônimo direto entre navegadores com criptografia de ponta a ponta, áudio e arquivos.",
    url: "/arcade/GHOSTCHAT/GOHO1.html",
  },
  {
    id: "p2p",
    title: "Pure P2P Share",
    category: "Utilitário",
    badgeColor: "bg-info-500/10 text-info-ink border-info-500/25",
    icon: "⚡",
    description: "Transferência direta multi-arquivo entre dispositivos via QR Code ou código curto.",
    url: "/arcade/P2P/index.html",
  },
  {
    id: "nexus",
    title: "NEXUS",
    category: "Laboratório",
    badgeColor: "bg-brand-500/10 text-brand-ink border-brand-500/25",
    icon: "🧠",
    description: "Retrato psico-artístico interativo que mapeia seu olhar criativo e gera prompts de imagem.",
    url: "/arcade/TESTEIMAGEM/NEXUS.html",
  },
  {
    id: "acervo-pnp",
    title: "Acervo Print & Play",
    category: "Utilitário",
    badgeColor: "bg-grape-500/10 text-grape-ink border-grape-500/25",
    icon: "🎲",
    description: "Biblioteca de jogos de cartas e tabuleiro prontos para imprimir e jogar.",
    url: "/arcade/ACERVOGAMES/Acervogames.html",
  },
];

export function ArcadeView() {
  const [theaterItem, setTheaterItem] = useState<GameItem | null>(null);

  useEffect(() => {
    if (!theaterItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTheaterItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theaterItem]);

  if (theaterItem) {
    return (
      <div className="flex w-full flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/90 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setTheaterItem(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-secondary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao Arcade
          </button>
          <p className="flex items-center gap-2 text-sm font-bold">
            <span>{theaterItem.icon}</span>
            <span>{theaterItem.title}</span>
          </p>
          <div className="flex items-center gap-2">
            <a
              href={theaterItem.url}
              className="rounded-lg border border-border/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              Tela cheia
            </a>
            <a
              href={theaterItem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-500"
            >
              Nova aba <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-black shadow-2xl">
          <iframe
            key={theaterItem.id}
            src={theaterItem.url}
            title={theaterItem.title}
            allow="camera; microphone; fullscreen; clipboard-read; clipboard-write"
            className="h-[78vh] w-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Header da Seção */}
      <div className="mb-8 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-700 shadow-md shadow-brand-950/40">
            <Gamepad2 className="h-5 w-5 text-white" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-ink">
            Acervo Integrado
          </span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Arcade & Laboratório
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Mini-games, jogos de cartas, RPGs de terror e experimentos P2P
          integrados com Modo Teatro instantâneo, retorno direto ao Arcade e
          suporte offline após o primeiro acesso.
        </p>
      </div>

      {/* Grid de Cards dos Jogos */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ARCADE_ITEMS.map((item) => (
          <div
            key={item.id}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 to-card/50 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-500/50 hover:shadow-lg hover:shadow-brand-950/25"
          >
            {/* Área clicável do card: o link acessível/teclado é o botão "Jogar / Abrir" abaixo. */}
            <a
              href={item.url}
              tabIndex={-1}
              aria-hidden="true"
              className="flex flex-1 flex-col gap-3 rounded-xl focus-visible:outline-none"
            >
              <div className="flex items-center justify-between">
                <span className="text-4xl transition-transform duration-300 group-hover:scale-110">
                  {item.icon}
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider",
                    item.badgeColor,
                  )}
                >
                  {item.category}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-foreground transition-colors group-hover:text-brand-ink">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </a>

            {/* Ações: Mesma Aba · Modo Teatro · Nova Aba */}
            <div className="mt-6 flex items-center gap-1.5 border-t border-border/40 pt-3">
              <a
                href={item.url}
                aria-label={`Jogar ${item.title} (${item.category})`}
                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-grape-600 py-2.5 text-center text-xs font-semibold text-white shadow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/70 group-hover:shadow-brand-950/40 sm:min-h-10"
              >
                <span>Jogar / Abrir</span>
              </a>
              <button
                type="button"
                onClick={() => setTheaterItem(item)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/70 bg-secondary/70 text-muted-foreground transition-colors hover:border-brand-500/50 hover:bg-secondary hover:text-brand-ink sm:h-10 sm:w-10"
                aria-label={`Abrir ${item.title} em modo teatro integrado`}
                title="Abrir em Modo Teatro (sem sair do app)"
              >
                <MonitorPlay className="h-4 w-4" />
              </button>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/70 bg-secondary/70 text-muted-foreground transition-colors hover:border-brand-500/50 hover:bg-secondary hover:text-foreground sm:h-10 sm:w-10"
                aria-label={`Abrir ${item.title} em nova aba`}
                title="Abrir em nova aba"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Card Informativo do Acervo */}
      <div className="mt-10 rounded-2xl border border-border/60 bg-card/40 p-5 sm:flex sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-grape-500/30 bg-grape-500/15 text-grape-ink">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              Acesso Direto ao Acervo Clássico
            </h4>
            <p className="text-xs text-muted-foreground">
              Você também pode acessar a interface original estática do Acervo Digital.
            </p>
          </div>
        </div>
        <a
          href="/arcade/index.html"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-secondary px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary/80 sm:mt-0"
        >
          <span>Abrir Hub Clássico</span>
        </a>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clapperboard,
  Clock,
  Download as DownloadIcon,
  Gamepad2,
  Heart,
  Loader2,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addRecentSearch,
  clearRecentSearches,
  type ThemePref,
  useFavorites,
  useRecentSearches,
  useThemePref,
} from "@/lib/local-store";
import { useDownloads } from "@/lib/downloads";
import { Poster, type AnimeItemUI, type MangaItemUI } from "./cards";
import { fetchJson } from "./use-async";
import type { StackItem } from "./types";

const THEME_OPTIONS: readonly {
  id: ThemePref;
  label: string;
  hint: string;
}[] = [
  { id: "dark", label: "Escuro padrão", hint: "Cinza profundo" },
  { id: "amoled", label: "Preto AMOLED", hint: "Preto puro (#000)" },
  { id: "light", label: "Claro", hint: "Alto contraste diurno" },
];

const THEME_LABELS: Record<ThemePref, string> = {
  dark: "Aparência: Escuro padrão",
  amoled: "Aparência: Preto AMOLED",
  light: "Aparência: Claro",
};

export function Header({
  current,
  canBack,
  onBack,
  onNavigate,
  onOpenItem,
  onSearch,
}: {
  current: StackItem;
  canBack: boolean;
  onBack: () => void;
  onNavigate: (item: StackItem) => void;
  onOpenItem?: (item: StackItem) => void;
  onSearch: (q: string) => void;
}) {
  const openTarget = onOpenItem ?? onNavigate;
  const searchQuery = current.t === "search" ? current.q : null;
  const [termState, setTermState] = useState<{
    queryKey: string | null;
    value: string;
  }>({ queryKey: searchQuery, value: searchQuery ?? "" });
  const term =
    searchQuery != null && termState.queryKey !== searchQuery
      ? searchQuery
      : termState.value;

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [debouncedTerm, setDebouncedTerm] = useState("");
  const [liveState, setLiveState] = useState<{
    q: string;
    animes: AnimeItemUI[];
    mangas: MangaItemUI[];
  } | null>(null);

  const formBoxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  const { entries: favs } = useFavorites();
  const { entries: dls } = useDownloads();
  const recentSearches = useRecentSearches();
  const [theme, setTheme] = useThemePref();

  // Atalho global Ctrl+K / Cmd+K ou "/" para focar a busca instantânea
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "k") {
        e.preventDefault();
        setThemeMenuOpen(false);
        inputRef.current?.focus();
        inputRef.current?.select();
        setDropdownOpen(true);
        return;
      }
      if (e.key === "Escape") {
        if (themeMenuOpen) {
          setThemeMenuOpen(false);
          return;
        }
        if (dropdownOpen) {
          setDropdownOpen(false);
          inputRef.current?.blur();
          return;
        }
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const t = e.target as HTMLElement | null;
        if (
          t &&
          (t.tagName === "INPUT" ||
            t.tagName === "TEXTAREA" ||
            t.tagName === "SELECT" ||
            t.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        setThemeMenuOpen(false);
        inputRef.current?.focus();
        setDropdownOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dropdownOpen, themeMenuOpen]);

  // Fecha dropdown de busca e popover de tema ao clicar fora
  useEffect(() => {
    if (!dropdownOpen && !themeMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (dropdownOpen && formBoxRef.current && !formBoxRef.current.contains(target)) {
        setDropdownOpen(false);
      }
      if (themeMenuOpen && themeMenuRef.current && !themeMenuRef.current.contains(target)) {
        setThemeMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [dropdownOpen, themeMenuOpen]);

  // Debounce da busca instantânea (280ms)
  useEffect(() => {
    const trimmed = term.trim();
    const id = setTimeout(
      () => setDebouncedTerm(trimmed.length >= 2 ? trimmed : ""),
      280,
    );
    return () => clearTimeout(id);
  }, [term]);

  // Busca paralela de sugestões Anime + Mangá no dropdown
  useEffect(() => {
    if (!dropdownOpen || debouncedTerm.length < 2) return;
    const controller = new AbortController();
    let alive = true;
    const q = debouncedTerm;

    Promise.allSettled([
      fetchJson<{ items: AnimeItemUI[] }>(
        `/api/anime/search?q=${encodeURIComponent(q)}&limit=4`,
        { signal: controller.signal },
      ),
      fetchJson<{ items: MangaItemUI[] }>(
        `/api/manga/search?q=${encodeURIComponent(q)}&limit=4`,
        { signal: controller.signal },
      ),
    ]).then(([anRes, mgRes]) => {
      if (!alive || controller.signal.aborted) return;
      setLiveState({
        q,
        animes: anRes.status === "fulfilled" ? (anRes.value.items ?? []).slice(0, 4) : [],
        mangas: mgRes.status === "fulfilled" ? (mgRes.value.items ?? []).slice(0, 4) : [],
      });
    });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [dropdownOpen, debouncedTerm]);

  const submitSearch = (query: string) => {
    const clean = query.trim();
    if (!clean) return;
    addRecentSearch(clean);
    setDropdownOpen(false);
    inputRef.current?.blur();
    onSearch(clean);
  };

  const liveLoading =
    dropdownOpen && debouncedTerm.length >= 2 && liveState?.q !== debouncedTerm;
  const liveAnimes = liveState?.q === debouncedTerm ? liveState.animes : [];
  const liveMangas = liveState?.q === debouncedTerm ? liveState.mangas : [];

  /* ----- Combobox ARIA: navegação por teclado nas sugestões (↑↓/Enter) -----
     O input é um `combobox` cujo popup é um `listbox` (#ov-instant-results).
     Cada sugestão é uma `option` (#ov-opt-N); Enter abre a opção ativa e
     só cai para a busca completa quando nenhuma está selecionada.       */
  const activeKey = `${debouncedTerm}:${dropdownOpen ? 1 : 0}`;
  const [activeState, setActiveState] = useState<{ key: string; idx: number }>({
    key: "",
    idx: -1,
  });
  const activeIdx = activeState.key === activeKey ? activeState.idx : -1;

  // Popup listbox visível = dropdown aberto, termo válido e sugestões prontas
  const listboxVisible =
    dropdownOpen &&
    term.trim().length >= 2 &&
    !liveLoading &&
    (liveAnimes.length > 0 || liveMangas.length > 0);

  // Opções na ordem plana renderizada (animes primeiro, depois mangás)
  const flatOptions = listboxVisible
    ? [
        ...liveAnimes.map((a) => ({ kind: "a" as const, a })),
        ...liveMangas.map((m) => ({ kind: "m" as const, m })),
      ]
    : [];

  // Mantém a opção ativa visível na lista
  useEffect(() => {
    if (activeIdx < 0) return;
    document
      .getElementById(`ov-opt-${activeIdx}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  const openSuggestion = (opt: (typeof flatOptions)[number] | undefined) => {
    if (!opt) return;
    addRecentSearch(term.trim());
    setActiveState({ key: activeKey, idx: -1 });
    setDropdownOpen(false);
    inputRef.current?.blur();
    if (opt.kind === "a") {
      openTarget({ t: "anime-detail", cid: opt.a.upstreamCid });
    } else {
      openTarget({ t: "manga-detail", id: opt.m.id });
    }
  };

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!listboxVisible || flatOptions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveState((prev) => {
        const cur = prev.key === activeKey ? prev.idx : -1;
        return { key: activeKey, idx: Math.min(cur + 1, flatOptions.length - 1) };
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveState((prev) => {
        const cur = prev.key === activeKey ? prev.idx : -1;
        return { key: activeKey, idx: Math.max(cur - 1, -1) };
      });
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      openSuggestion(flatOptions[activeIdx]);
    }
  };

  const active =
    current.t === "home"
      ? "home"
      : current.t === "animes" ||
          current.t === "anime-detail" ||
          current.t === "sfhd-detail" ||
          current.t === "fallback-detail"
        ? "animes"
        : current.t === "mangas" ||
            current.t === "manga-detail" ||
            current.t === "reader"
          ? "mangas"
          : current.t === "arcade"
            ? "arcade"
            : current.t === "favorites"
              ? "favorites"
              : current.t === "downloads"
                ? "downloads"
                : null;

  const tabs: {
    key: "home" | "animes" | "mangas" | "arcade" | "downloads";
    label: string;
    item: StackItem;
  }[] = [
    { key: "home", label: "Início", item: { t: "home" } },
    { key: "animes", label: "Animes", item: { t: "animes" } },
    { key: "mangas", label: "Mangás", item: { t: "mangas" } },
    { key: "arcade", label: "Arcade", item: { t: "arcade" } },
    { key: "downloads", label: "Downloads", item: { t: "downloads" } },
  ];

  const showMobileBottomNav = current.t !== "reader";

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
          {canBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:min-h-10 sm:min-w-10"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onNavigate({ t: "home" })}
            className={cn(
              "min-h-10 shrink-0 items-center gap-2 rounded-lg px-1",
              canBack ? "hidden sm:inline-flex" : "inline-flex",
            )}
            aria-label="OtakuVerse — Início"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-grape-700 shadow-md shadow-brand-950/50">
              <Sparkles className="h-4 w-4 text-white" />
            </span>
            <span className="hidden text-lg font-extrabold tracking-tight sm:block">
              <span className="bg-gradient-to-r from-brand-ink to-grape-ink bg-clip-text text-transparent">
                OtakuVerse
              </span>
            </span>
          </button>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => onNavigate(tab.item)}
                aria-current={active === tab.key ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  active === tab.key
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div
            ref={formBoxRef}
            className="relative ml-auto flex w-full max-w-md items-center gap-1.5 sm:gap-2"
          >
            <form
              className="relative w-full"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                submitSearch(term);
              }}
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={inputRef}
                value={term}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setTermState({ queryKey: searchQuery, value: e.target.value });
                  setDropdownOpen(true);
                }}
                onKeyDown={onSearchKeyDown}
                placeholder="Buscar..."
                className="h-11 w-full rounded-lg border border-input bg-card/70 pl-9 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500/70 focus:outline-none focus:ring-1 focus:ring-brand-500/70 sm:h-10 lg:pr-14"
                aria-label="Buscar animes e mangás"
                role="combobox"
                aria-expanded={listboxVisible}
                aria-controls="ov-instant-results"
                aria-autocomplete="list"
                aria-activedescendant={
                  listboxVisible && activeIdx >= 0
                    ? `ov-opt-${activeIdx}`
                    : undefined
                }
              />
              {term ? (
                <button
                  type="button"
                  onClick={() => {
                    setTermState({ queryKey: searchQuery, value: "" });
                    inputRef.current?.focus();
                  }}
                  className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground before:absolute before:-inset-1.5 hover:text-foreground"
                  aria-label="Limpar busca"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border/80 bg-secondary/70 px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground lg:inline">
                  Ctrl K
                </kbd>
              )}

              {/* Dropdown de busca instantânea */}
              {dropdownOpen &&
              (term.trim().length >= 2 || recentSearches.length > 0) ? (
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[75vh] overflow-y-auto rounded-xl border border-border/80 bg-popover p-2.5 text-popover-foreground shadow-2xl">
                  {term.trim().length < 2 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Buscas recentes
                        </span>
                        <button
                          type="button"
                          onClick={clearRecentSearches}
                          className="min-h-8 rounded px-2 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                        >
                          Limpar
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 px-1 pt-0.5">
                        {recentSearches.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => submitSearch(r)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border/70 bg-secondary/60 px-3 py-1 text-xs font-medium hover:border-brand-500/50 hover:text-foreground"
                          >
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : liveLoading ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-brand-ink" />
                      Buscando sugestões...
                    </div>
                  ) : liveAnimes.length === 0 && liveMangas.length === 0 ? (
                    <div className="space-y-2 py-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Nenhuma sugestão rápida para “{debouncedTerm}”.
                      </p>
                      <button
                        type="button"
                        onClick={() => submitSearch(term)}
                        className="min-h-10 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-500"
                      >
                        Pesquisar em todas as fontes (Enter)
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div
                        role="listbox"
                        id="ov-instant-results"
                        aria-label="Sugestões de busca"
                      >
                      {liveAnimes.length > 0 ? (
                        <div>
                          <p className="mb-1 px-1.5 text-xs font-bold uppercase tracking-wider text-brand-ink">
                            Animes
                          </p>
                          <div className="space-y-1">
                            {liveAnimes.map((a, i) => (
                              <button
                                key={a.id}
                                type="button"
                                role="option"
                                id={`ov-opt-${i}`}
                                aria-selected={i === activeIdx}
                                onClick={() => openSuggestion(flatOptions[i])}
                                className={cn(
                                  "flex min-h-11 w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-secondary/80",
                                  i === activeIdx && "bg-secondary/80",
                                )}
                              >
                                <div className="h-11 w-8 shrink-0 overflow-hidden rounded border border-border/60">
                                  <Poster
                                    src={a.posterUrl ?? null}
                                    alt=""
                                    icon="anime"
                                    className="h-full w-full"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold">
                                    {a.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Anime{a.year ? ` · ${a.year}` : ""}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {liveMangas.length > 0 ? (
                        <div>
                          <p className="mb-1 px-1.5 text-xs font-bold uppercase tracking-wider text-success-ink">
                            Mangás
                          </p>
                          <div className="space-y-1">
                            {liveMangas.map((m, i) => (
                              <button
                                key={m.id}
                                type="button"
                                role="option"
                                id={`ov-opt-${liveAnimes.length + i}`}
                                aria-selected={
                                  liveAnimes.length + i === activeIdx
                                }
                                onClick={() =>
                                  openSuggestion(flatOptions[liveAnimes.length + i])
                                }
                                className={cn(
                                  "flex min-h-11 w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-secondary/80",
                                  liveAnimes.length + i === activeIdx &&
                                    "bg-secondary/80",
                                )}
                              >
                                <div className="h-11 w-8 shrink-0 overflow-hidden rounded border border-border/60">
                                  <Poster
                                    src={m.coverUrl ?? null}
                                    alt=""
                                    icon="manga"
                                    className="h-full w-full"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold">
                                    {m.title}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Mangá{m.year ? ` · ${m.year}` : ""}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => submitSearch(term)}
                        className="min-h-10 w-full rounded-lg border border-border/70 bg-secondary/60 py-2 text-center text-xs font-semibold hover:bg-secondary"
                      >
                        Ver todos os resultados para “{term.trim()}” (Enter)
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </form>

            {/* Seletor de Aparência (Escuro / Preto AMOLED / Claro) */}
            <div ref={themeMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  setThemeMenuOpen((o) => !o);
                }}
                aria-expanded={themeMenuOpen}
                aria-haspopup="menu"
                className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:min-h-10 sm:min-w-10"
                aria-label={THEME_LABELS[theme]}
                title={THEME_LABELS[theme]}
              >
                {theme === "light" ? (
                  <Sun className="h-5 w-5 text-warning-ink" />
                ) : (
                  <Moon
                    className={cn(
                      "h-5 w-5",
                      theme === "amoled" && "text-brand-ink",
                    )}
                  />
                )}
              </button>

              {themeMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Selecionar aparência"
                  className="absolute right-0 top-[calc(100%+6px)] z-50 w-56 rounded-xl border border-border/80 bg-popover p-1.5 text-popover-foreground shadow-2xl"
                >
                  <p className="px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                    Aparência
                  </p>
                  {THEME_OPTIONS.map((opt) => {
                    const selected = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          setTheme(opt.id);
                          setThemeMenuOpen(false);
                        }}
                        className={cn(
                          "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors sm:min-h-10",
                          selected
                            ? "bg-secondary text-foreground"
                            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                        )}
                      >
                        <span>
                          <span className="block text-sm font-medium leading-tight">
                            {opt.label}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {opt.hint}
                          </span>
                        </span>
                        {selected ? (
                          <Check className="h-4 w-4 shrink-0 text-brand-ink" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Downloads offline (desktop) */}
            <button
              type="button"
              onClick={() => onNavigate({ t: "downloads" })}
              aria-current={active === "downloads" ? "page" : undefined}
              className={cn(
                "relative hidden min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg transition-colors sm:inline-flex",
                active === "downloads"
                  ? "bg-secondary text-success-ink"
                  : "text-muted-foreground hover:bg-secondary hover:text-success-ink",
              )}
              aria-label={`Downloads offline (${dls.length})`}
              title="Downloads offline"
            >
              <DownloadIcon className="h-5 w-5" />
              {dls.length > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-success-700 px-1 text-[10px] font-bold text-white shadow">
                  {dls.length > 99 ? "99+" : dls.length}
                </span>
              ) : null}
            </button>

            {/* Favoritos (biblioteca local do navegador) */}
            <button
              type="button"
              onClick={() => onNavigate({ t: "favorites" })}
              aria-current={active === "favorites" ? "page" : undefined}
              className={cn(
                "relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg transition-colors sm:min-h-10 sm:min-w-10",
                active === "favorites"
                  ? "bg-secondary text-love-ink"
                  : "text-muted-foreground hover:bg-secondary hover:text-love-ink",
              )}
              aria-label={`Meus favoritos (${favs.length})`}
              title="Meus favoritos"
            >
              <Heart
                className={cn(
                  "h-5 w-5 transition-transform active:scale-90",
                  favs.length > 0 && "heart-pop",
                )}
                fill={favs.length > 0 ? "currentColor" : "none"}
              />
              {favs.length > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-love-600 px-1 text-[10px] font-bold text-white shadow">
                  {favs.length > 99 ? "99+" : favs.length}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {/* Bottom Tab Bar nativa no Mobile (oculta dentro do leitor imersivo) */}
      {showMobileBottomNav ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-50 flex border-t border-border/60 bg-background/95 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
          aria-label="Navegação mobile"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onNavigate(tab.item)}
              aria-current={active === tab.key ? "page" : undefined}
              className={cn(
                "relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors",
                active === tab.key
                  ? "text-brand-ink"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.key === "home" ? (
                <Sparkles className="h-5 w-5" />
              ) : tab.key === "animes" ? (
                <Clapperboard className="h-5 w-5" />
              ) : tab.key === "mangas" ? (
                <BookOpen className="h-5 w-5" />
              ) : tab.key === "arcade" ? (
                <Gamepad2 className="h-5 w-5" />
              ) : (
                <DownloadIcon className="h-5 w-5" />
              )}
              <span>{tab.label}</span>
              {tab.key === "downloads" && dls.length > 0 ? (
                <span className="absolute right-[22%] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-success-700 px-1 text-[10px] font-bold text-white">
                  {dls.length > 9 ? "9+" : dls.length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      ) : null}
    </>
  );
}

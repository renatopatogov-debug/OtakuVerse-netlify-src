"use client";

// Botão de download/remoção de capítulo com 3 estados:
//   idle      → ícone Download
//   rodando   → Loader girando + %
//   baixado   → Check (toque abre confirmação estilizada para remover)
//   falhou    → TriangleAlert + retry no toque

import { useState } from "react";
import { CheckCircle2, Download, Loader2, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  downloadChapter,
  removeChapter,
  useDownloads,
  type DownloadInput,
} from "@/lib/downloads";
import { ConfirmDialog } from "./confirm-dialog";

export function ChapterDlButton({
  input,
  className,
}: {
  input: DownloadInput;
  className?: string;
}) {
  const { entries, progress } = useDownloads();
  const [failed, setFailed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const running = progress[input.chapterId];
  const downloaded = entries.some((e) => e.chapterId === input.chapterId);

  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (running) return;
    try {
      if (downloaded) {
        setConfirmOpen(true);
      } else {
        setFailed(false);
        await downloadChapter(input);
      }
    } catch {
      setFailed(true);
    }
  };

  const pct =
    running && running.total > 0
      ? Math.round((running.done / running.total) * 100)
      : null;

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={!!running}
        className={cn(
          "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors sm:h-9 sm:w-9",
          downloaded
            ? "border-success-500/60 text-success-ink hover:bg-success-500/10"
            : failed
              ? "border-warning-500/60 text-warning-ink hover:bg-warning-500/10"
              : "border-border text-muted-foreground hover:border-success-500/60 hover:text-success-ink",
          running && "cursor-wait opacity-80",
          className,
        )}
        aria-label={
          downloaded
            ? "Remover download"
            : running
              ? "Baixando capítulo"
              : "Baixar capítulo para leitura offline"
        }
        title={
          downloaded ? "Baixado — toque para remover" : "Baixar para ler offline"
        }
      >
        {running ? (
          pct !== null ? (
            <span className="text-[11px] font-bold tabular-nums">{pct}%</span>
          ) : (
            <Loader2 className="h-4 w-4 animate-spin" />
          )
        ) : downloaded ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : failed ? (
          <TriangleAlert className="h-4 w-4" />
        ) : (
          <Download className="h-4 w-4" />
        )}
      </button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Remover ${input.label}?`}
        description="As páginas salvas deste capítulo serão apagadas do cache offline do dispositivo."
        confirmLabel="Remover"
        onConfirm={() => removeChapter(input.chapterId)}
      />
    </>
  );
}

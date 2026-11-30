"use client";

import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { useRequireAuth } from "@/components/auth/use-auth-redirect";
import { TONES } from "@/components/contests/contest-card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { StageTone } from "@/lib/format";

/** Доступ только жюри (и админу). Гостя отправляет на вход. */
export function useJuryAccess() {
  useRequireAuth();
  const { user, status } = useAuth();
  const ready = status === "authenticated";
  const allowed = ready && (user?.role === "jury" || user?.role === "admin");
  return { ready, allowed };
}

export function JuryOnlyNotice() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">Раздел для жюри</h1>
      <p className="mt-2 text-muted">Роль жюри выдаёт администратор. Организатор назначает судей на конкурс.</p>
      <Link href="/" className={buttonStyles({ className: "mt-6" })}>
        На главную
      </Link>
    </main>
  );
}

const LABELS: Record<string, { label: string; tone: StageTone }> = {
  none: { label: "Не оценена", tone: "closed" },
  draft: { label: "Черновик оценки", tone: "info" },
  final: { label: "Оценена", tone: "open" },
};

export function JuryBadge({ status }: { status: string }) {
  const item = LABELS[status] ?? LABELS.none;
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[item.tone])}>{item.label}</span>
  );
}
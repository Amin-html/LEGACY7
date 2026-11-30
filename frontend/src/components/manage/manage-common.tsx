"use client";

import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { useRequireAuth } from "@/components/auth/use-auth-redirect";
import { TONES } from "@/components/contests/contest-card";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { manageStatus } from "@/lib/format";

/** Доступ только организатору (и админу). Гостя отправляет на вход. */
export function useOrganizerAccess() {
  useRequireAuth();
  const { user, status } = useAuth();
  const ready = status === "authenticated";
  const allowed = ready && (user?.role === "organizer" || user?.role === "admin");
  return { ready, allowed };
}

export function OrganizerOnlyNotice() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">Раздел для организаторов</h1>
      <p className="mt-2 text-muted">Роль организатора выбирается при регистрации.</p>
      <Link href="/" className={buttonStyles({ className: "mt-6" })}>
        На главную
      </Link>
    </main>
  );
}

export function ManageBadge({ status }: { status: string }) {
  const stage = manageStatus(status);
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[stage.tone])}>{stage.label}</span>
  );
}
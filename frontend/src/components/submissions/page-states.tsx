import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

export function PageSkeleton() {
  return (
    <main className="mx-auto max-w-4xl animate-pulse px-4 py-10" aria-busy="true">
      <div className="h-8 w-64 rounded bg-white/10" />
      <div className="mt-6 h-64 rounded-2xl bg-white/5" />
    </main>
  );
}

export function RoleNotice() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">Эта страница для участников</h1>
      <p className="mt-2 text-muted">Подавать работы могут участники. Твоя роль здесь недоступна.</p>
      <Link href="/" className={buttonStyles({ className: "mt-6" })}>
        На главную
      </Link>
    </main>
  );
}

export function NotFoundNotice({ title, backHref, backLabel }: { title: string; backHref: string; backLabel: string }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      <Link href={backHref} className={buttonStyles({ className: "mt-6" })}>
        {backLabel}
      </Link>
    </main>
  );
}
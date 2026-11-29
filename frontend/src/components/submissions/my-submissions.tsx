"use client";

import Link from "next/link";
import { useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { useRequireAuth } from "@/components/auth/use-auth-redirect";
import { PageSkeleton, RoleNotice } from "@/components/submissions/page-states";
import { StatusBadge } from "@/components/submissions/status-badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import type { Page, Submission } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

const PAGE_SIZE = 12;

export function MySubmissions() {
  useRequireAuth();
  const { user, status } = useAuth();
  const [page, setPage] = useState(1);

  const allowed = status === "authenticated" && (user?.role === "participant" || user?.role === "admin");
  const list = useApiData<Page<Submission>>(allowed ? `/me/submissions/${page > 1 ? `?page=${page}` : ""}` : null);

  if (status !== "authenticated" || !user) return <PageSkeleton />;
  if (!allowed) return <RoleNotice />;

  const items = list.data?.results ?? [];
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.count / PAGE_SIZE)) : 1;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold md:text-4xl">Мои работы</h1>
      <p className="mt-2 text-muted">Черновики, работы на проверке и результаты.</p>

      <div className="mt-8">
        {list.loading ? (
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : list.error ? (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-6 text-center">
            <p className="text-danger">Не удалось загрузить работы.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={list.reload}>
              Попробовать снова
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 p-10 text-center">
            <p className="font-display text-lg font-bold">Пока нет работ</p>
            <p className="mt-1 text-muted">Выбери конкурс и подай свою первую работу.</p>
            <Link href="/contests" className={buttonStyles({ className: "mt-5" })}>
              К конкурсам
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={`/me/submissions/${item.id}`} className="group block rounded-2xl">
                  <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 transition group-hover:border-gold/50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-bold">{item.title}</p>
                      <p className="truncate text-sm text-muted">{item.contest_title}</p>
                    </div>
                    <div className="text-right text-sm text-muted">
                      <StatusBadge status={item.status} />
                      <p className="mt-1">Дедлайн: {formatDateTime(item.contest_deadline)}</p>
                    </div>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Страницы" className="mt-8 flex items-center justify-center gap-4">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Назад
          </Button>
          <span className="text-sm text-muted">
            Страница {page} из {totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            Далее
          </Button>
        </nav>
      )}
    </main>
  );
}
"use client";

import Link from "next/link";
import { useState } from "react";

import { ManageBadge, OrganizerOnlyNotice, useOrganizerAccess } from "@/components/manage/manage-common";
import { PageSkeleton } from "@/components/submissions/page-states";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { ManageContest, Page } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

const PAGE_SIZE = 12;
const FILTERS = [
  { value: "", label: "Все" },
  { value: "draft", label: "Черновики" },
  { value: "published", label: "Опубликованы" },
  { value: "judging", label: "Оценивание" },
  { value: "finished", label: "Завершены" },
  { value: "archived", label: "Архив" },
];

export function ManageList() {
  const { ready, allowed } = useOrganizerAccess();
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);

  let url: string | null = null;
  if (allowed) {
    const params = new URLSearchParams();
    if (filter) params.set("status", filter);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    url = `/manage/contests/${query ? `?${query}` : ""}`;
  }
  const list = useApiData<Page<ManageContest>>(url);

  if (!ready) return <PageSkeleton />;
  if (!allowed) return <OrganizerOnlyNotice />;

  const items = list.data?.results ?? [];
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.count / PAGE_SIZE)) : 1;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold md:text-4xl">Мои конкурсы</h1>
          <p className="mt-2 text-muted">Создавай конкурсы, веди приём работ и подводи итоги.</p>
        </div>
        <Link href="/manage/new" className={buttonStyles()}>
          Создать конкурс
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Фильтр по статусу">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => {
              setFilter(item.value);
              setPage(1);
            }}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition",
              filter === item.value
                ? "border-gold bg-gold/15 text-gold"
                : "border-white/15 text-snow/80 hover:border-white/40",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {list.loading ? (
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : list.error ? (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-6 text-center">
            <p className="text-danger">Не удалось загрузить конкурсы.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={list.reload}>
              Попробовать снова
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 p-10 text-center">
            <p className="font-display text-lg font-bold">Здесь пока пусто</p>
            <p className="mt-1 text-muted">Создай первый конкурс: на это уйдёт пара минут.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={`/manage/${item.id}`} className="group block rounded-2xl">
                  <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 transition group-hover:border-gold/50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-bold">{item.title}</p>
                      <p className="text-sm text-muted">{item.category_name}</p>
                    </div>
                    <div className="text-right text-sm text-muted">
                      <ManageBadge status={item.status} />
                      <p className="mt-1">Дедлайн: {formatDateTime(item.deadline)}</p>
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
"use client";

import Link from "next/link";
import { useState } from "react";

import { JuryBadge, JuryOnlyNotice, useJuryAccess } from "@/components/jury/jury-common";
import { PageSkeleton } from "@/components/submissions/page-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { JuryItem, Page } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

const PAGE_SIZE = 12;
const FILTERS = [
  { value: "", label: "Все" },
  { value: "none", label: "Не оценены" },
  { value: "draft", label: "Черновики" },
  { value: "final", label: "Оценены" },
];

export function JuryContest({ id }: { id: number }) {
  const { ready, allowed } = useJuryAccess();
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);

  let url: string | null = null;
  if (allowed) {
    const params = new URLSearchParams({ contest: String(id) });
    if (filter) params.set("my_status", filter);
    if (page > 1) params.set("page", String(page));
    url = `/jury/submissions/?${params.toString()}`;
  }
  const list = useApiData<Page<JuryItem>>(url);

  if (!ready) return <PageSkeleton />;
  if (!allowed) return <JuryOnlyNotice />;

  const items = list.data?.results ?? [];
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.count / PAGE_SIZE)) : 1;
  const contestTitle = items[0]?.contest_title;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/jury" className="text-sm text-muted hover:text-gold">
        ← Конкурсы на оценке
      </Link>
      <h1 className="mt-3 font-display text-3xl font-extrabold">{contestTitle ?? "Работы конкурса"}</h1>
      <p className="mt-1 text-sm text-muted">Авторы скрыты: оценивай работу, а не человека.</p>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Фильтр">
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
              <div key={index} className="h-20 animate-pulse rounded-2xl bg-white/5" />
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
          <p className="rounded-2xl border border-white/10 p-8 text-center text-muted">
            Здесь нет работ. Конкурс мог завершиться, или фильтр слишком строгий.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={`/jury/submissions/${item.id}`} className="group block rounded-2xl">
                  <Card className="flex flex-wrap items-center justify-between gap-3 p-4 transition group-hover:border-gold/50">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-widest text-muted">Работа №{item.id}</p>
                      <p className="truncate font-display text-lg font-bold">{item.title}</p>
                    </div>
                    <JuryBadge status={item.my_status} />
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
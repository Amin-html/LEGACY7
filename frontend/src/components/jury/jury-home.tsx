"use client";

import Link from "next/link";

import { JuryOnlyNotice, useJuryAccess } from "@/components/jury/jury-common";
import { PageSkeleton } from "@/components/submissions/page-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import type { JuryContest } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

export function JuryHome() {
  const { ready, allowed } = useJuryAccess();
  const list = useApiData<JuryContest[]>(allowed ? "/jury/contests/" : null);

  if (!ready) return <PageSkeleton />;
  if (!allowed) return <JuryOnlyNotice />;
  const items = list.data ?? [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold md:text-4xl">Кабинет жюри</h1>
      <p className="mt-2 text-muted">Конкурсы, в которых ты назначен судьёй и идёт оценивание.</p>

      <div className="mt-8">
        {list.loading ? (
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl bg-white/5" />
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
            <p className="font-display text-lg font-bold">Пока нечего оценивать</p>
            <p className="mt-1 text-muted">
              Конкурс появится здесь, когда организатор назначит тебя судьёй и начнёт оценивание.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const percent = item.total > 0 ? Math.round((item.evaluated / item.total) * 100) : 0;
              return (
                <li key={item.id}>
                  <Link href={`/jury/contests/${item.id}`} className="group block rounded-2xl">
                    <Card className="p-5 transition group-hover:border-gold/50">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-display text-xl font-bold">{item.title}</h2>
                        <span className="text-sm text-muted">Приём закрыт: {formatDateTime(item.deadline)}</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label="Прогресс оценивания"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                        className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
                      >
                        <div className="h-full bg-gold" style={{ width: `${percent}%` }} />
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        Оценено {item.evaluated} из {item.total}
                        {item.drafts > 0 && `, черновиков: ${item.drafts}`}
                      </p>
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
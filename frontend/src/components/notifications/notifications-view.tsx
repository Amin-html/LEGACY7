"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { useRequireAuth } from "@/components/auth/use-auth-redirect";
import { NotificationItem } from "@/components/notifications/notification-item";
import { PageSkeleton } from "@/components/submissions/page-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { markAllRead, markRead, notificationHref } from "@/lib/notifications";
import type { AppNotification, Page } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

const PAGE_SIZE = 12;

export function NotificationsView() {
  useRequireAuth();
  const { status } = useAuth();
  const router = useRouter();
  const ready = status === "authenticated";
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);

  let url: string | null = null;
  if (ready) {
    const params = new URLSearchParams();
    if (unreadOnly) params.set("unread", "true");
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    url = `/notifications/${query ? `?${query}` : ""}`;
  }
  const list = useApiData<Page<AppNotification>>(url);

  if (!ready) return <PageSkeleton />;

  const items = list.data?.results ?? [];
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.count / PAGE_SIZE)) : 1;

  function onOpen(item: AppNotification) {
    if (!item.is_read) void markRead(item.id).catch(() => undefined);
    const href = notificationHref(item);
    if (href) router.push(href);
    else list.reload();
  }

  async function onReadAll() {
    if (busy) return;
    setBusy(true);
    try {
      await markAllRead();
      list.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">Уведомления</h1>
        <Button variant="secondary" size="sm" onClick={onReadAll} loading={busy}>
          Отметить все прочитанными
        </Button>
      </div>

      <div className="mt-6 flex gap-2" role="group" aria-label="Фильтр">
        {[
          { value: false, label: "Все" },
          { value: true, label: "Непрочитанные" },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={unreadOnly === item.value}
            onClick={() => {
              setUnreadOnly(item.value);
              setPage(1);
            }}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition",
              unreadOnly === item.value
                ? "border-gold bg-gold/15 text-gold"
                : "border-white/15 text-snow/80 hover:border-white/40",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Card className="mt-6 p-2">
        {list.loading ? (
          <div aria-hidden="true" className="space-y-2 p-3">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-14 animate-pulse rounded bg-white/5" />
            ))}
          </div>
        ) : list.error ? (
          <div role="alert" className="p-6 text-center">
            <p className="text-danger">Не удалось загрузить уведомления.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={list.reload}>
              Попробовать снова
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-muted">
            {unreadOnly ? "Непрочитанных нет." : "Пока нет уведомлений."}
          </p>
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <NotificationItem item={item} read={item.is_read} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        )}
      </Card>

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
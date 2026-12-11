"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { NotificationItem } from "@/components/notifications/notification-item";
import { markAllRead, markRead, notificationHref } from "@/lib/notifications";
import type { AppNotification, Page } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";
import { useUnreadCount } from "@/lib/use-unread";

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-ink"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

type BellProps = { layout: "desktop" | "mobile"; onNavigate?: () => void };

export function NotificationBell({ layout, onNavigate }: BellProps) {
  const count = useUnreadCount();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (layout === "mobile") {
    return (
      <Link
        href="/notifications"
        onClick={onNavigate}
        className="flex items-center gap-2 text-sm font-medium text-snow/80 hover:text-gold"
      >
        Уведомления
        {count > 0 && <span className="rounded-full bg-gold px-2 text-xs font-bold text-ink">{count}</span>}
      </Link>
    );
  }

  const label = count > 0 ? `Уведомления, непрочитанных: ${count}` : "Уведомления";

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className="relative grid size-9 place-items-center rounded-full border border-white/15 text-snow/80 transition hover:border-gold hover:text-gold"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        <Badge count={count} />
      </button>
      {open && <BellPanel onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Монтируется при открытии, поэтому список каждый раз свежий. */
function BellPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const list = useApiData<Page<AppNotification>>("/notifications/");
  const [allRead, setAllRead] = useState(false);
  const items = list.data?.results.slice(0, 8) ?? [];
  const hasUnread = !allRead && items.some((item) => !item.is_read);

  function onOpen(item: AppNotification) {
    onClose();
    if (!item.is_read && !allRead) void markRead(item.id).catch(() => undefined);
    const href = notificationHref(item);
    if (href) router.push(href);
  }

  async function onReadAll() {
    try {
      await markAllRead();
      setAllRead(true);
    } catch {
      // Не страшно: счётчик обновится при следующем опросе
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Уведомления"
      className="absolute right-0 top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-graphite p-2 shadow-card"
    >
      <div className="flex items-center justify-between px-3 py-2">
        <h2 className="font-display font-bold">Уведомления</h2>
        {hasUnread && (
          <button type="button" onClick={onReadAll} className="text-xs text-gold hover:underline">
            Прочитать все
          </button>
        )}
      </div>

      {list.loading ? (
        <div aria-hidden="true" className="space-y-2 p-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-12 animate-pulse rounded bg-white/5" />
          ))}
        </div>
      ) : list.error ? (
        <p role="alert" className="px-3 py-4 text-sm text-danger">
          Не удалось загрузить.{" "}
          <button type="button" onClick={list.reload} className="underline">
            Повторить
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-muted">Пока нет уведомлений.</p>
      ) : (
        <ul className="max-h-96 overflow-y-auto">
          {items.map((item) => (
            <li key={item.id}>
              <NotificationItem item={item} read={allRead || item.is_read} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/notifications"
        onClick={onClose}
        className="mt-1 block rounded-xl px-3 py-2 text-center text-sm text-gold hover:bg-white/5"
      >
        Все уведомления
      </Link>
    </div>
  );
}
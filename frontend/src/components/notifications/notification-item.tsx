"use client";

import { cn } from "@/lib/cn";
import { formatRelative } from "@/lib/format";
import type { AppNotification } from "@/lib/types";

type NotificationItemProps = {
  item: AppNotification;
  read: boolean;
  onOpen: (item: AppNotification) => void;
};

export function NotificationItem({ item, read, onOpen }: NotificationItemProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={cn(
        "flex w-full gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-white/5",
        !read && "bg-gold/5",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("mt-1.5 size-2 shrink-0 rounded-full", read ? "bg-transparent" : "bg-gold")}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className={cn("truncate text-sm", read ? "font-medium" : "font-semibold")}>{item.title}</span>
          <span className="shrink-0 text-xs text-muted">{formatRelative(item.created_at)}</span>
        </span>
        {item.text && <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{item.text}</span>}
        {!read && <span className="sr-only">Непрочитано</span>}
      </span>
    </button>
  );
}
"use client";

import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api";
import { NOTIFICATIONS_CHANGED } from "@/lib/notifications";

const POLL_MS = 60_000;

/** Число непрочитанных уведомлений. Обновляется раз в минуту, при возврате на вкладку и после действий. */
export function useUnreadCount(): number {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    api
      .get<{ unread: number }>("/notifications/unread-count/")
      .then((response) => setCount(response.data.unread))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
    };
  }, [refresh]);

  return count;
}
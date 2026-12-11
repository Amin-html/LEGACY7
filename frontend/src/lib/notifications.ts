import { api } from "@/lib/api";
import type { AppNotification } from "@/lib/types";

export const NOTIFICATIONS_CHANGED = "legacy7:notifications-changed";

function announce(): void {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
}

export async function markRead(id: number): Promise<void> {
  await api.post(`/notifications/${id}/read/`);
  announce();
}

export async function markAllRead(): Promise<void> {
  await api.post("/notifications/read-all/");
  announce();
}

/** Куда ведёт уведомление. null: просто отметить прочитанным. */
export function notificationHref(item: AppNotification): string | null {
  const submissionId = item.data.submission_id;
  switch (item.kind) {
    case "submission_accepted":
    case "submission_rejected":
    case "results_published":
      return typeof submissionId === "number" ? `/me/submissions/${submissionId}` : "/me/submissions";
    case "jury_assigned":
    case "judging_started":
      return "/jury";
    default:
      return null;
  }
}
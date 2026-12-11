const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric" });
const numberFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

const dateTimeFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

export function formatMoney(amount: string, currency: string): string {
  const unit = currency === "KGS" ? "сом" : currency;
  return `${numberFormat.format(Number(amount))} ${unit}`;
}

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export type StageTone = "open" | "soon" | "closed" | "info" | "done" | "danger";

export function submissionStatus(status: string): Stage {
  switch (status) {
    case "draft":
      return { label: "Черновик", tone: "closed" };
    case "submitted":
      return { label: "На проверке", tone: "info" };
    case "accepted":
      return { label: "Принята", tone: "open" };
    case "rejected":
      return { label: "Отклонена", tone: "danger" };
    default:
      return { label: status, tone: "closed" };
  }
}

export function manageStatus(status: string): Stage {
  switch (status) {
    case "draft":
      return { label: "Черновик", tone: "closed" };
    case "published":
      return { label: "Опубликован", tone: "open" };
    case "judging":
      return { label: "Идёт оценивание", tone: "info" };
    case "finished":
      return { label: "Завершён", tone: "done" };
    case "archived":
      return { label: "В архиве", tone: "closed" };
    default:
      return { label: status, tone: "closed" };
  }
}

/** ISO-время в значение для <input type="datetime-local"> (в часовом поясе пользователя). */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isValidLocalInput(value: string): boolean {
  return value !== "" && !Number.isNaN(new Date(value).getTime());
}

export function fromLocalInput(value: string): string {
  return new Date(value).toISOString();
}

export function formatRelative(iso: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "только что";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} дн назад`;
  return formatDate(iso);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
export type Stage = { label: string; tone: StageTone };

/** Человеческий статус конкурса. Date.now() держим здесь, а не в компонентах. */
export function contestStage(contest: { status: string; is_open: boolean; starts_at: string }): Stage {
  if (contest.status === "finished") return { label: "Завершён", tone: "done" };
  if (contest.status === "judging") return { label: "Идёт оценивание", tone: "info" };
  if (contest.is_open) return { label: "Идёт приём работ", tone: "open" };
  if (new Date(contest.starts_at).getTime() > Date.now()) return { label: "Скоро старт", tone: "soon" };
  return { label: "Приём закрыт", tone: "closed" };
}
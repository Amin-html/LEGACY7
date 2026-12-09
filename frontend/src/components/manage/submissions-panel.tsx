"use client";

import { useState } from "react";

import { StatusBadge } from "@/components/submissions/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { downloadSubmissionFile } from "@/lib/download";
import { parseApiError } from "@/lib/errors";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { ManageSubmission, Page } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

const PAGE_SIZE = 12;
const FILTERS = [
  { value: "", label: "Все" },
  { value: "submitted", label: "На проверке" },
  { value: "accepted", label: "Приняты" },
  { value: "rejected", label: "Отклонены" },
];

export function SubmissionsPanel({ contestId, locked }: { contestId: number; locked: boolean }) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [updated, setUpdated] = useState<Record<number, ManageSubmission>>({});

  const params = new URLSearchParams();
  if (filter) params.set("status", filter);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  const list = useApiData<Page<ManageSubmission>>(
    `/manage/contests/${contestId}/submissions/${query ? `?${query}` : ""}`,
  );

  const items = (list.data?.results ?? []).map((item) => updated[item.id] ?? item);
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.count / PAGE_SIZE)) : 1;

  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-bold">Работы участников</h2>
      <p className="mt-1 text-xs text-muted">
        Черновики участников не показываются. Решение окончательное: принятую или отклонённую работу вернуть на проверку
        нельзя.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Фильтр работ">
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

      <div className="mt-4">
        {list.loading ? (
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        ) : list.error ? (
          <p role="alert" className="text-sm text-danger">
            Не удалось загрузить работы.{" "}
            <button type="button" onClick={list.reload} className="underline">
              Повторить
            </button>
          </p>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-white/10 p-6 text-center text-sm text-muted">
            Подходящих работ нет.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id}>
                <SubmissionRow
                  item={item}
                  locked={locked}
                  onUpdated={(next) => setUpdated((current) => ({ ...current, [next.id]: next }))}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Страницы" className="mt-6 flex items-center justify-center gap-4">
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
    </Card>
  );
}

function SubmissionRow({
  item,
  locked,
  onUpdated,
}: {
  item: ManageSubmission;
  locked: boolean;
  onUpdated: (item: ManageSubmission) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function moderate(action: "accept" | "reject") {
    if (busy) return;
    if (action === "reject" && !comment.trim()) {
      setError("Укажи причину отклонения.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await api.post<ManageSubmission>(`/manage/submissions/${item.id}/moderate/`, {
        action,
        comment: action === "reject" ? comment.trim() : "",
      });
      onUpdated(response.data);
      setRejecting(false);
    } catch (failure) {
      const parsed = parseApiError(failure);
      setError(parsed.fields.comment ?? parsed.message ?? "Не удалось сохранить решение.");
    } finally {
      setBusy(false);
    }
  }

  async function onDownload() {
    setError(null);
    try {
      await downloadSubmissionFile(item.id, item.file_name);
    } catch {
      setError("Не удалось скачать файл.");
    }
  }

  const canDecide = item.status === "submitted" && !locked;

  return (
    <div className="rounded-xl border border-white/10 bg-ink/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">{item.title}</p>
          <p className="text-sm text-muted">
            Автор: {item.author.username}
            {item.submitted_at && ` · подана ${formatDateTime(item.submitted_at)}`}
          </p>
        </div>
        <StatusBadge status={item.status} />
      </div>

      {item.description && (
        <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm text-snow/85">{item.description}</p>
      )}
      {item.link && /^https?:\/\//i.test(item.link) && (
        <p className="mt-2 text-sm">
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="break-all text-gold hover:underline"
          >
            {item.link}
          </a>
        </p>
      )}
      {item.has_file && (
        <p className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted">
            {item.file_name} ({formatBytes(item.file_size)})
          </span>
          <Button variant="secondary" size="sm" onClick={onDownload}>
            Скачать
          </Button>
        </p>
      )}
      {item.moderation_comment && (
        <p className="mt-3 text-sm text-muted">Комментарий модератора: {item.moderation_comment}</p>
      )}

      {canDecide && !rejecting && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button size="sm" onClick={() => moderate("accept")} loading={busy}>
            Принять
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setRejecting(true)} disabled={busy}>
            Отклонить
          </Button>
        </div>
      )}
      {canDecide && rejecting && (
        <div className="mt-4 space-y-3">
          <Textarea
            label="Причина отклонения (увидит автор)"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={1000}
            className="min-h-20"
          />
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" size="sm" onClick={() => moderate("reject")} loading={busy}>
              Отклонить работу
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setRejecting(false);
                setError(null);
              }}
            >
              Отмена
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
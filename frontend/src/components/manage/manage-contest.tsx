"use client";

import { isAxiosError } from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";

import { ContestForm } from "@/components/manage/contest-form";
import { JuryPanel } from "@/components/manage/jury-panel";
import { SubmissionsPanel } from "@/components/manage/submissions-panel";
import { ManageBadge, OrganizerOnlyNotice, useOrganizerAccess } from "@/components/manage/manage-common";
import { NotFoundNotice, PageSkeleton } from "@/components/submissions/page-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { parseApiError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { Category, ManageContest } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

export function ManageContestLoader({ id }: { id: number }) {
  const { ready, allowed } = useOrganizerAccess();
  const detail = useApiData<ManageContest>(allowed ? `/manage/contests/${id}/` : null);
  const categories = useApiData<Category[]>(allowed ? "/categories/" : null);

  if (!ready) return <PageSkeleton />;
  if (!allowed) return <OrganizerOnlyNotice />;
  if (detail.loading || categories.loading) return <PageSkeleton />;
  if (detail.status === 404) {
    return <NotFoundNotice title="Конкурс не найден" backHref="/manage" backLabel="Мои конкурсы" />;
  }
  if (detail.error || !detail.data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <p role="alert" className="text-danger">
          Не удалось загрузить конкурс.
        </p>
        <Button variant="secondary" className="mt-4" onClick={detail.reload}>
          Попробовать снова
        </Button>
      </main>
    );
  }
  return <ManageContestView key={detail.data.id} initial={detail.data} categories={categories.data ?? []} />;
}

function ManageContestView({ initial, categories }: { initial: ManageContest; categories: Category[] }) {
  const [contest, setContest] = useState(initial);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/manage" className="text-sm text-muted hover:text-gold">
        ← Мои конкурсы
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold">{contest.title}</h1>
        <ManageBadge status={contest.status} />
      </div>
      <p className="mt-1 text-sm text-muted">
        {contest.category_name} · дедлайн {formatDateTime(contest.deadline)}
        {contest.status !== "draft" && (
          <>
            {" · "}
            <Link href={`/contests/${encodeURIComponent(contest.slug)}`} className="text-gold hover:underline">
              Открыть публичную страницу
            </Link>
          </>
        )}
      </p>

      <div className="mt-8 space-y-6">
        <StagePanel contest={contest} onChange={setContest} />
        <JuryPanel contestId={contest.id} locked={contest.status === "finished" || contest.status === "archived"} />
        {contest.status !== "draft" && (
          <SubmissionsPanel
            contestId={contest.id}
            locked={contest.status === "finished" || contest.status === "archived"}
          />
        )}
        {(contest.status === "draft" || contest.status === "published" || contest.status === "judging") && (
          <CoverCard contest={contest} onChange={setContest} />
        )}
        <ContestForm key={contest.status} contest={contest} categories={categories} onSaved={setContest} />
      </div>
    </main>
  );
}

const HINTS: Record<string, string> = {
  draft: "Конкурс виден только тебе. Чтобы опубликовать, нужны хотя бы один критерий, будущий дедлайн и подтверждённый email.",
  published: "Идёт приём работ. Начать оценивание можно после дедлайна: все работы должны быть проверены, нужен хотя бы один судья и одна принятая работа.",
  judging: "Судьи оценивают принятые работы. Когда все подтвердят оценки, заверши конкурс: участники получат итоги.",
  finished: "Конкурс завершён, итоги опубликованы и учтены в рейтинге.",
  archived: "Конкурс в архиве.",
};

function StagePanel({ contest, onChange }: { contest: ManageContest; onChange: (contest: ManageContest) => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(path: string, body?: Record<string, unknown>): Promise<boolean> {
    setBusy(path);
    setError(null);
    try {
      const response = await api.post<ManageContest>(`/manage/contests/${contest.id}/${path}/`, body);
      onChange(response.data);
      return true;
    } catch (failure) {
      if (path === "finish" && !body && isAxiosError(failure)) {
        const data: unknown = failure.response?.data;
        const missing = data && typeof data === "object" ? (data as { missing?: unknown }).missing : undefined;
        if (typeof missing === "number" && missing > 0) {
          setBusy(null);
          if (window.confirm(`Не хватает подтверждённых оценок: ${missing}. Завершить всё равно?`)) {
            return run(path, { force: true });
          }
          return false;
        }
      }
      const parsed = parseApiError(failure);
      setError(parsed.message ?? Object.values(parsed.fields).join(" ") ?? "Не удалось выполнить действие.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function onDelete() {
    if (busy || !window.confirm("Удалить черновик? Это нельзя отменить.")) return;
    setBusy("delete");
    setError(null);
    try {
      await api.delete(`/manage/contests/${contest.id}/`);
      router.push("/manage");
    } catch (failure) {
      setError(parseApiError(failure).message ?? "Не удалось удалить.");
      setBusy(null);
    }
  }

  async function onArchive() {
    if (busy || !window.confirm("Отправить конкурс в архив? Он исчезнет из публичного каталога.")) return;
    await run("archive");
  }

  const status = contest.status;
  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-bold">Этап конкурса</h2>
      <p className="mt-1 text-sm text-muted">{HINTS[status]}</p>
      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {status === "draft" && (
          <>
            <Button onClick={() => run("publish")} loading={busy === "publish"} disabled={busy !== null}>
              Опубликовать
            </Button>
            <Button variant="ghost" onClick={onDelete} loading={busy === "delete"} disabled={busy !== null} className="text-danger">
              Удалить черновик
            </Button>
          </>
        )}
        {status === "published" && (
          <Button onClick={() => run("start-judging")} loading={busy === "start-judging"} disabled={busy !== null}>
            Начать оценивание
          </Button>
        )}
        {status === "judging" && (
          <Button onClick={() => run("finish")} loading={busy === "finish"} disabled={busy !== null}>
            Завершить конкурс
          </Button>
        )}
        {(status === "draft" || status === "published" || status === "judging") && (
          <Button variant="secondary" onClick={onArchive} disabled={busy !== null}>
            В архив
          </Button>
        )}
      </div>
    </Card>
  );
}

function CoverCard({ contest, onChange }: { contest: ManageContest; onChange: (contest: ManageContest) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const response = await api.get<ManageContest>(`/manage/contests/${contest.id}/`);
    onChange(response.data);
  }

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["png", "jpg", "jpeg", "webp"].includes(ext)) {
      setError("Разрешены PNG, JPEG и WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Файл больше 5 МБ.");
      return;
    }
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.append("file", file);
    try {
      await api.post(`/manage/contests/${contest.id}/cover/`, body);
      await reload();
    } catch (failure) {
      const parsed = parseApiError(failure);
      setError(parsed.fields.file ?? parsed.message ?? "Не удалось загрузить обложку.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/manage/contests/${contest.id}/cover/`);
      await reload();
    } catch (failure) {
      setError(parseApiError(failure).message ?? "Не удалось удалить обложку.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-bold">Обложка</h2>
      <p className="mt-1 text-xs text-muted">PNG, JPEG или WebP до 5 МБ. Сервер сожмёт картинку и уберёт метаданные.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-[16rem_1fr] sm:items-center">
        <div className="h-36 overflow-hidden rounded-xl bg-linear-to-br from-navy to-graphite">
          {contest.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contest.cover} alt="Обложка конкурса" className="size-full object-cover" />
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            ref={input}
            type="file"
            accept=".png,.jpg,.jpeg,.webp"
            onChange={onPick}
            className="sr-only"
            aria-label="Выбрать обложку"
            tabIndex={-1}
          />
          <Button variant="secondary" size="sm" loading={busy} onClick={() => input.current?.click()}>
            {contest.cover ? "Заменить" : "Загрузить"}
          </Button>
          {contest.cover && (
            <Button variant="ghost" size="sm" onClick={onRemove} disabled={busy}>
              Убрать
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </Card>
  );
}
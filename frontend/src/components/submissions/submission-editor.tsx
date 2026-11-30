"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { FormAlert } from "@/components/auth/auth-shell";
import { useRequireAuth } from "@/components/auth/use-auth-redirect";
import { NotFoundNotice, PageSkeleton, RoleNotice } from "@/components/submissions/page-states";
import { ResultSection } from "@/components/submissions/result-card";
import { StatusBadge } from "@/components/submissions/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { NO_ERRORS, parseApiError, type FormErrors } from "@/lib/errors";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { Submission } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

const MAX_MB = 25;
const ALLOWED = ["png", "jpg", "jpeg", "webp", "pdf", "mp4"];

/** Быстрая проверка до отправки. Настоящую проверку по содержимому делает сервер. */
function checkFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED.includes(ext)) return "Разрешены PNG, JPEG, WebP, PDF и MP4.";
  if (file.size === 0) return "Файл пустой.";
  if (file.size > MAX_MB * 1024 * 1024) return `Файл больше ${MAX_MB} МБ.`;
  return null;
}

export function SubmissionEditorLoader({ id }: { id: number }) {
  useRequireAuth();
  const { user, status } = useAuth();
  const allowed = status === "authenticated" && (user?.role === "participant" || user?.role === "admin");
  const submission = useApiData<Submission>(allowed ? `/me/submissions/${id}/` : null);

  if (status !== "authenticated" || !user) return <PageSkeleton />;
  if (!allowed) return <RoleNotice />;
  if (submission.loading) return <PageSkeleton />;
  if (submission.status === 404) {
    return <NotFoundNotice title="Работа не найдена" backHref="/me/submissions" backLabel="Мои работы" />;
  }
  if (submission.error || !submission.data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <p role="alert" className="text-danger">
          Не удалось загрузить работу.
        </p>
        <Button variant="secondary" className="mt-4" onClick={submission.reload}>
          Попробовать снова
        </Button>
      </main>
    );
  }
  return <SubmissionEditor initial={submission.data} />;
}

function SubmissionEditor({ initial }: { initial: Submission }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [sub, setSub] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [link, setLink] = useState(initial.link);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const editable = sub.can_edit;
  const contestHref = `/contests/${encodeURIComponent(sub.contest)}`;

  function validate(): Record<string, string> {
    const fields: Record<string, string> = {};
    if (!title.trim()) fields.title = "Назови свою работу.";
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) fields.link = "Ссылка должна начинаться с http:// или https://";
    return fields;
  }

  async function saveFields(): Promise<Submission> {
    const response = await api.patch<Submission>(`/me/submissions/${sub.id}/`, {
      title: title.trim(),
      description: description.trim(),
      link: link.trim(),
    });
    setSub(response.data);
    return response.data;
  }

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !editable) return;
    const fields = validate();
    if (Object.keys(fields).length > 0) {
      setErrors({ fields, message: null });
      return;
    }
    setBusy(true);
    setErrors(NO_ERRORS);
    setNotice(null);
    try {
      await saveFields();
      setNotice("Сохранено.");
    } catch (error) {
      setErrors(parseApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function onSend() {
    if (busy) return;
    const fields = validate();
    if (!description.trim()) fields.description = "Добавь описание, иначе работу нельзя отправить.";
    if (Object.keys(fields).length > 0) {
      setErrors({ fields, message: null });
      return;
    }
    setBusy(true);
    setErrors(NO_ERRORS);
    setNotice(null);
    try {
      await saveFields(); // сначала сохраняем правки, чтобы ничего не потерять
      const response = await api.post<Submission>(`/me/submissions/${sub.id}/submit/`);
      setSub(response.data);
      setNotice("Работа отправлена на проверку.");
    } catch (error) {
      setErrors(parseApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function onWithdraw() {
    if (busy || !window.confirm("Отозвать работу? Её нельзя будет восстановить.")) return;
    setBusy(true);
    try {
      await api.delete(`/me/submissions/${sub.id}/`);
      router.push("/me/submissions");
    } catch (error) {
      setErrors(parseApiError(error));
      setBusy(false);
    }
  }

  async function onPickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || progress !== null) return;

    const problem = checkFile(file);
    if (problem) {
      setFileError(problem);
      return;
    }
    setFileError(null);
    setProgress(0);
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await api.post<Submission>(`/me/submissions/${sub.id}/file/`, body, {
        timeout: 0,
        onUploadProgress: (progressEvent) => setProgress(Math.round((progressEvent.progress ?? 0) * 100)),
      });
      setSub(response.data);
    } catch (error) {
      const parsed = parseApiError(error);
      setFileError(parsed.fields.file ?? parsed.message ?? "Не удалось загрузить файл.");
    } finally {
      setProgress(null);
    }
  }

  async function onRemoveFile() {
    setFileError(null);
    try {
      await api.delete(`/me/submissions/${sub.id}/file/`);
      const response = await api.get<Submission>(`/me/submissions/${sub.id}/`);
      setSub(response.data);
    } catch (error) {
      setFileError(parseApiError(error).message ?? "Не удалось удалить файл.");
    }
  }

  async function onDownload() {
    setFileError(null);
    try {
      const response = await api.get<Blob>(`/submissions/${sub.id}/file/`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = sub.file_name || "work";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFileError("Не удалось скачать файл.");
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/me/submissions" className="text-sm text-muted hover:text-gold">
        ← Мои работы
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold">{sub.title}</h1>
        <StatusBadge status={sub.status} />
      </div>
      <p className="mt-1 text-sm text-muted">
        <Link href={contestHref} className="hover:text-gold">
          {sub.contest_title}
        </Link>
        {" · "}дедлайн {formatDateTime(sub.contest_deadline)}
      </p>

      {sub.moderation_comment && (
        <p
          role="status"
          className={
            sub.status === "rejected"
              ? "mt-6 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
              : "mt-6 rounded-xl border border-white/15 bg-graphite px-4 py-3 text-sm"
          }
        >
          Комментарий модератора: {sub.moderation_comment}
        </p>
      )}
      {!editable && sub.status !== "accepted" && (
        <p className="mt-6 rounded-xl border border-white/15 bg-graphite px-4 py-3 text-sm text-muted">
          Эту работу уже нельзя редактировать: приём закончился или решение принято.
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-6">
          <form onSubmit={onSave} noValidate className="space-y-4">
            <FormAlert message={errors.message} />
            {notice && (
              <p role="status" className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold">
                {notice}
              </p>
            )}
            <Input
              label="Название работы"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={errors.fields.title}
              disabled={!editable}
              maxLength={200}
            />
            <Textarea
              label="Описание"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              error={errors.fields.description}
              disabled={!editable}
            />
            <Input
              label="Ссылка"
              type="url"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              error={errors.fields.link}
              disabled={!editable}
              placeholder="https://"
            />
            {editable && (
              <div className="flex flex-wrap gap-3 pt-2">
                <Button type="submit" variant="secondary" loading={busy}>
                  Сохранить
                </Button>
                {sub.status === "draft" && (
                  <Button onClick={onSend} loading={busy}>
                    Отправить на проверку
                  </Button>
                )}
                <Button variant="ghost" onClick={onWithdraw} disabled={busy} className="ml-auto text-danger">
                  Отозвать работу
                </Button>
              </div>
            )}
          </form>
        </Card>

        <Card className="h-fit p-6">
          <h2 className="font-display text-lg font-bold">Файл</h2>
          <p className="mt-1 text-xs text-muted">PNG, JPEG, WebP, PDF или MP4, до {MAX_MB} МБ.</p>

          {sub.has_file ? (
            <div className="mt-4 rounded-xl border border-white/10 bg-ink/50 p-3">
              <p className="truncate text-sm font-medium">{sub.file_name}</p>
              <p className="text-xs text-muted">{formatBytes(sub.file_size)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={onDownload}>
                  Скачать
                </Button>
                {editable && (
                  <Button variant="ghost" size="sm" onClick={onRemoveFile}>
                    Удалить
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">Файл не прикреплён.</p>
          )}

          {editable && (
            <div className="mt-4">
              <input
                ref={fileInput}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.mp4"
                onChange={onPickFile}
                className="sr-only"
                aria-label="Выбрать файл"
                tabIndex={-1}
              />
              <Button
                variant="secondary"
                className="w-full"
                loading={progress !== null}
                onClick={() => fileInput.current?.click()}
              >
                {progress !== null ? `Загрузка ${progress}%` : sub.has_file ? "Заменить файл" : "Выбрать файл"}
              </Button>
              {progress !== null && (
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
                >
                  <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          )}
          {fileError && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {fileError}
            </p>
          )}
        </Card>
      </div>

      {sub.status === "accepted" && (
        <div className="mt-6">
          <ResultSection submissionId={sub.id} />
        </div>
      )}
    </main>
  );
}
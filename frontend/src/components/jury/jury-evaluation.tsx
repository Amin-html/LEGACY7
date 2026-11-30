"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { FormAlert } from "@/components/auth/auth-shell";
import { JuryBadge, JuryOnlyNotice, useJuryAccess } from "@/components/jury/jury-common";
import { NotFoundNotice, PageSkeleton } from "@/components/submissions/page-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { NO_ERRORS, parseApiError, type FormErrors } from "@/lib/errors";
import { formatBytes } from "@/lib/format";
import type { Criterion, JuryDetail, JuryEvaluation, JuryStatus } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

type Scores = Record<number, string>;

export function JuryEvaluationLoader({ id }: { id: number }) {
  const { ready, allowed } = useJuryAccess();
  const detail = useApiData<JuryDetail>(allowed ? `/jury/submissions/${id}/` : null);

  if (!ready) return <PageSkeleton />;
  if (!allowed) return <JuryOnlyNotice />;
  if (detail.loading) return <PageSkeleton />;
  if (detail.status === 404) {
    return (
      <NotFoundNotice
        title="Работа недоступна: не назначен, конкурс завершён или работа не принята"
        backHref="/jury"
        backLabel="К конкурсам на оценке"
      />
    );
  }
  if (detail.error || !detail.data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <p role="alert" className="text-danger">
          Не удалось загрузить работу.
        </p>
        <Button variant="secondary" className="mt-4" onClick={detail.reload}>
          Попробовать снова
        </Button>
      </main>
    );
  }
  return <Evaluator key={detail.data.id} initial={detail.data} />;
}

/** Тот же расчёт, что на сервере: сумма (балл / максимум * вес) / сумма весов * 10. */
function previewTotal(criteria: Criterion[], scores: Scores): number | null {
  let weighted = 0;
  let weights = 0;
  for (const item of criteria) {
    const raw = scores[item.id];
    if (raw === undefined || raw === "") return null;
    weighted += (Number(raw) / item.max_score) * Number(item.weight);
    weights += Number(item.weight);
  }
  return weights > 0 ? (weighted / weights) * 10 : null;
}

function Evaluator({ initial }: { initial: JuryDetail }) {
  const [status, setStatus] = useState<JuryStatus>(initial.my_status);
  const [scores, setScores] = useState<Scores>(() =>
    Object.fromEntries((initial.my_evaluation?.scores ?? []).map((s) => [s.criterion, String(s.score)])),
  );
  const [comment, setComment] = useState(initial.my_evaluation?.comment ?? "");
  const [serverTotal, setServerTotal] = useState<string | null>(initial.my_evaluation?.total ?? null);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const locked = status === "final";
  const preview = previewTotal(initial.criteria, scores);

  function validate(requireAll: boolean): Record<string, string> {
    const fields: Record<string, string> = {};
    for (const item of initial.criteria) {
      const raw = scores[item.id] ?? "";
      if (raw === "") {
        if (requireAll) fields[`c${item.id}`] = "Поставь балл.";
        continue;
      }
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0 || value > item.max_score) {
        fields[`c${item.id}`] = `Целое число от 0 до ${item.max_score}.`;
      }
    }
    return fields;
  }

  async function save(): Promise<JuryEvaluation> {
    const filled = initial.criteria
      .filter((item) => (scores[item.id] ?? "") !== "")
      .map((item) => ({ criterion: item.id, score: Number(scores[item.id]) }));
    const response = await api.put<JuryEvaluation>(`/jury/submissions/${initial.id}/evaluation/`, {
      comment: comment.trim(),
      scores: filled,
    });
    setStatus(response.data.status);
    return response.data;
  }

  async function onSaveDraft() {
    if (busy || locked) return;
    const fields = validate(false);
    if (Object.keys(fields).length > 0) {
      setErrors({ fields, message: null });
      return;
    }
    setBusy(true);
    setErrors(NO_ERRORS);
    setNotice(null);
    try {
      await save();
      setNotice("Черновик сохранён.");
    } catch (error) {
      setErrors(parseApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function onFinalize() {
    if (busy || locked) return;
    const fields = validate(true);
    if (Object.keys(fields).length > 0) {
      setErrors({ fields, message: null });
      return;
    }
    if (!window.confirm("Подтвердить оценку? После этого её нельзя изменить.")) return;
    setBusy(true);
    setErrors(NO_ERRORS);
    setNotice(null);
    try {
      await save();
      const response = await api.post<JuryEvaluation>(`/jury/submissions/${initial.id}/evaluation/finalize/`);
      setStatus("final");
      setServerTotal(response.data.total);
      setNotice("Оценка подтверждена.");
    } catch (error) {
      setErrors(parseApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const shownTotal = serverTotal ?? (preview !== null ? preview.toFixed(2) : null);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link href={`/jury/contests/${initial.contest}`} className="text-sm text-muted hover:text-gold">
        ← {initial.contest_title}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold">{initial.title}</h1>
        <JuryBadge status={status} />
      </div>
      <p className="mt-1 text-sm text-muted">Работа №{initial.id}. Автор скрыт.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold">Описание</h2>
            <p className="mt-2 whitespace-pre-line text-snow/85">
              {initial.description || "Описание не заполнено."}
            </p>
            {initial.link && /^https?:\/\//i.test(initial.link) && (
              <p className="mt-4 text-sm">
                Ссылка:{" "}
                <a
                  href={initial.link}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="break-all text-gold hover:underline"
                >
                  {initial.link}
                </a>
              </p>
            )}
          </Card>
          {initial.has_file && (
            <FileBlock
              id={initial.id}
              name={initial.file_name}
              type={initial.file_type}
              size={initial.file_size}
            />
          )}
        </div>

        <Card className="h-fit p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold">Твоя оценка</h2>
          <div className="mt-4 space-y-4">
            <FormAlert message={errors.message} />
            {notice && (
              <p role="status" className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold">
                {notice}
              </p>
            )}
            {initial.criteria.map((item) => {
              const error = errors.fields[`c${item.id}`];
              const inputId = `criterion-${item.id}`;
              return (
                <div key={item.id} className="space-y-1.5">
                  <label htmlFor={inputId} className="flex justify-between gap-3 text-sm font-medium">
                    <span>{item.title}</span>
                    <span className="text-xs font-normal text-muted">
                      до {item.max_score}, вес ×{Number(item.weight)}
                    </span>
                  </label>
                  <input
                    id={inputId}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={item.max_score}
                    step={1}
                    value={scores[item.id] ?? ""}
                    disabled={locked}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    onChange={(event) => setScores((current) => ({ ...current, [item.id]: event.target.value }))}
                    className={
                      "h-11 w-full rounded-xl border bg-ink/60 px-4 text-snow transition focus:border-gold disabled:opacity-60 " +
                      (error ? "border-danger" : "border-white/15")
                    }
                  />
                  {error && (
                    <p id={`${inputId}-error`} role="alert" className="text-sm text-danger">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}

            <Textarea
              label="Комментарий для автора (без твоего имени)"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              disabled={locked}
              maxLength={2000}
              className="min-h-24"
            />

            <div className="rounded-xl border border-white/10 bg-ink/50 p-4 text-center">
              <p className="text-xs uppercase tracking-widest text-muted">
                {locked ? "Итог" : "Предварительный итог"}
              </p>
              <p className="mt-1 text-3xl font-extrabold text-gold">{shownTotal ?? "—"}</p>
              <p className="text-xs text-muted">из 10</p>
            </div>

            {locked ? (
              <Link
                href={`/jury/contests/${initial.contest}`}
                className="block rounded-full border border-white/20 py-3 text-center text-sm font-semibold hover:border-gold hover:text-gold"
              >
                К списку работ
              </Link>
            ) : (
              <div className="flex flex-col gap-3">
                <Button onClick={onFinalize} loading={busy} size="lg">
                  Подтвердить оценку
                </Button>
                <Button variant="secondary" onClick={onSaveDraft} disabled={busy}>
                  Сохранить черновик
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}

function FileBlock({ id, name, type, size }: { id: number; name: string; type: string; size: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const isImage = type.startsWith("image/");

  useEffect(() => {
    if (!isImage) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    api
      .get<Blob>(`/submissions/${id}/file/`, { responseType: "blob" })
      .then((response) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(response.data);
        setUrl(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, isImage]);

  async function onDownload() {
    setProblem(null);
    try {
      const response = await api.get<Blob>(`/submissions/${id}/file/`, { responseType: "blob" });
      const link = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = link;
      anchor.download = name || "work";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(link), 10_000);
    } catch {
      setProblem("Не удалось скачать файл.");
    }
  }

  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-bold">Файл работы</h2>
      {isImage &&
        (url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={name} className="mt-4 max-h-[32rem] w-full rounded-xl object-contain" />
        ) : (
          <div aria-hidden="true" className="mt-4 h-64 animate-pulse rounded-xl bg-white/5" />
        ))}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-sm">
          {name} <span className="text-muted">({formatBytes(size)})</span>
        </span>
        <Button variant="secondary" size="sm" onClick={onDownload}>
          Скачать
        </Button>
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {problem}
        </p>
      )}
    </Card>
  );
}
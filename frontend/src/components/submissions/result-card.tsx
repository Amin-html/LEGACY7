"use client";

import { Card } from "@/components/ui/card";
import { formatMoney, formatNumber } from "@/lib/format";
import type { SubmissionResult } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

/** Показывается только у принятой работы. Пока конкурс не завершён, сервер отвечает 404. */
export function ResultSection({ submissionId }: { submissionId: number }) {
  const { data, status } = useApiData<SubmissionResult>(`/me/submissions/${submissionId}/result/`);
  if (status === 404 || !data) return null;

  if (!data.rated) {
    return (
      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Результат</h2>
        <p className="mt-2 text-sm text-muted">Конкурс завершён, но оценок по твоей работе нет.</p>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-bold">Результат: {data.contest.title}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Место" value={`${data.place} из ${data.participants}`} accent />
        <Stat label="Балл" value={data.score} />
        <Stat label="Очки" value={formatNumber(data.points)} />
        <Stat label="Приз" value={data.prize ? formatMoney(data.prize, "KGS") : "—"} />
      </dl>

      <h3 className="mt-6 font-semibold">По критериям</h3>
      <ul className="mt-2 space-y-2">
        {data.criteria.map((item) => (
          <li key={item.title} className="flex justify-between gap-4 text-sm">
            <span className="text-muted">{item.title}</span>
            <span>
              {item.average ?? "—"} <span className="text-muted">из {item.max_score}</span>
            </span>
          </li>
        ))}
      </ul>

      {data.comments.length > 0 && (
        <>
          <h3 className="mt-6 font-semibold">Комментарии жюри</h3>
          <ul className="mt-2 space-y-2">
            {data.comments.map((comment, index) => (
              <li key={index} className="rounded-xl border border-white/10 bg-ink/50 p-3 text-sm text-snow/85">
                {comment}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest text-muted">{label}</dt>
      <dd className={accent ? "mt-1 text-xl font-bold text-gold" : "mt-1 text-xl font-bold"}>{value}</dd>
    </div>
  );
}
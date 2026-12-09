"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { parseApiError } from "@/lib/errors";
import type { JuryMember } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

export function JuryPanel({ contestId, locked }: { contestId: number; locked: boolean }) {
  const list = useApiData<JuryMember[]>(`/manage/contests/${contestId}/jury/`);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || locked) return;
    if (!email.includes("@")) {
      setError("Введи email судьи.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post(`/manage/contests/${contestId}/jury/`, { email: email.trim() });
      setEmail("");
      list.reload();
    } catch (failure) {
      const parsed = parseApiError(failure);
      setError(parsed.fields.email ?? parsed.message ?? "Не удалось назначить судью.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove(member: JuryMember) {
    if (busy || !window.confirm(`Снять судью ${member.username}?`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/manage/contests/${contestId}/jury/${member.judge_id}/`);
      list.reload();
    } catch (failure) {
      setError(parseApiError(failure).message ?? "Не удалось снять судью.");
    } finally {
      setBusy(false);
    }
  }

  const members = list.data ?? [];

  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-bold">Жюри</h2>
      <p className="mt-1 text-xs text-muted">
        Судья должен быть зарегистрирован, а роль «Жюри» ему выдаёт администратор. Оценивать можно только принятые работы
        после начала оценивания.
      </p>

      <div className="mt-4">
        {list.loading ? (
          <div aria-hidden="true" className="h-10 animate-pulse rounded bg-white/5" />
        ) : list.error ? (
          <p role="alert" className="text-sm text-danger">
            Не удалось загрузить жюри.{" "}
            <button type="button" onClick={list.reload} className="underline">
              Повторить
            </button>
          </p>
        ) : members.length === 0 ? (
          <p className="text-sm text-muted">Судьи не назначены.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {members.map((member) => (
              <li key={member.judge_id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-medium">{member.username}</span>
                {!locked && (
                  <Button variant="ghost" size="sm" onClick={() => onRemove(member)} disabled={busy}>
                    Снять
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {locked ? (
        <p className="mt-4 text-sm text-muted">Конкурс завершён: состав жюри не меняется.</p>
      ) : (
        <form onSubmit={onAdd} noValidate className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1">
            <Input
              label="Email судьи"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={error ?? undefined}
              autoComplete="off"
            />
          </div>
          <Button type="submit" variant="secondary" loading={busy}>
            Назначить
          </Button>
        </form>
      )}
    </Card>
  );
}
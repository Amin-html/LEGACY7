"use client";

import { useState, type FormEvent } from "react";

import { FormAlert } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { NO_ERRORS, parseApiError, type FormErrors } from "@/lib/errors";
import { fromLocalInput, isValidLocalInput, toLocalInput } from "@/lib/format";
import type { Category, ManageContest } from "@/lib/types";

type PrizeRow = { amount: string; description: string };
type CriterionRow = { title: string; max_score: string; weight: string };

const MAX_ROWS = 10;

type ContestFormProps = {
  contest?: ManageContest;
  categories: Category[];
  onSaved: (contest: ManageContest) => void;
};

function toNumber(raw: string): number {
  return Number(raw.trim().replace(",", "."));
}

export function ContestForm({ contest, categories, onSaved }: ContestFormProps) {
  const frozen = contest ? contest.status === "finished" || contest.status === "archived" : false;
  // Призы и критерии можно менять только пока конкурс в черновике (так же на сервере)
  const structureEditable = !contest || contest.status === "draft";

  const [title, setTitle] = useState(contest?.title ?? "");
  const [category, setCategory] = useState(contest ? String(contest.category) : "");
  const [description, setDescription] = useState(contest?.description ?? "");
  const [rules, setRules] = useState(contest?.rules ?? "");
  const [startsAt, setStartsAt] = useState(contest ? toLocalInput(contest.starts_at) : "");
  const [deadline, setDeadline] = useState(contest ? toLocalInput(contest.deadline) : "");
  const [publicSubs, setPublicSubs] = useState(contest?.public_submissions ?? false);
  const [prizes, setPrizes] = useState<PrizeRow[]>(
    contest && contest.prizes.length > 0
      ? [...contest.prizes]
          .sort((a, b) => a.place - b.place)
          .map((prize) => ({ amount: String(Number(prize.amount)), description: prize.description }))
      : [{ amount: "", description: "" }],
  );
  const [criteria, setCriteria] = useState<CriterionRow[]>(
    contest && contest.criteria.length > 0
      ? contest.criteria.map((item) => ({
          title: item.title,
          max_score: String(item.max_score),
          weight: String(Number(item.weight)),
        }))
      : [{ title: "", max_score: "10", weight: "1" }],
  );
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function validate(): Record<string, string> {
    const fields: Record<string, string> = {};
    if (!title.trim()) fields.title = "Назови конкурс.";
    if (!category) fields.category = "Выбери категорию.";
    if (!isValidLocalInput(startsAt)) fields.starts_at = "Укажи дату старта.";
    if (!isValidLocalInput(deadline)) fields.deadline = "Укажи дедлайн.";
    if (
      !fields.starts_at &&
      !fields.deadline &&
      new Date(deadline).getTime() <= new Date(startsAt).getTime()
    ) {
      fields.deadline = "Дедлайн должен быть позже старта.";
    }
    if (structureEditable) {
      const filledPrizes = prizes.filter((row) => row.amount.trim() !== "");
      if (filledPrizes.some((row) => !(toNumber(row.amount) > 0))) {
        fields.prizes = "Сумма приза должна быть больше нуля.";
      }
      const filledCriteria = criteria.filter((row) => row.title.trim() !== "");
      const names = filledCriteria.map((row) => row.title.trim().toLowerCase());
      if (new Set(names).size !== names.length) {
        fields.criteria = "Названия критериев не должны повторяться.";
      } else if (
        filledCriteria.some((row) => {
          const max = toNumber(row.max_score);
          return !Number.isInteger(max) || max < 1 || max > 100;
        })
      ) {
        fields.criteria = "Максимальный балл: целое число от 1 до 100.";
      } else if (filledCriteria.some((row) => !(toNumber(row.weight) > 0))) {
        fields.criteria = "Вес критерия должен быть больше нуля.";
      }
    }
    return fields;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || frozen) return;
    const fields = validate();
    if (Object.keys(fields).length > 0) {
      setErrors({ fields, message: null });
      return;
    }

    const body: Record<string, unknown> = {
      title: title.trim(),
      description: description.trim(),
      rules: rules.trim(),
      category: Number(category),
      starts_at: fromLocalInput(startsAt),
      deadline: fromLocalInput(deadline),
      public_submissions: publicSubs,
    };
    if (structureEditable) {
      body.prizes = prizes
        .filter((row) => row.amount.trim() !== "")
        .map((row, index) => ({
          place: index + 1,
          amount: toNumber(row.amount).toFixed(2),
          description: row.description.trim(),
        }));
      body.criteria = criteria
        .filter((row) => row.title.trim() !== "")
        .map((row) => ({
          title: row.title.trim(),
          max_score: toNumber(row.max_score),
          weight: toNumber(row.weight).toFixed(2),
        }));
    }

    setBusy(true);
    setErrors(NO_ERRORS);
    setNotice(null);
    try {
      const response = contest
        ? await api.patch<ManageContest>(`/manage/contests/${contest.id}/`, body)
        : await api.post<ManageContest>("/manage/contests/", body);
      setNotice("Сохранено.");
      onSaved(response.data);
    } catch (error) {
      setErrors(parseApiError(error));
    } finally {
      setBusy(false);
    }
  }

  function updatePrize(index: number, patch: Partial<PrizeRow>) {
    setPrizes((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }
  function updateCriterion(index: number, patch: Partial<CriterionRow>) {
    setCriteria((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  const selectClass =
    "h-11 w-full rounded-xl border bg-graphite px-4 text-snow transition focus:border-gold disabled:opacity-60 " +
    (errors.fields.category ? "border-danger" : "border-white/15");

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormAlert message={errors.message} />
      {notice && (
        <p role="status" className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold">
          {notice}
        </p>
      )}
      {frozen && (
        <p className="rounded-xl border border-white/15 bg-graphite px-4 py-3 text-sm text-muted">
          Конкурс завершён или в архиве: редактирование недоступно.
        </p>
      )}

      <Card className="space-y-4 p-6">
        <h2 className="font-display text-lg font-bold">Основное</h2>
        <Input
          label="Название"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={errors.fields.title}
          disabled={frozen}
          maxLength={200}
        />
        <div className="space-y-1.5">
          <label htmlFor="category" className="text-sm font-medium">
            Категория
          </label>
          <select
            id="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            disabled={frozen}
            aria-invalid={errors.fields.category ? true : undefined}
            className={selectClass}
          >
            <option value="">Выбери категорию</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          {errors.fields.category && (
            <p role="alert" className="text-sm text-danger">
              {errors.fields.category}
            </p>
          )}
        </div>
        <Textarea
          label="Описание"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={errors.fields.description}
          disabled={frozen}
        />
        <Textarea
          label="Правила"
          value={rules}
          onChange={(event) => setRules(event.target.value)}
          error={errors.fields.rules}
          disabled={frozen}
          className="min-h-24"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Старт"
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            error={errors.fields.starts_at}
            disabled={frozen}
          />
          <Input
            label="Дедлайн"
            type="datetime-local"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
            error={errors.fields.deadline}
            disabled={frozen}
          />
        </div>
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={publicSubs}
            onChange={(event) => setPublicSubs(event.target.checked)}
            disabled={frozen}
            className="mt-0.5 size-4 accent-gold"
          />
          <span>
            Показывать принятые работы всем посетителям
            <span className="block text-xs text-muted">Названия работ появятся в итогах конкурса.</span>
          </span>
        </label>
      </Card>

      <Card className="space-y-4 p-6">
        <div>
          <h2 className="font-display text-lg font-bold">Призы</h2>
          <p className="text-xs text-muted">
            Места нумеруются сверху вниз. {!structureEditable && "После публикации призы менять нельзя."}
          </p>
        </div>
        {prizes.map((row, index) => (
          <div key={index} className="grid items-end gap-3 sm:grid-cols-[2.5rem_1fr_1.4fr_auto]">
            <span className="grid size-9 place-items-center rounded-full bg-white/10 font-bold">{index + 1}</span>
            <Input
              label="Сумма, сом"
              inputMode="decimal"
              value={row.amount}
              onChange={(event) => updatePrize(index, { amount: event.target.value })}
              disabled={!structureEditable}
            />
            <Input
              label="Подпись (необязательно)"
              value={row.description}
              onChange={(event) => updatePrize(index, { description: event.target.value })}
              disabled={!structureEditable}
              maxLength={200}
            />
            {structureEditable && prizes.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Убрать приз ${index + 1}`}
                onClick={() => setPrizes((rows) => rows.filter((_, i) => i !== index))}
              >
                Убрать
              </Button>
            )}
          </div>
        ))}
        {errors.fields.prizes && (
          <p role="alert" className="text-sm text-danger">
            {errors.fields.prizes}
          </p>
        )}
        {structureEditable && prizes.length < MAX_ROWS && (
          <Button variant="secondary" size="sm" onClick={() => setPrizes((rows) => [...rows, { amount: "", description: "" }])}>
            Добавить приз
          </Button>
        )}
      </Card>

      <Card className="space-y-4 p-6">
        <div>
          <h2 className="font-display text-lg font-bold">Критерии оценки</h2>
          <p className="text-xs text-muted">
            Нужен хотя бы один, чтобы опубликовать конкурс.{" "}
            {!structureEditable && "После публикации критерии менять нельзя."}
          </p>
        </div>
        {criteria.map((row, index) => (
          <div key={index} className="grid items-end gap-3 sm:grid-cols-[1.6fr_8rem_8rem_auto]">
            <Input
              label="Название"
              value={row.title}
              onChange={(event) => updateCriterion(index, { title: event.target.value })}
              disabled={!structureEditable}
              maxLength={120}
            />
            <Input
              label="Макс. балл"
              inputMode="numeric"
              value={row.max_score}
              onChange={(event) => updateCriterion(index, { max_score: event.target.value })}
              disabled={!structureEditable}
            />
            <Input
              label="Вес"
              inputMode="decimal"
              value={row.weight}
              onChange={(event) => updateCriterion(index, { weight: event.target.value })}
              disabled={!structureEditable}
            />
            {structureEditable && criteria.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Убрать критерий ${index + 1}`}
                onClick={() => setCriteria((rows) => rows.filter((_, i) => i !== index))}
              >
                Убрать
              </Button>
            )}
          </div>
        ))}
        {errors.fields.criteria && (
          <p role="alert" className="text-sm text-danger">
            {errors.fields.criteria}
          </p>
        )}
        {structureEditable && criteria.length < MAX_ROWS && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCriteria((rows) => [...rows, { title: "", max_score: "10", weight: "1" }])}
          >
            Добавить критерий
          </Button>
        )}
      </Card>

      {!frozen && (
        <Button type="submit" size="lg" loading={busy} className="w-full sm:w-auto">
          {contest ? "Сохранить изменения" : "Создать конкурс"}
        </Button>
      )}
    </form>
  );
}
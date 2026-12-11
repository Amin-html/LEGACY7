"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { FormAlert } from "@/components/auth/auth-shell";
import { useRequireAuth } from "@/components/auth/use-auth-redirect";
import { NotFoundNotice, PageSkeleton, RoleNotice } from "@/components/submissions/page-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { NO_ERRORS, parseApiError, type FormErrors } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { ContestDetail, Submission } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

export function SubmitForm({ slug }: { slug: string }) {
  useRequireAuth();
  const { user, status } = useAuth();
  const router = useRouter();
  const contest = useApiData<ContestDetail>(`/contests/${encodeURIComponent(slug)}/`);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const [submitting, setSubmitting] = useState(false);

  if (status !== "authenticated" || !user) return <PageSkeleton />;
  if (user.role !== "participant" && user.role !== "admin") return <RoleNotice />;
  if (contest.loading) return <PageSkeleton />;
  if (contest.status === 404 || !contest.data) {
    return <NotFoundNotice title="Конкурс не найден" backHref="/contests" backLabel="К списку конкурсов" />;
  }

  const data = contest.data;
  if (!data.is_open) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold">Приём работ закрыт</h1>
        <p className="mt-2 text-muted">Конкурс «{data.title}» сейчас не принимает работы.</p>
        <Link href={`/contests/${encodeURIComponent(data.slug)}`} className="mt-6 inline-block text-gold hover:underline">
          Вернуться к конкурсу
        </Link>
      </main>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const fields: Record<string, string> = {};
    if (!title.trim()) fields.title = "Назови свою работу.";
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) fields.link = "Ссылка должна начинаться с http:// или https://";
    if (Object.keys(fields).length > 0) {
      setErrors({ fields, message: null });
      return;
    }

    setSubmitting(true);
    setErrors(NO_ERRORS);
    try {
      const response = await api.post<Submission>("/me/submissions/", {
        contest: slug,
        title: title.trim(),
        description: description.trim(),
        link: link.trim(),
      });
      router.push(`/me/submissions/${response.data.id}`);
    } catch (error) {
      setErrors(parseApiError(error));
      setSubmitting(false);
    }
  }

  const duplicate = errors.fields.contest;

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href={`/contests/${encodeURIComponent(data.slug)}`} className="text-sm text-muted hover:text-gold">
        ← {data.title}
      </Link>
      <h1 className="mt-3 font-display text-3xl font-extrabold">Подать работу</h1>
      <p className="mt-1 text-sm text-muted">Дедлайн: {formatDateTime(data.deadline)}</p>

      <Card className="mt-6 p-6">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormAlert message={errors.message ?? duplicate ?? null} />
          {duplicate && (
            <Link href="/me/submissions" className="block text-sm text-gold hover:underline">
              Открыть мои работы
            </Link>
          )}
          <Input
            label="Название работы"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            error={errors.fields.title}
            maxLength={200}
          />
          <Textarea
            label="Описание"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={errors.fields.description}
            hint="Расскажи идею. Описание обязательно, чтобы отправить работу на проверку."
          />
          <Input
            label="Ссылка (необязательно)"
            type="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            error={errors.fields.link}
            placeholder="https://"
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Создать черновик
          </Button>
          <p className="text-center text-xs text-muted">
            Файл прикрепишь на следующем шаге. Работа уйдёт на проверку, когда ты нажмёшь «Отправить».
          </p>
        </form>
      </Card>
    </main>
  );
}
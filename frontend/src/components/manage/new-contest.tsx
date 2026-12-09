"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ContestForm } from "@/components/manage/contest-form";
import { OrganizerOnlyNotice, useOrganizerAccess } from "@/components/manage/manage-common";
import { PageSkeleton } from "@/components/submissions/page-states";
import type { Category } from "@/lib/types";
import { useApiData } from "@/lib/use-api-data";

export function NewContest() {
  const { ready, allowed } = useOrganizerAccess();
  const router = useRouter();
  const categories = useApiData<Category[]>(allowed ? "/categories/" : null);

  if (!ready || categories.loading) return <PageSkeleton />;
  if (!allowed) return <OrganizerOnlyNotice />;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/manage" className="text-sm text-muted hover:text-gold">
        ← Мои конкурсы
      </Link>
      <h1 className="mt-3 font-display text-3xl font-extrabold">Новый конкурс</h1>
      <p className="mt-1 text-sm text-muted">Он сохранится как черновик. Опубликуешь, когда всё будет готово.</p>
      <div className="mt-8">
        <ContestForm categories={categories.data ?? []} onSaved={(contest) => router.push(`/manage/${contest.id}`)} />
      </div>
    </main>
  );
}
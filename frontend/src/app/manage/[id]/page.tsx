import type { Metadata } from "next";
import { Suspense } from "react";

import { ManageContestLoader } from "@/components/manage/manage-contest";
import { NotFoundNotice } from "@/components/submissions/page-states";
import { parseId } from "@/lib/slug";

export const metadata: Metadata = { title: "Управление конкурсом" };

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id) return <NotFoundNotice title="Конкурс не найден" backHref="/manage" backLabel="Мои конкурсы" />;
  return <ManageContestLoader id={id} />;
}

export default function ManageContestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-10" aria-busy="true" />}>
      <Loader params={params} />
    </Suspense>
  );
}
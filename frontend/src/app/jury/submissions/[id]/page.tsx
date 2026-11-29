import type { Metadata } from "next";
import { Suspense } from "react";

import { JuryEvaluationLoader } from "@/components/jury/jury-evaluation";
import { NotFoundNotice } from "@/components/submissions/page-states";
import { parseId } from "@/lib/slug";

export const metadata: Metadata = { title: "Оценка работы" };

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id) return <NotFoundNotice title="Работа не найдена" backHref="/jury" backLabel="Кабинет жюри" />;
  return <JuryEvaluationLoader id={id} />;
}

export default function JurySubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-10" aria-busy="true" />}>
      <Loader params={params} />
    </Suspense>
  );
}
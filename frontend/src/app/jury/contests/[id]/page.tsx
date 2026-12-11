import type { Metadata } from "next";
import { Suspense } from "react";

import { JuryContest } from "@/components/jury/jury-contest";
import { NotFoundNotice } from "@/components/submissions/page-states";
import { parseId } from "@/lib/slug";

export const metadata: Metadata = { title: "Работы конкурса" };

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id) return <NotFoundNotice title="Конкурс не найден" backHref="/jury" backLabel="Кабинет жюри" />;
  return <JuryContest id={id} />;
}

export default function JuryContestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-10" aria-busy="true" />}>
      <Loader params={params} />
    </Suspense>
  );
}
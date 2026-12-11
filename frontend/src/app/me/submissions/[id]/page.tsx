import type { Metadata } from "next";
import { Suspense } from "react";

import { NotFoundNotice } from "@/components/submissions/page-states";
import { SubmissionEditorLoader } from "@/components/submissions/submission-editor";

export const metadata: Metadata = { title: "Работа" };

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numeric = Number(id);
  if (!Number.isInteger(numeric) || numeric <= 0) {
    return <NotFoundNotice title="Работа не найдена" backHref="/me/submissions" backLabel="Мои работы" />;
  }
  return <SubmissionEditorLoader id={numeric} />;
}

export default function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-5xl px-4 py-10" aria-busy="true" />}>
      <Loader params={params} />
    </Suspense>
  );
}
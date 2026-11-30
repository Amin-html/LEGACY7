import type { Metadata } from "next";
import { Suspense } from "react";

import { SubmitForm } from "@/components/submissions/submit-form";
import { decodeSlug } from "@/lib/slug";

export const metadata: Metadata = { title: "Подать работу" };

async function Loader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <SubmitForm slug={decodeSlug(slug)} />;
}

export default function SubmitPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl px-4 py-10" aria-busy="true" />}>
      <Loader params={params} />
    </Suspense>
  );
}
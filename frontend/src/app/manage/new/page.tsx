import type { Metadata } from "next";

import { NewContest } from "@/components/manage/new-contest";

export const metadata: Metadata = { title: "Новый конкурс" };

export default function NewContestPage() {
  return <NewContest />;
}
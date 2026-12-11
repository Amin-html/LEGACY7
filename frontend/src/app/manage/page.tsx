import type { Metadata } from "next";

import { ManageList } from "@/components/manage/manage-list";

export const metadata: Metadata = { title: "Мои конкурсы" };

export default function ManagePage() {
  return <ManageList />;
}
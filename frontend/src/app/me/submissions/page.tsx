import type { Metadata } from "next";

import { MySubmissions } from "@/components/submissions/my-submissions";

export const metadata: Metadata = { title: "Мои работы" };

export default function MySubmissionsPage() {
  return <MySubmissions />;
}
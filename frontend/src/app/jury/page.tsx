import type { Metadata } from "next";

import { JuryHome } from "@/components/jury/jury-home";

export const metadata: Metadata = { title: "Кабинет жюри" };

export default function JuryPage() {
  return <JuryHome />;
}
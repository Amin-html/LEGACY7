import { TONES } from "@/components/contests/contest-card";
import { cn } from "@/lib/cn";
import { submissionStatus } from "@/lib/format";

export function StatusBadge({ status }: { status: string }) {
  const stage = submissionStatus(status);
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[stage.tone])}>
      {stage.label}
    </span>
  );
}
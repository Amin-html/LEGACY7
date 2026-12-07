import { api } from "@/lib/api";

/** Скачивает приватный файл работы: обычная ссылка не умеет слать токен, поэтому через blob. */
export async function downloadSubmissionFile(id: number, name: string): Promise<void> {
  const response = await api.get<Blob>(`/submissions/${id}/file/`, { responseType: "blob" });
  const url = URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name || "work";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
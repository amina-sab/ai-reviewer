import type { Verdict } from "../agent/verdict.ts";

export const MARKER = "<!-- ai-reviewer -->";
const MAX_REASON_CHARS = 1500;

export type CommentMeta = { model: string; promptVersion: string };

export function sanitize(text: string): string {
  let clean = text
    .replace(/<!--|-->/g, "")          
    .replace(/@(?=[\w-])/g, "@​");    
  if (clean.length > MAX_REASON_CHARS) clean = clean.slice(0, MAX_REASON_CHARS) + "…";
  return clean.trim();
}

export function formatComment(verdict: Verdict, meta: CommentMeta): string {
  const header = verdict.verdict === "APPROVE"
    ? "### ✅ AI Reviewer : APPROVE"
    : "### ❌ AI Reviewer : REQUEST_CHANGES";
  return [
    MARKER,
    header,
    "",
    sanitize(verdict.reason),
    "",
    `<sub>Modèle ${meta.model} · prompt ${meta.promptVersion} · revue automatique : la décision de fusionner reste humaine.</sub>`,
  ].join("\n");
}
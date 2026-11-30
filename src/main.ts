import { readFile } from "node:fs/promises";
import * as core from "@actions/core";
import { reviewDiff } from "./agent/review.ts";
import { AnthropicLlmClient } from "./agent/llmClient.ts";
import { PROMPT_VERSION } from "./agent/prompts/system.ts";
import { formatComment } from "./github/format.ts";
import { publishComment, writeSummary } from "./github/publish.ts";

async function run(): Promise<void> {
  const apiKey = core.getInput("anthropic-api-key", { required: true });
  const githubToken = core.getInput("github-token");
  const model = core.getInput("model") || "claude-haiku-5-5";
  const maxTurns = Number(core.getInput("max-turns") || "10");
  const diffPath = core.getInput("diff-path", { required: true });

  if (process.env.GITHUB_ACTIONS === "true") core.setSecret(apiKey);
  process.env.ANTHROPIC_API_KEY = apiKey;
  const repoRoot = process.env.GITHUB_WORKSPACE ?? process.cwd();

  const diff = await readFile(diffPath, "utf8");
  const outcome = await reviewDiff(diff, new AnthropicLlmClient(model), { repoRoot, maxTurns, log: line => core.info(line) });

  // 1. Valider : en cas d'échec, on ne publie RIEN
  if (!outcome.ok) {
    core.setFailed(`Revue impossible : ${outcome.error}`);
    return;
  }

  // 2. Publier : le commentaire et le résumé (un échec ici ne doit pas masquer le verdict)
  const body = formatComment(outcome.verdict, { model, promptVersion: PROMPT_VERSION });
  await writeSummary(body);
  if (githubToken) {
    try {
      await publishComment(githubToken, body);
    } catch (error) {
      core.warning(`Commentaire non publié : ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // 3. Fixer le résultat du check
  core.setOutput("verdict", outcome.verdict.verdict);
  core.setOutput("reason", outcome.verdict.reason);
  if (outcome.verdict.verdict === "REQUEST_CHANGES") core.setFailed(outcome.verdict.reason);
}

run().catch(error => core.setFailed(error instanceof Error ? error.message : String(error)));
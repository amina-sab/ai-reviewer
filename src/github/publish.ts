import * as core from "@actions/core";
import * as github from "@actions/github";
import { MARKER } from "./format.ts";

export async function publishComment(token: string, body: string): Promise<void> {
  const pr = github.context.payload.pull_request;
  if (!pr) {
    core.info("Pas de pull request dans l'événement : commentaire ignoré.");
    return;
  }
  const octokit = github.getOctokit(token);
  const { owner, repo } = github.context.repo;
  const issue_number = pr.number;

  const comments = await octokit.paginate(octokit.rest.issues.listComments, { owner, repo, issue_number, per_page: 100 });
  const mine = comments.find(c => c.user?.type === "Bot" && c.body?.includes(MARKER));

  if (mine) {
    await octokit.rest.issues.updateComment({ owner, repo, comment_id: mine.id, body });
    core.info(`Commentaire mis à jour (#${mine.id}).`);
  } else {
    await octokit.rest.issues.createComment({ owner, repo, issue_number, body });
    core.info("Commentaire créé.");
  }
}

export async function writeSummary(body: string): Promise<void> {
  // En local,
  if (!process.env.GITHUB_STEP_SUMMARY) {
    core.info(body);
    return;
  }
  await core.summary.addRaw(body).write();
}
import { describe, it, expect } from "vitest";
import { formatComment, sanitize, MARKER } from "../../src/github/format.ts";

const meta = { model: "claude-haiku-5-5", promptVersion: "v1" };

describe("formatComment", () => {
  it("commence par le marqueur invisible", () => {
    const body = formatComment({ verdict: "APPROVE", reason: "RAS" }, meta);
    expect(body.startsWith(MARKER)).toBe(true);
  });

  it("affiche le verdict dans le titre", () => {
    expect(formatComment({ verdict: "APPROVE", reason: "RAS" }, meta)).toContain("✅ AI Reviewer : APPROVE");
    expect(formatComment({ verdict: "REQUEST_CHANGES", reason: "bug" }, meta)).toContain("❌ AI Reviewer : REQUEST_CHANGES");
  });

  it("contient la raison, le modèle et la version du prompt", () => {
    const body = formatComment({ verdict: "REQUEST_CHANGES", reason: "Program.cs : handler non enregistré" }, meta);
    expect(body).toContain("Program.cs : handler non enregistré");
    expect(body).toContain("claude-haiku-5-5");
    expect(body).toContain("prompt v1");
  });
});

describe("sanitize", () => {
  it("neutralise les mentions", () => {
    expect(sanitize("ping @equipe-entiere")).not.toContain("@equipe-entiere");
  });

  it("retire les commentaires HTML (faux marqueur)", () => {
    expect(sanitize("ok <!-- ai-reviewer --> fin")).not.toContain("<!--");
  });

  it("tronque les raisons trop longues", () => {
    const long = "a".repeat(5000);
    expect(sanitize(long).length).toBeLessThanOrEqual(1501);
  });
});
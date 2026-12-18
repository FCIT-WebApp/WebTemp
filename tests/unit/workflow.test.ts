import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  CONTENT_TRANSITIONS, EVIDENCE_TRANSITIONS, contentEditPermission, contentTransitions, evidenceTransitions, isPubliclyVisible,
} from "@/lib/workflow";
import type { Action } from "@/lib/permissions/matrix";

const grant = (...a: Action[]) => (x: Action) => a.includes(x);

describe("content workflow", () => {
  it("matches the transitions enforced by the database trigger", () => {
    const sql = readFileSync("supabase/migrations/20261210090200_cms.sql", "utf8");
    const pairs = new Set([...sql.matchAll(/\(from_s = '(\w+)'\s+and to_s = '(\w+)'/g)].map((m) => `${m[1]}>${m[2]}`));
    // "(from_s <> 'published' and to_s = 'archived')" covers every non-published state.
    for (const s of ["draft", "under_review", "approved"]) pairs.add(`${s}>archived`);
    const ts = new Set(CONTENT_TRANSITIONS.map((t) => `${t.from}>${t.to}`));
    expect([...ts].sort()).toEqual([...pairs].sort());
  });

  it("editors submit; only approvers approve; only publishers publish", () => {
    const editor = grant("view", "create", "edit", "delete");
    expect(contentTransitions("draft", editor).map((t) => t.to)).toEqual(["under_review", "archived"]);
    expect(contentTransitions("under_review", editor).map((t) => t.to)).toEqual(["draft", "archived"]);
    const dean = grant("view", "create", "edit", "delete", "approve", "publish");
    expect(contentTransitions("under_review", dean).map((t) => t.to)).toEqual(expect.arrayContaining(["approved", "published"]));
    expect(contentTransitions("published", editor)).toEqual([]);
  });

  it("edit rights depend on status", () => {
    expect(contentEditPermission("draft")).toBe("edit");
    expect(contentEditPermission("approved")).toBe("approve");
    expect(contentEditPermission("published")).toBe("publish");
    expect(contentEditPermission("archived")).toBeNull();
  });

  it("public visibility respects status, archive and scheduling", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    expect(isPubliclyVisible({ status: "published" }, now)).toBe(true);
    expect(isPubliclyVisible({ status: "approved" }, now)).toBe(false);
    expect(isPubliclyVisible({ status: "published", archived: true }, now)).toBe(false);
    expect(isPubliclyVisible({ status: "published", publishAt: "2026-12-11T00:00:00Z" }, now)).toBe(false);
    expect(isPubliclyVisible({ status: "published", expiresAt: "2026-12-01T00:00:00Z" }, now)).toBe(false);
  });
});

describe("evidence workflow", () => {
  it("matches the transitions enforced by the database trigger", () => {
    const sql = readFileSync("supabase/migrations/20261210090300_quality.sql", "utf8");
    const pairs = new Set<string>();
    for (const m of sql.matchAll(/old\.status (?:= '(\w+)'|in \(([^)]+)\))\s+and new\.status (?:= '(\w+)'|in \(([^)]+)\))/g)) {
      const from = m[1] ? [m[1]] : m[2].split(",").map((x) => x.trim().replace(/'/g, ""));
      const to = m[3] ? [m[3]] : m[4].split(",").map((x) => x.trim().replace(/'/g, ""));
      for (const f of from) for (const t of to) pairs.add(`${f}>${t}`);
    }
    expect([...new Set(EVIDENCE_TRANSITIONS.map((t) => `${t.from}>${t.to}`))].sort()).toEqual([...pairs].sort());
  });

  it("the responsible person submits but never approves their own evidence", () => {
    const reviewer = grant("view", "edit", "approve");
    expect(evidenceTransitions("pending_submission", grant("view"), true).map((t) => t.to)).toEqual(["submitted"]);
    expect(evidenceTransitions("under_review", reviewer, true).map((t) => t.to)).toEqual(["revision_required"]);
    expect(evidenceTransitions("under_review", reviewer, false).map((t) => t.to)).toEqual(["revision_required", "approved"]);
  });

  it("revision requests require a comment", () => {
    expect(EVIDENCE_TRANSITIONS.find((t) => t.to === "revision_required")?.noteRequired).toBe(true);
  });
});

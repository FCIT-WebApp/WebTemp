import { describe, expect, it } from "vitest";
import { COLLECTION_SPECS, fromRow, slugify, specFor, toRow, type TableSpec } from "@/server/data/collection-map";

const news = COLLECTION_SPECS.news as TableSpec;

describe("collection ↔ table mapping", () => {
  it("maps bilingual fields to *_en / *_ar columns and back", () => {
    const row = toRow(news, { title: { en: "Hello", ar: "مرحبا" }, tags: "AI, IU", date: "2026-12-01T10:00:00Z", readTime: "3" }, true);
    expect(row.title_en).toBe("Hello");
    expect(row.title_ar).toBe("مرحبا");
    expect(row.tags).toEqual(["AI", "IU"]);
    expect(row.published_on).toBe("2026-12-01");
    expect(row.attributes).toEqual({ readTime: "3" });
    expect(String(row.slug)).toMatch(/^hello-[a-z0-9]{5}$/);
    const item = fromRow(news, { id: "n1", ...row, deleted_at: null, status: "draft" });
    expect(item).toMatchObject({ id: "n1", title: { en: "Hello", ar: "مرحبا" }, readTime: "3", archived: false, status: "draft" });
  });

  it("never lets clients write workflow stamps or system columns", () => {
    const row = toRow(news, { approvedBy: "x", publishedAt: "2026-01-01", createdBy: "y", id: "forged" }, false);
    expect(row).not.toHaveProperty("approved_by");
    expect(row).not.toHaveProperty("published_at");
    expect(row).not.toHaveProperty("created_by");
    expect(row).not.toHaveProperty("id");
  });

  it("soft-deleted rows surface as archived", () => {
    expect(fromRow(news, { id: "n2", deleted_at: "2026-12-01" }).archived).toBe(true);
  });

  it("unknown collections fall back to module records", () => {
    expect(specFor("journal_things")).toEqual({ kind: "module", module: "journal_things" });
  });

  it("slugify produces URL-safe slugs", () => {
    expect(slugify("Café & AI — 2026!")).toBe("cafe-ai-2026");
  });
});

import { describe, expect, it } from "vitest";
import { fmtDate, fmtNum, loc } from "@/lib/i18n-core";

describe("i18n helpers", () => {
  it("localises bilingual values with fallbacks", () => {
    expect(loc({ en: "Hello", ar: "مرحبا" }, "ar")).toBe("مرحبا");
    expect(loc({ en: "Hello", ar: "" }, "ar")).toBe("");
    expect(loc({ en: "Only English" } as never, "ar")).toBe("Only English");
    expect(loc(null, "en")).toBe("");
    expect(loc(42, "en")).toBe("42");
  });

  it("formats dates per language without day shifts", () => {
    expect(fmtDate("2026-12-01", "en")).toBe("1 Dec 2026");
    expect(fmtDate("2026-12-01", "ar")).toMatch(/1 ديسمبر 2026/);
    expect(fmtDate("not a date", "en")).toBe("not a date");
  });

  it("uses Latin digits in Arabic number formatting", () => {
    expect(fmtNum(1690, "ar")).toMatch(/^1[,٬]690$/);
  });
});

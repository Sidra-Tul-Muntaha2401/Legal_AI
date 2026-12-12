import { describe, expect, it } from "vitest";

import { formatBytes, isUrduText, pick } from "@/lib/utils";
import { validateFile } from "@/lib/validation";

describe("upload validation", () => {
  it("accepts PDF, DOCX, JPG and PNG within the size limit", () => {
    expect(validateFile({ name: "contract.PDF", size: 2000 })).toBeNull();
    expect(validateFile({ name: "agreement.docx", size: 2000 })).toBeNull();
    expect(validateFile({ name: "notice.JPG", size: 2000 })).toBeNull();
    expect(validateFile({ name: "notice.png", size: 2000 })).toBeNull();
  });
  it("rejects other types, empty and oversized files", () => {
    expect(validateFile({ name: "virus.exe", size: 10 })).toMatch(/not supported/);
    expect(validateFile({ name: "old.doc", size: 10 })).toMatch(/not supported/);
    expect(validateFile({ name: "noext", size: 10 })).toMatch(/not supported/);
    expect(validateFile({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(validateFile({ name: "a.pdf", size: 11 * 1024 * 1024 }, 10)).toMatch(/larger than 10 MB/);
  });
});

describe("helpers", () => {
  it("formats sizes and picks languages with fallback", () => {
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(pick({ en: "Hello", ur: "" }, "ur")).toBe("Hello");
    expect(pick({ en: "Hello", ur: "سلام" }, "ur")).toBe("سلام");
  });
  it("detects Urdu text", () => {
    expect(isUrduText("یہ معاہدہ ہے (PKR)")).toBe(true);
    expect(isUrduText("This agreement")).toBe(false);
  });
});

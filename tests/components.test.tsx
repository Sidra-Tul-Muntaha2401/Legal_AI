import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AnalysisView } from "@/components/analysis/analysis-view";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { LanguageProvider } from "@/components/language-provider";
import { activeHref, NAV_ITEMS } from "@/components/layout/nav";
import { EmptyState } from "@/components/states";
import { ApiError, api, toApiError } from "@/lib/api";
import DocumentsPage from "@/app/(app)/documents/page";
import DashboardPage from "@/app/(app)/dashboard/page";
import { AppShell } from "@/components/layout/app-shell";
import { FolderOpen } from "lucide-react";

import { ANALYSIS } from "./fixtures";

function mockFetch(routes: Record<string, () => Response>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    const key = Object.keys(routes).find((k) => url.endsWith(k));
    if (!key) throw new TypeError("network down");
    return routes[key]();
  });
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("navigation", () => {
  it("has every main section and highlights the right one", () => {
    expect(NAV_ITEMS.map((n) => n.label)).toEqual(["Dashboard", "Document Analysis", "Legal Assistant", "My Documents", "Analysis History", "Settings / About"]);
    expect(activeHref("/documents/upload")).toBe("/documents/upload");
    expect(activeHref("/documents/12")).toBe("/documents");
    expect(activeHref("/analysis/3")).toBe("/history");
    expect(activeHref("/chat/3")).toBe("/documents");
  });

  it("renders the sidebar with the current page marked", async () => {
    (globalThis as { __pathname?: string }).__pathname = "/assistant";
    mockFetch({ "/health": () => json({ status: "ok", ai_configured: false, model: "m", max_upload_size_mb: 10 }) });
    render(
      <LanguageProvider initial="en">
        <AppShell>content</AppShell>
      </LanguageProvider>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: /Legal Assistant/ })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: /My Documents/ })).toHaveAttribute("href", "/documents");
    expect(await screen.findByText("AI key missing")).toBeInTheDocument();
  });
});

describe("upload validation in the dropzone", () => {
  it("shows an error for unsupported files and does not upload", async () => {
    const onUploaded = vi.fn();
    render(<UploadDropzone onUploaded={onUploaded} />);
    const input = screen.getByLabelText("Choose a PDF, DOCX, JPG or PNG file");
    await userEvent.upload(input, new File(["MZ"], "setup.exe", { type: "application/x-msdownload" }), { applyAccept: false });
    expect(screen.getByRole("alert")).toHaveTextContent("not supported");
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument();
  });

  it("accepts a valid PDF and shows its name and size", async () => {
    render(<UploadDropzone onUploaded={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText("Choose a PDF, DOCX, JPG or PNG file"), new File(["%PDF-1.7 hello"], "contract.pdf", { type: "application/pdf" }));
    expect(screen.getByText("contract.pdf")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeEnabled();
  });
});

describe("empty states", () => {
  it("renders the generic empty state", () => {
    render(<EmptyState icon={FolderOpen} title="Nothing here" description="Upload something" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("documents page shows the empty library", async () => {
    mockFetch({ "/api/documents": () => json([]) });
    render(<DocumentsPage />);
    expect(await screen.findByText("Your document library is empty")).toBeInTheDocument();
  });

  it("dashboard shows real counts and the no-documents state", async () => {
    mockFetch({
      "/api/dashboard": () =>
        json({ total_documents: 0, analyzed_documents: 0, total_analyses: 0, total_chat_messages: 0, recent_documents: [], recent_analyses: [], supported_formats: ["PDF", "DOCX"], max_upload_size_mb: 10, ai_used_today: 0, daily_ai_limit: 40 }),
    });
    render(<DashboardPage />);
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(screen.getByTestId("stat-Documents uploaded")).toHaveTextContent("0");
  });
});

describe("analysis rendering", () => {
  it("shows overview, sorts risks by severity and expands to the original text", async () => {
    render(
      <LanguageProvider initial="en">
        <AnalysisView analysis={ANALYSIS} />
      </LanguageProvider>,
    );
    expect(screen.getByText("A one-year rental agreement in Lahore.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: /Risk Analysis/ }));
    const titles = screen.getAllByText(/Forfeiture of deposit|Low risk item/).map((e) => e.textContent);
    expect(titles).toEqual(["Forfeiture of deposit", "Low risk item"]);
    expect(screen.getByText("High")).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Forfeiture of deposit/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(screen.getByText("The security deposit shall be forfeited in full.")).toBeInTheDocument();
    expect(screen.getByText("Check against original")).toBeInTheDocument();
    expect(screen.getByText("Can the forfeiture be limited?")).toBeInTheDocument();
  });
});

describe("Urdu right-to-left display", () => {
  it("shows Urdu explanations with dir=rtl when Urdu is selected", async () => {
    render(
      <LanguageProvider initial="en">
        <AnalysisView analysis={ANALYSIS} />
      </LanguageProvider>,
    );
    expect(screen.getByText("A one-year rental agreement in Lahore.")).toHaveAttribute("dir", "ltr");
    // switch via the toggle
    const { LanguageToggle } = await import("@/components/language-toggle");
    const { unmount } = render(
      <LanguageProvider initial="ur">
        <LanguageToggle />
        <AnalysisView analysis={ANALYSIS} />
      </LanguageProvider>,
    );
    const urdu = screen.getByText("لاہور میں ایک سال کا کرایہ نامہ۔");
    expect(urdu).toHaveAttribute("dir", "rtl");
    expect(urdu).toHaveAttribute("lang", "ur");
    expect(urdu).toHaveClass("urdu");
    unmount();
  });

  it("the toggle switches language", async () => {
    const { LanguageToggle } = await import("@/components/language-toggle");
    const { BilingualText } = await import("@/components/bilingual-text");
    render(
      <LanguageProvider initial="en">
        <LanguageToggle />
        <BilingualText value={{ en: "Pay rent", ur: "کرایہ ادا کریں" }} />
      </LanguageProvider>,
    );
    expect(screen.getByText("Pay rent")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "اردو" }));
    expect(screen.getByText("کرایہ ادا کریں")).toHaveAttribute("dir", "rtl");
  });
});

describe("API error handling", () => {
  it("turns backend errors into readable messages", async () => {
    const err = await toApiError(json({ error: { code: "ai_not_configured", message: "The AI is not configured." } }, 503));
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe("ai_not_configured");
    expect(err.message).toBe("The AI is not configured.");
    const plain = await toApiError(new Response("oops", { status: 500 }));
    expect(plain.message).toBe("Request failed (500).");
  });

  it("explains when the backend is offline", async () => {
    mockFetch({});
    await expect(api.documents()).rejects.toMatchObject({ code: "offline" });
  });

  it("pages show the error and a retry button", async () => {
    const spy = mockFetch({ "/api/documents": () => json({ error: { code: "internal_error", message: "Something went wrong on the server." } }, 500) });
    render(<DocumentsPage />);
    expect(await screen.findByText("Something went wrong on the server.")).toBeInTheDocument();
    spy.mockImplementation(async () => json([]));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Try again/ })));
    await waitFor(() => expect(screen.getByText("Your document library is empty")).toBeInTheDocument());
  });
});

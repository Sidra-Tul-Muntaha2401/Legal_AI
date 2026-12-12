import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

vi.mock("next/navigation", () => ({
  usePathname: () => (globalThis as { __pathname?: string }).__pathname ?? "/dashboard",
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({}),
}));

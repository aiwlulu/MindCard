import React from "react";
import RootLayout from "./layout";

jest.mock("./globals.css", () => ({}));
jest.mock("next/font/local", () => () => ({ variable: "font-figtree-var" }));
jest.mock("./head", () => () => null);
jest.mock("@/components/ToastProvider", () => () => null);
jest.mock("@/components/Navigation", () => () => null);
jest.mock("@/lib/store/auth-context", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/lib/store/mindmap-context", () => ({
  MindmapProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));

describe("RootLayout", () => {
  it("declares smooth scroll behavior for Next.js route transitions", () => {
    const layout = RootLayout({
      children: <main>Content</main>,
    }) as React.ReactElement<{ "data-scroll-behavior"?: string }>;

    expect(layout.props["data-scroll-behavior"]).toBe("smooth");
  });

  it("exposes the self-hosted Figtree variable on the document", () => {
    const layout = RootLayout({
      children: <main>Content</main>,
    }) as React.ReactElement<{ className?: string }>;

    expect(layout.props.className).toBe("font-figtree-var");
  });
});

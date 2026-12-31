import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import ThemeToggle from "./ThemeToggle";
import { ThemeProvider } from "@/lib/store/theme-context";
import { PALETTE_STORAGE_KEY } from "@/lib/theme";

describe("ThemeToggle colors", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.palette = "neutral";
  });

  it("lists palettes in recommended order", async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change theme" })));

    const names = screen
      .getAllByRole("menuitem")
      .map((item) => item.getAttribute("aria-label"))
      .filter(Boolean);
    expect(names).toEqual([
      "Neutral colors",
      "Slate colors",
      "Stone colors",
      "Calm Blue colors",
      "Classic colors",
    ]);
    expect(screen.getByRole("menuitem", { name: "Neutral colors" })).toHaveClass("is-selected");
  });

  it("switches palettes and remembers the choice", async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change theme" })));
    await act(async () =>
      fireEvent.click(screen.getByRole("menuitem", { name: "Classic colors" }))
    );
    expect(document.documentElement.dataset.palette).toBe("classic");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("classic");

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change theme" })));
    expect(screen.getByRole("menuitem", { name: "Classic colors" })).toHaveClass("is-selected");

    await act(async () =>
      fireEvent.click(screen.getByRole("menuitem", { name: "Neutral colors" }))
    );
    expect(document.documentElement.dataset.palette).toBe("neutral");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBeNull();
  });
});

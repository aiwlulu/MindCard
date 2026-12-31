import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import ThemeToggle from "./ThemeToggle";
import { ThemeProvider } from "@/lib/store/theme-context";
import { PALETTE_STORAGE_KEY } from "@/lib/theme";

describe("ThemeToggle colors", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.palette = "calm";
  });

  it("switches between Calm Blue and Classic and remembers the choice", async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change theme" })));
    expect(screen.getByRole("menuitem", { name: "Calm Blue colors" })).toHaveClass("is-selected");

    await act(async () =>
      fireEvent.click(screen.getByRole("menuitem", { name: "Classic colors" }))
    );
    expect(document.documentElement.dataset.palette).toBe("classic");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("classic");

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change theme" })));
    expect(screen.getByRole("menuitem", { name: "Classic colors" })).toHaveClass("is-selected");

    await act(async () =>
      fireEvent.click(screen.getByRole("menuitem", { name: "Calm Blue colors" }))
    );
    expect(document.documentElement.dataset.palette).toBe("calm");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBeNull();
  });
});

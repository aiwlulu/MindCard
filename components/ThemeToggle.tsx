"use client";

import React from "react";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useTheme } from "@/lib/store/theme-context";
import type { PaletteName, ThemePreference } from "@/lib/theme";
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "./Icons";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof SunIcon }[] = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "System", Icon: MonitorIcon },
];

// Most recommended first; swatches preview each palette's first branch colours.
const PALETTES: { value: PaletteName; label: string; swatch: string[] }[] = [
  { value: "neutral", label: "Neutral", swatch: ["#2563eb", "#059669", "#7c3aed"] },
  { value: "slate", label: "Slate", swatch: ["#4f46e5", "#0284c7", "#0f766e"] },
  { value: "stone", label: "Stone", swatch: ["#0f766e", "#b45309", "#e11d48"] },
  { value: "calm", label: "Calm Blue", swatch: ["#509ee3", "#88bf4d", "#f9d45c"] },
  { value: "classic", label: "Classic", swatch: ["#4f5bd5", "#e35d73", "#2fa37a"] },
];

export default function ThemeToggle() {
  const { preference, theme, setPreference, palette, setPalette } = useTheme();
  const CurrentIcon = theme === "dark" ? MoonIcon : SunIcon;

  return (
    <Menu as="div" className="theme-toggle">
      <MenuButton
        className="icon-button"
        aria-label="Change theme"
        title="Theme"
      >
        <CurrentIcon size={18} />
      </MenuButton>
      <MenuItems anchor="bottom end" className="menu-panel theme-toggle-menu">
        <p className="menu-heading" aria-hidden="true">Appearance</p>
        {OPTIONS.map(({ value, label, Icon }) => (
          <MenuItem key={value}>
            <button
              type="button"
              className={`menu-item${preference === value ? " is-selected" : ""}`}
              onClick={() => setPreference(value)}
            >
              <Icon size={16} />
              <span>{label}</span>
              {preference === value ? (
                <CheckIcon size={14} className="menu-item-check" />
              ) : null}
            </button>
          </MenuItem>
        ))}
        <hr className="menu-divider" />
        <p className="menu-heading" aria-hidden="true">Colors</p>
        {PALETTES.map(({ value, label, swatch }) => (
          <MenuItem key={value}>
            <button
              type="button"
              aria-label={`${label} colors`}
              className={`menu-item${palette === value ? " is-selected" : ""}`}
              onClick={() => setPalette(value)}
            >
              <i className="palette-swatch" aria-hidden="true">
                {swatch.map((color) => (
                  <b key={color} style={{ background: color }} />
                ))}
              </i>
              <span>{label}</span>
              {palette === value ? (
                <CheckIcon size={14} className="menu-item-check" />
              ) : null}
            </button>
          </MenuItem>
        ))}
      </MenuItems>
    </Menu>
  );
}

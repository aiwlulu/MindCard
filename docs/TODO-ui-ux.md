# UI/UX follow-ups

Ideas noted during the 2026-11 theme and XMind-style redesign that were out of
scope for that change. Roughly ordered by expected impact.

## Editor

- [x] **Zoom to fit vs. 100%.** The readout shows the real on-screen scale;
      clicking it jumps to 100% and back to fit, and the Fit button always fits.
      Zoom steps are ratios and anchor on the cursor (2026-11-20).
- [ ] **Smooth zoom and pan.** Animate zoom/pan transitions (CSS transition on
      the transform group, disabled while dragging) so fit/centre feel like
      XMind rather than snapping.
- [ ] **Inline node editor sizing.** Measure text with a hidden canvas instead
      of the per-character estimate in `getEditingBoxSize` so CJK and long
      English lines never overflow the pill.
- [ ] **Minimap** in the bottom-left for maps wider than the pane.
- [ ] **Multiple map themes.** Neutral (default), Slate, Stone, Calm Blue
      (from Metabase's open-source palette) and Classic ship as a per-browser
      choice in the theme menu (2027-01-01). Still open: a per-map setting.
- [ ] **Left-growing / balanced layout** so large maps can grow on both sides
      of the root like XMind.
- [ ] **Topic notes and icons.** Optional note text and a small icon picker per
      node, surfaced in the floating toolbar.
- [ ] **Drag reparent feedback.** Show a ghost of the dragged subtree and a
      clearer insertion line colour in dark mode.
- [ ] **Touch gestures.** Pinch to zoom and two-finger pan on tablets.
      (Touch targets grew on coarse pointers on 2026-11-20: 44px zoom
      controls, 40px node toolbar and mode switch.)
- [ ] **Right-click on macOS.** Verify that the context menu opens on
      `mousedown`-driven `contextmenu` events; the pan gesture may suppress it.

## Library

- [ ] **Duplicate** ships as a card button (2027-01-01); rename stays in the
      editor (edit the root topic). Still open: bulk select for delete.
- [ ] **List view toggle** for people with many maps.

## Landing and auth

- [ ] **Animated preview.** Type the Markdown in `LandingPreview` and grow the
      map line by line (respect `prefers-reduced-motion`).
- [x] **Loading and error states** on the sign-in form: the button shows a
      busy label and failures appear inline (2026-11-20).

## Share page

- [ ] Theme toggle is in the header already; consider a "Open in MindCard"
      call to action for signed-out viewers.
- [ ] Deep-link to a focused branch via `?focus=<nodeId>`.

## Platform

- [ ] Replace the `react-icons` and `sweetalert2` dependencies: icons are now
      inline, and the confirm dialog could be a small Headless UI `Dialog`
      styled by the theme tokens.
- [x] Self-host Figtree through `next/font/local` (no network at build) so
      typography matches across operating systems (2027-01-01).
- [ ] Visual regression tests (Playwright screenshots of landing, library,
      editor in both themes) in CI.

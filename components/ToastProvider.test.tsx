import React from "react";
import { render, screen } from "@testing-library/react";
import { ToastContainer, toast } from "react-toastify";
import ToastProvider from "./ToastProvider";

jest.mock("react-toastify/dist/ReactToastify.css", () => ({}));

it("renders save confirmations and shortcut feedback without crashing", async () => {
  // Exercise the production runtime, which does not apply these legacy defaults.
  const container = ToastContainer as typeof ToastContainer & {
    defaultProps?: unknown;
  };
  const defaults = container.defaultProps;
  delete container.defaultProps;
  try {
    render(<ToastProvider />);

    toast("Saved successfully!");
    expect(await screen.findByText("Saved successfully!")).toBeVisible();

    toast.error("Please select a node first");
    expect(await screen.findByText("Please select a node first")).toBeVisible();
  } finally {
    container.defaultProps = defaults;
  }
});

// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";

afterEach(cleanup);
beforeEach(() => localStorage.clear());
describe("ProxiTrack workspace", () => {
  it("renders initial cases and filters search", async () => {
    render(<App />);
    expect(screen.getByText("A clearer view. A safer community.")).toBeTruthy();
    await userEvent.type(screen.getByLabelText("Search cases"), "phishing");
    expect(screen.getByText("Phishing campaign investigation")).toBeTruthy();
    expect(screen.queryByText("Suspicious SIM swap activity")).toBeNull();
  });
  it("creates a case and persists it locally", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "New case" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(
      within(dialog).getByLabelText("Case title"),
      "Test investigation",
    );
    await userEvent.type(
      within(dialog).getByLabelText("Description"),
      "A fictional report for testing",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Create case" }),
    );
    expect(screen.getByText("Test investigation")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("pt-cases-v1")!)).toHaveLength(7);
  });
  it("gates simulated location on consent and removes it on revocation", async () => {
    render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: /^Location sharing/ }),
    );
    const request = screen.getByRole("button", {
      name: "Request demo location",
    }) as HTMLButtonElement;
    expect(request.disabled).toBe(true);
    await userEvent.click(
      screen.getByRole("button", { name: "Simulate consent · demo only" }),
    );
    expect(request.disabled).toBe(false);
    await userEvent.click(request);
    expect(screen.getByText("SIMULATED RESULT")).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Revoke consent" }),
    );
    expect(request.disabled).toBe(true);
    expect(screen.queryByText("SIMULATED RESULT")).toBeNull();
  });
  it("blocks requests with expired consent", async () => {
    localStorage.setItem(
      "pt-subjects-v1",
      JSON.stringify([
        {
          id: "old",
          name: "Test Person",
          phone: "+256700000000",
          purpose: "Test",
          consent: "Approved",
          expires: Date.now() - 1000,
        },
      ]),
    );
    render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: /^Location sharing/ }),
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Request demo location",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(screen.getByText("Expired")).toBeTruthy();
  });
  it("runs a simulated fraud check without a phone number", async () => {
    render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: "Fraud dashboard" }),
    );
    await userEvent.click(
      screen.getAllByRole("button", { name: "Run verification" })[0],
    );
    await userEvent.type(
      screen.getByLabelText("Transaction reference"),
      "TX-DEMO-001",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Run demo check" }),
    );
    expect(screen.getByText("TX-DEMO-001")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("pt-checks-v1")!)).toHaveLength(1);
  });
  it("updates case status and records notes", async () => {
    render(<App />);
    await userEvent.click(screen.getByText("Suspicious SIM swap activity"));
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "Resolved" },
    });
    await userEvent.type(
      screen.getByPlaceholderText("Add an investigation note…"),
      "Review completed",
    );
    await userEvent.click(screen.getByRole("button", { name: "Add note" }));
    const saved = JSON.parse(localStorage.getItem("pt-cases-v1")!)[0];
    expect(saved.status).toBe("Resolved");
    expect(saved.notes).toContain("Review completed");
  });
});

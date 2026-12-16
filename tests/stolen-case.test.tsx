// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, it, expect } from "vitest";
import {
  render,
  screen,
  cleanup,
  within,
  fireEvent,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";
import { STOLEN_HANDSET_CATEGORY } from "../src/recovery";
afterEach(cleanup);
beforeEach(() => localStorage.clear());
async function newStolen() {
  render(<App />);
  await userEvent.click(screen.getByRole("button", { name: "New case" }));
  const dialog = screen.getByRole("dialog");
  await userEvent.type(
    within(dialog).getByLabelText("Case title"),
    "Reported stolen handset",
  );
  await userEvent.selectOptions(
    within(dialog).getByLabelText("Category"),
    STOLEN_HANDSET_CATEGORY,
  );
  await userEvent.type(
    within(dialog).getByLabelText("Description"),
    "Fictional recovery test",
  );
  return dialog;
}
async function fillRecovery(dialog: HTMLElement, imei = "490154203237518") {
  await userEvent.type(within(dialog).getByLabelText("Reported IMEI(s)"), imei);
  fireEvent.change(within(dialog).getByLabelText("Loss / theft time (UTC)"), {
    target: { value: "2026-12-12T10:00" },
  });
  await userEvent.type(
    within(dialog).getByLabelText("Ownership / authority reference"),
    "TRAINING-OWNER-1",
  );
  await userEvent.click(within(dialog).getByRole("checkbox"));
}
it("registers a stolen handset case with a linked worksheet in both case details and device recovery", async () => {
  const dialog = await newStolen();
  await fillRecovery(dialog);
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Create case" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("Stolen handset · IMEI / SIM recovery")).toBeTruthy();
  expect(screen.getByText("Your evidence trail starts here")).toBeTruthy();
  const saved = JSON.parse(localStorage.getItem("pt-cases-v1")!)[0];
  expect(saved.category).toBe(STOLEN_HANDSET_CATEGORY);
  expect(saved.recovery).toEqual({
    imeis: ["490154203237518"],
    lostAt: "2026-12-12T10:00Z",
    authority: "TRAINING-OWNER-1",
  });
  expect(screen.queryByText("FICTIONAL TRAINING EXAMPLE")).toBeNull();
  await userEvent.click(
    screen.getByRole("button", { name: "Device recovery" }),
  );
  await userEvent.selectOptions(
    screen.getByLabelText("Recovery file"),
    `case-recovery-${saved.id}`,
  );
  expect(screen.getByText("Your evidence trail starts here")).toBeTruthy();
  cleanup();
  render(<App />);
  await userEvent.click(
    screen.getByRole("button", { name: "Device recovery" }),
  );
  await userEvent.selectOptions(
    screen.getByLabelText("Recovery file"),
    `case-recovery-${saved.id}`,
  );
  expect(screen.getByText("TRAINING-OWNER-1")).toBeTruthy();
});
it("rejects invalid IMEIs before creating either a case or worksheet", async () => {
  const dialog = await newStolen();
  await fillRecovery(dialog, "490154203237519");
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Create case" }),
  );
  expect(screen.getByRole("alert").textContent).toContain(
    "valid 15-digit IMEIs",
  );
  expect(localStorage.getItem("pt-cases-v1")).toBeNull();
  expect(localStorage.getItem("pt-recovery-v1")).toBeNull();
});
it("does not retain recovery fields when switching to an ordinary category", async () => {
  const dialog = await newStolen();
  await fillRecovery(dialog);
  await userEvent.selectOptions(
    within(dialog).getByLabelText("Category"),
    "Phishing",
  );
  expect(within(dialog).queryByLabelText("Reported IMEI(s)")).toBeNull();
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Create case" }),
  );
  expect(
    JSON.parse(localStorage.getItem("pt-cases-v1")!)[0].recovery,
  ).toBeUndefined();
});

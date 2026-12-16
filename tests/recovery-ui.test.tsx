// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, it, expect } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Recovery from "../src/Recovery";
afterEach(cleanup);
beforeEach(() => localStorage.clear());
const cases = [{ id: "CASE-1", title: "Test case" }];
it("shows a colored evidence trail and switches to connection illustrations", async () => {
  render(<Recovery cases={cases} />);
  expect(screen.getByText("Device & SIM evidence trail")).toBeTruthy();
  expect(screen.getByText("SIM also observed in another handset")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Connections" }));
  expect(screen.getAllByText("OBSERVATION 1")).toHaveLength(1);
  await userEvent.selectOptions(
    screen.getByLabelText("Filter recovery observations"),
    "Unverified only",
  );
  expect(screen.queryByText("OBSERVATION 2")).toBeNull();
  expect(screen.getByText("Unverified observation")).toBeTruthy();
});
it("appends an observation with provenance and persists it", async () => {
  render(<Recovery cases={cases} />);
  await userEvent.click(
    screen.getByRole("button", { name: "Add observation" }),
  );
  await userEvent.type(
    screen.getByLabelText("Observed at (UTC)"),
    "2026-12-16T09:00",
  );
  await userEvent.type(
    screen.getByLabelText("Observed handset IMEI"),
    "490154203237518",
  );
  await userEvent.type(
    screen.getByLabelText("Pseudonymous SIM reference"),
    "SIM-TEST",
  );
  await userEvent.type(
    screen.getByLabelText("Source / evidence reference"),
    "TEST-SOURCE",
  );
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(
    screen.getByRole("button", { name: "Append observation" }),
  );
  const saved = JSON.parse(localStorage.getItem("pt-recovery-v1")!);
  expect(saved[0].records).toHaveLength(6);
  expect(saved[0].records[5].source).toBe("TEST-SOURCE");
  expect(saved[0].records[5].confidence).toBe("Unverified");
  expect(screen.getByText("Selected evidence · SIM-TEST")).toBeTruthy();
});

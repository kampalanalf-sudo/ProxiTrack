import { describe, it, expect } from "vitest";
import {
  analyzeRecovery,
  validImei,
  validateRecord,
  sampleRecovery,
  maskImei,
  type RecoveryFile,
  type RecoveryRecord,
} from "../src/recovery";
const record = (patch: Partial<RecoveryRecord> = {}): RecoveryRecord => ({
  id: "x",
  at: "2026-12-15T10:00:00Z",
  imei: sampleRecovery.imeis[0],
  sim: "SIM-X",
  source: "TEST-1",
  confidence: "Documented",
  note: "Test only",
  recordedAt: "2026-12-16T08:00:00Z",
  ...patch,
});
describe("Recovery evidence correlation", () => {
  it("validates IMEI length, digits, check digit and rejects repeated placeholders", () => {
    expect(validImei("490154203237518")).toBe(true);
    expect(validImei("356938035643809")).toBe(true);
    for (const invalid of [
      "490154203237519",
      "000000000000000",
      "49015420323751",
      "49015420323751A",
    ])
      expect(validImei(invalid)).toBe(false);
    expect(maskImei("490154203237518")).toBe("•••••••••••7518");
  });
  it("finds direct changes, other handset association, and unverified evidence separately", () => {
    const rows = analyzeRecovery(sampleRecovery);
    expect(rows.map((r) => r.kind)).toEqual([
      "baseline",
      "sim-change",
      "associated-device",
      "unverified",
      "sim-change",
    ]);
    expect(rows[4].previousSim).toBe("SIM-B");
  });
  it("sorts out-of-order intake by observation time", () => {
    expect(
      analyzeRecovery({
        ...sampleRecovery,
        records: [...sampleRecovery.records].reverse(),
      }).map((r) => r.id),
    ).toEqual(["r1", "r2", "r3", "r4", "r5"]);
  });
  it("does not recursively trace SIMs seen only on an associated handset", () => {
    const file = {
      ...sampleRecovery,
      records: [
        ...sampleRecovery.records,
        record({ id: "a", imei: "356938035643809", sim: "SIM-Z" }),
        record({
          id: "b",
          imei: "123456789012347",
          sim: "SIM-Z",
          at: "2026-12-15T11:00:00Z",
        }),
      ],
    };
    expect(analyzeRecovery(file).find((r) => r.id === "b")?.kind).toBe(
      "unlinked",
    );
  });
  it("does not seed associations from unverified observations", () => {
    const file = {
      ...sampleRecovery,
      records: [
        record({ confidence: "Unverified", sim: "SIM-Z" }),
        record({ id: "other", imei: "356938035643809", sim: "SIM-Z" }),
      ],
    };
    expect(analyzeRecovery(file)[0].kind).toBe("unlinked");
    expect(analyzeRecovery(file).find((r) => r.id === "other")?.kind).toBe(
      "unlinked",
    );
  });
  it("supports dual-IMEI registrations without treating the second slot as another handset", () => {
    const file: RecoveryFile = {
      ...sampleRecovery,
      imeis: [...sampleRecovery.imeis, "356938035643809"],
    };
    expect(analyzeRecovery(file).find((r) => r.id === "r3")?.direct).toBe(true);
    expect(
      analyzeRecovery(file).filter((r) => r.kind === "associated-device"),
    ).toHaveLength(0);
  });
  it("does not count concurrent SIM observations as a sequential SIM change", () => {
    const file = {
      ...sampleRecovery,
      records: [
        record({ id: "a", sim: "SIM-A" }),
        record({ id: "b", sim: "SIM-B" }),
      ],
    };
    expect(analyzeRecovery(file).every((r) => r.kind === "ambiguous")).toBe(
      true,
    );
  });
  it("requires source provenance and pseudonymous SIM references", () => {
    expect(validateRecord(record())).toBeNull();
    expect(validateRecord(record({ source: "" }))).toContain("source");
    expect(validateRecord(record({ sim: "+256700000001" }))).toContain(
      "pseudonymous",
    );
    expect(validateRecord(record({ at: "2099-01-01T00:00:00Z" }))).toContain(
      "future",
    );
  });
});

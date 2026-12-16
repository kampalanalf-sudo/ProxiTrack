export const STOLEN_HANDSET_CATEGORY = "Stolen handset tracking";
export type RecoveryRegistration = {
  imeis: string[];
  lostAt: string;
  authority: string;
};
export type RecoveryCase = {
  id: string;
  title: string;
  recovery?: RecoveryRegistration;
};
// Derive the initial worksheet from the case: one persisted intake, no second write to lose.
export function caseRecoveryFile(c: RecoveryCase): RecoveryFile | null {
  return c.recovery
    ? {
        id: `case-recovery-${c.id}`,
        title: c.title,
        caseId: c.id,
        ...c.recovery,
        records: [],
        demo: false,
      }
    : null;
}
export type RecoveryRecord = {
  id: string;
  at: string;
  imei: string;
  sim: string;
  source: string;
  confidence: "Documented" | "Unverified";
  note: string;
  recordedAt: string;
};
export type RecoveryFile = {
  id: string;
  title: string;
  caseId: string;
  imeis: string[];
  lostAt: string;
  authority: string;
  records: RecoveryRecord[];
  demo: boolean;
};
export function validImei(value: string): boolean {
  if (!/^\d{15}$/.test(value) || /^(\d)\1+$/.test(value)) return false;
  return (
    [...value].reduce((sum, c, i) => {
      let n = Number(c);
      if (i % 2 === 1) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      return sum + n;
    }, 0) %
      10 ===
    0
  );
}
export const maskImei = (s: string) => `•••••••••••${s.slice(-4)}`;
export function analyzeRecovery(file: RecoveryFile) {
  const rows = [...file.records].sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id),
  );
  // Only direct evidence from the reported device seeds associations. Never recursively expand a network.
  const postLoss = (r: RecoveryRecord) =>
    Date.parse(r.at) >= Date.parse(file.lostAt);
  const onDevice = (r: RecoveryRecord) => file.imeis.includes(r.imei);
  const observedSims = new Set(
    rows
      .filter(
        (r) => postLoss(r) && onDevice(r) && r.confidence === "Documented",
      )
      .map((r) => r.sim),
  );
  const previousByDevice = new Map<string, RecoveryRecord>();
  return rows.map((r) => {
    const previous = previousByDevice.get(r.imei);
    const after = postLoss(r);
    const direct = onDevice(r);
    const related = !direct && after && observedSims.has(r.sim);
    const simultaneous =
      rows.some(
        (other) =>
          other.id !== r.id &&
          other.imei === r.imei &&
          Date.parse(other.at) === Date.parse(r.at) &&
          other.sim !== r.sim &&
          other.confidence === "Documented",
      ) && r.confidence === "Documented";
    const change =
      direct &&
      after &&
      !!previous &&
      Date.parse(previous.at) < Date.parse(r.at) &&
      previous.sim !== r.sim &&
      previous.confidence === "Documented" &&
      r.confidence === "Documented" &&
      !simultaneous;
    if (simultaneous) previousByDevice.delete(r.imei);
    else if (r.confidence === "Documented") previousByDevice.set(r.imei, r);
    const kind = !after
      ? "baseline"
      : r.confidence === "Unverified"
        ? "unverified"
        : simultaneous
          ? "ambiguous"
          : change
            ? "sim-change"
            : direct
              ? "device-match"
              : related
                ? "associated-device"
                : "unlinked";
    const label = {
      baseline: "Pre-loss observation",
      unverified: "Unverified observation",
      "sim-change": "Different SIM observed",
      "device-match": "Reported IMEI match",
      "associated-device": "SIM also observed in another handset",
      ambiguous: "Concurrent SIM observations — review required",
      unlinked: "No direct association",
    }[kind];
    return {
      ...r,
      kind,
      label,
      direct,
      related,
      previousSim: change ? previous!.sim : undefined,
    };
  });
}
export function validateRecord(
  record: Omit<RecoveryRecord, "id" | "recordedAt">,
): string | null {
  if (!validImei(record.imei))
    return "Enter a valid 15-digit IMEI, including its check digit.";
  if (!Number.isFinite(Date.parse(record.at)))
    return "Enter a valid observation date and time.";
  if (Date.parse(record.at) > Date.now())
    return "An evidence observation cannot be in the future.";
  if (!/^[a-zA-Z0-9_-]{2,40}$/.test(record.sim))
    return "Use a pseudonymous SIM reference (2–40 letters, numbers, dashes or underscores).";
  if (!record.source.trim()) return "An evidence source reference is required.";
  return null;
}
export const sampleRecovery: RecoveryFile = {
  id: "recovery-demo",
  title: "Reported lost handset · training example",
  caseId: "CSU-2026-0048",
  imeis: ["490154203237518"],
  lostAt: "2026-12-12T10:00:00Z",
  authority: "Fictional training file — no actual subscriber records",
  demo: true,
  records: [
    {
      id: "r1",
      at: "2026-12-12T08:15:00Z",
      imei: "490154203237518",
      sim: "SIM-A",
      source: "TRAINING-001 · owner baseline",
      confidence: "Documented",
      note: "Original SIM and handset association before the reported loss.",
      recordedAt: "2026-12-16T08:00:00Z",
    },
    {
      id: "r2",
      at: "2026-12-12T14:20:00Z",
      imei: "490154203237518",
      sim: "SIM-B",
      source: "TRAINING-002 · fictional observation",
      confidence: "Documented",
      note: "A different SIM reference is recorded against the reported IMEI.",
      recordedAt: "2026-12-16T08:01:00Z",
    },
    {
      id: "r3",
      at: "2026-12-13T09:45:00Z",
      imei: "356938035643809",
      sim: "SIM-B",
      source: "TRAINING-003 · fictional observation",
      confidence: "Documented",
      note: "Same SIM reference, different handset. Association only; not proof of identity or possession.",
      recordedAt: "2026-12-16T08:02:00Z",
    },
    {
      id: "r4",
      at: "2026-12-14T11:30:00Z",
      imei: "490154203237518",
      sim: "SIM-C",
      source: "TRAINING-004 · uncorroborated report",
      confidence: "Unverified",
      note: "Requires corroboration. Excluded from confirmed SIM-change counts.",
      recordedAt: "2026-12-16T08:03:00Z",
    },
    {
      id: "r5",
      at: "2026-12-15T16:10:00Z",
      imei: "490154203237518",
      sim: "SIM-D",
      source: "TRAINING-005 · fictional observation",
      confidence: "Documented",
      note: "Another different SIM is recorded against the same IMEI.",
      recordedAt: "2026-12-16T08:04:00Z",
    },
  ],
};

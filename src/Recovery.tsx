import React, { useState } from "react";
import {
  Smartphone,
  CreditCard,
  ShieldCheck,
  Plus,
  ArrowRight,
  Link2,
  AlertTriangle,
  Download,
  X,
  FileText,
  EyeOff,
} from "lucide-react";
import {
  analyzeRecovery,
  caseRecoveryFile,
  type RecoveryCase,
  maskImei,
  sampleRecovery,
  validImei,
  validateRecord,
  type RecoveryFile,
  type RecoveryRecord,
} from "./recovery";
import "./recovery.css";
const date = (v: string) =>
  new Date(v).toLocaleString("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " UTC";
export default function Recovery({
  cases,
  caseId,
}: {
  cases: RecoveryCase[];
  caseId?: string;
}) {
  const [storedFiles, setFiles] = useState<RecoveryFile[]>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("pt-recovery-v1") || "null") ?? [
          sampleRecovery,
        ]
      );
    } catch {
      return [sampleRecovery];
    }
  });
  const caseFiles = cases
    .map(caseRecoveryFile)
    .filter((f): f is RecoveryFile => f !== null);
  const files = [
    ...storedFiles,
    ...caseFiles.filter((f) => !storedFiles.some((saved) => saved.id === f.id)),
  ];
  const availableFiles = caseId
    ? files.filter((f) => f.caseId === caseId)
    : files;
  const [fileId, setFileId] = useState(availableFiles[0]?.id || "");
  const [form, setForm] = useState<"file" | "record" | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState("Trail");
  const [filter, setFilter] = useState("All observations");
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const file = availableFiles.find((f) => f.id === fileId);
  const rows = file ? analyzeRecovery(file) : [];
  const visible = rows.filter(
    (r) =>
      filter === "All observations" ||
      (filter === "Reported device only"
        ? r.direct
        : r.confidence === "Unverified"),
  );
  const chosen = rows.find((r) => r.id === selected);
  const persist = (next: RecoveryFile[]) => {
    try {
      localStorage.setItem("pt-recovery-v1", JSON.stringify(next));
      setFiles(next);
      return true;
    } catch {
      setError(
        "Browser storage is unavailable or full. No changes were saved.",
      );
      return false;
    }
  };
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const d = new FormData(e.currentTarget);
    const get = (k: string) => String(d.get(k) || "").trim();
    if (!d.get("authorized")) {
      setError("Confirm your authority to use these records.");
      return;
    }
    if (form === "file") {
      const imeis = get("imeis")
        .split(/[\s,]+/)
        .filter(Boolean);
      if (
        imeis.length < 1 ||
        imeis.length > 2 ||
        !imeis.every(validImei) ||
        new Set(imeis).size !== imeis.length
      ) {
        setError(
          "Provide one or two distinct valid 15-digit IMEIs (dual-SIM handsets may have two).",
        );
        return;
      }
      const lostAt = get("lostAt") + "Z";
      if (
        !Number.isFinite(Date.parse(lostAt)) ||
        Date.parse(lostAt) > Date.now()
      ) {
        setError("The loss date must be valid and not in the future.");
        return;
      }
      const next: RecoveryFile = {
        id: crypto.randomUUID(),
        title: get("title"),
        caseId: get("caseId"),
        imeis,
        lostAt,
        authority: get("authority"),
        demo: false,
        records: [],
      };
      if (persist([...files, next])) {
        setFileId(next.id);
        setForm(null);
        setSelected(null);
        setMessage(
          "Recovery file created locally. No external service was contacted.",
        );
      }
    } else if (file) {
      const record: Omit<RecoveryRecord, "id" | "recordedAt"> = {
        at: get("at") + "Z",
        imei: get("imei"),
        sim: get("sim").toUpperCase(),
        source: get("source"),
        confidence: get("confidence") as RecoveryRecord["confidence"],
        note: get("note"),
      };
      const invalid = validateRecord(record);
      if (invalid) {
        setError(invalid);
        return;
      }
      if (
        file.records.some(
          (r) =>
            r.at === record.at &&
            r.imei === record.imei &&
            r.sim === record.sim,
        )
      ) {
        setError(
          "This IMEI / SIM observation at that timestamp is already recorded.",
        );
        return;
      }
      const id = crypto.randomUUID();
      const next = files.map((f) =>
        f.id === fileId
          ? {
              ...f,
              records: [
                ...f.records,
                { ...record, id, recordedAt: new Date().toISOString() },
              ],
            }
          : f,
      );
      if (persist(next)) {
        setForm(null);
        setSelected(id);
        setMessage(
          "Observation appended. Association signals recalculated from supplied records.",
        );
      }
    }
  }
  function download() {
    if (!file) return;
    const devices = [...new Set([...file.imeis, ...rows.map((r) => r.imei)])];
    const data = {
      ...file,
      imeis: file.imeis.map(
        (i) => `Device ${devices.indexOf(i) + 1} (${maskImei(i)})`,
      ),
      records: rows.map((r) => ({
        ...r,
        imei: `Device ${devices.indexOf(r.imei) + 1} (${maskImei(r.imei)})`,
      })),
      exportedAt: new Date().toISOString(),
      warning:
        "Local evidence worksheet, not a carrier-verified or tamper-evident audit. IMEIs masked; free-text references may contain sensitive information.",
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `recovery-${file.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage(
      "Worksheet exported with masked IMEIs. Review free-text fields before sharing.",
    );
  }
  return (
    <div className="recovery">
      <div className="notice">
        <ShieldCheck size={23} />
        <div>
          <strong>Evidence-led recovery. No live tracking.</strong>
          <p>
            Correlate authorized observations with the reported device. No
            subscriber lookup, location access, or carrier queries. An IMEI
            match or shared SIM does not establish who holds a phone.
          </p>
        </div>
      </div>
      <div className="recovery-toolbar">
        <label>
          Recovery file
          <select
            value={fileId}
            onChange={(e) => {
              setFileId(e.target.value);
              setSelected(null);
              setFilter("All observations");
              setForm(null);
              setError("");
              setMessage("");
            }}
          >
            {availableFiles.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
                {f.demo ? " · Demo" : ""}
              </option>
            ))}
          </select>
        </label>
        <div>
          <button
            className="secondary"
            onClick={() => {
              setForm("file");
              setError("");
            }}
          >
            <Plus size={15} />
            New recovery file
          </button>
          <button
            className="primary"
            disabled={!file}
            onClick={() => {
              setForm("record");
              setError("");
            }}
          >
            <Plus size={15} />
            Add observation
          </button>
        </div>
      </div>
      {message && (
        <div className="recovery-message" role="status">
          {message}
          <button
            aria-label="Dismiss recovery message"
            onClick={() => setMessage("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {form && (
        <section className="panel detail recovery-form">
          <div className="panel-heading">
            <h2>
              {form === "file"
                ? "Register reported device"
                : "Append evidence observation"}
            </h2>
            <button
              aria-label="Close recovery form"
              onClick={() => {
                setForm(null);
                setError("");
              }}
            >
              <X size={18} />
            </button>
          </div>
          <p className="muted">
            Local worksheet only. Use fictional data in this prototype. All
            observation times are entered in UTC.
          </p>
          <form onSubmit={submit}>
            {form === "file" ? (
              <>
                <div className="form-row">
                  <label>
                    Recovery title
                    <input name="title" required maxLength={120} />
                  </label>
                  <label>
                    Linked case
                    <select name="caseId" required>
                      {cases.map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.id} · {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="form-row">
                  <label>
                    Reported IMEI(s)
                    <input
                      name="imeis"
                      required
                      placeholder="15 digits; separate dual IMEIs with a comma"
                      maxLength={40}
                    />
                  </label>
                  <label>
                    Loss reported at (UTC)
                    <input type="datetime-local" name="lostAt" required />
                  </label>
                </div>
                <label>
                  Authority / ownership evidence reference
                  <input
                    name="authority"
                    required
                    maxLength={250}
                    placeholder="e.g. owner-submitted receipt reference and case authorization"
                  />
                </label>
              </>
            ) : (
              <>
                <div className="form-row">
                  <label>
                    Observed at (UTC)
                    <input type="datetime-local" name="at" required />
                  </label>
                  <label>
                    Observed handset IMEI
                    <input
                      name="imei"
                      inputMode="numeric"
                      required
                      pattern="[0-9]{15}"
                      maxLength={15}
                      placeholder="15-digit IMEI"
                    />
                  </label>
                  <label>
                    Pseudonymous SIM reference
                    <input
                      name="sim"
                      required
                      maxLength={40}
                      placeholder="e.g. SIM-B (not a phone number)"
                    />
                  </label>
                </div>
                <div className="form-row">
                  <label>
                    Source / evidence reference
                    <input
                      name="source"
                      required
                      maxLength={250}
                      placeholder="Document ID and provenance"
                    />
                  </label>
                  <label>
                    Evidence classification
                    <select name="confidence">
                      <option>Unverified</option>
                      <option>Documented</option>
                    </select>
                  </label>
                </div>
                <label>
                  Observation note
                  <textarea
                    name="note"
                    maxLength={1500}
                    placeholder="Record the observation, not assumptions about ownership."
                  />
                </label>
                <p className="muted">
                  “Documented” is your classification of supplied evidence, not
                  independent verification by ProxiTrack. Reuse a SIM reference
                  only when the source identifies the same SIM; a phone number
                  alone may be reassigned.
                </p>
              </>
            )}
            <label className="recovery-consent">
              <input type="checkbox" name="authorized" required />I am
              authorized to use these records for this recovery case; this demo
              contains no real personal data.
            </label>
            {error && (
              <p role="alert" className="recovery-error">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setForm(null)}
              >
                Cancel
              </button>
              <button type="submit" className="primary">
                {form === "file"
                  ? "Create recovery file"
                  : "Append observation"}
                <ArrowRight size={14} />
              </button>
            </div>
          </form>
        </section>
      )}
      {file && (
        <>
          <section className="panel recovery-summary">
            <div className="panel-heading">
              <div>
                <span className="sandbox">
                  {file.demo
                    ? "FICTIONAL TRAINING EXAMPLE"
                    : "LOCAL EVIDENCE WORKSHEET"}
                </span>
                <h2>{file.title}</h2>
                <p>
                  {file.caseId} · Loss reported {date(file.lostAt)}
                </p>
              </div>
              <button className="secondary" onClick={download}>
                <Download size={14} />
                Export worksheet
              </button>
            </div>
            <div className="device-summary">
              <span className="device-illustration">
                <Smartphone size={31} />
                <ShieldCheck size={16} />
              </span>
              <div>
                <strong>Reported device</strong>
                <p>
                  {file.imeis.map(maskImei).join(" / ")} <EyeOff size={12} />
                </p>
              </div>
              <div className="recovery-authority">
                <strong>Authority reference</strong>
                <p>{file.authority}</p>
              </div>
            </div>
          </section>
          <div className="recovery-stats">
            {[
              [
                Smartphone,
                "IMEI matches",
                rows.filter(
                  (r) =>
                    r.direct &&
                    r.kind !== "baseline" &&
                    r.confidence === "Documented",
                ).length,
                "Exact identifier matches, after loss",
              ],
              [
                CreditCard,
                "SIM changes",
                rows.filter((r) => r.kind === "sim-change").length,
                "Different SIMs in consecutive documented records",
              ],
              [
                Link2,
                "Associated handsets",
                new Set(
                  rows
                    .filter((r) => r.kind === "associated-device")
                    .map((r) => r.imei),
                ).size,
                "Same SIM reference, another IMEI",
              ],
              [
                AlertTriangle,
                "Needs corroboration",
                rows.filter(
                  (r) =>
                    r.confidence === "Unverified" || r.kind === "ambiguous",
                ).length,
                "Unverified or concurrent observations",
              ],
            ].map(([Icon, title, value, sub]: any, i) => (
              <section className={"panel recovery-stat tone-" + i} key={title}>
                <span>
                  <Icon size={19} />
                  {title}
                </span>
                <strong>{value}</strong>
                <small>{sub}</small>
              </section>
            ))}
          </div>
          <section className="panel">
            <div className="panel-heading recovery-viz-heading">
              <div>
                <h2>Device & SIM evidence trail</h2>
                <p>Chronological observations, not a movement history</p>
              </div>
              <div className="tabs">
                {["Trail", "Connections"].map((v) => (
                  <button
                    className={view === v ? "selected" : ""}
                    key={v}
                    onClick={() => setView(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div className="recovery-legend">
              <span className="device-match">● Reported IMEI</span>
              <span className="sim-change">● SIM change</span>
              <span className="associated-device">
                ● Other handset association
              </span>
              <span className="unverified">◇ Unverified</span>
              <label className="recovery-filter">
                Show
                <select
                  aria-label="Filter recovery observations"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {[
                    "All observations",
                    "Reported device only",
                    "Unverified only",
                  ].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            </div>
            {rows.length === 0 ? (
              <div className="empty">
                <Smartphone size={34} />
                <h3>Your evidence trail starts here</h3>
                <p>
                  Add an authorized observation to compare an IMEI and
                  pseudonymous SIM reference.
                </p>
              </div>
            ) : visible.length === 0 ? (
              <div className="empty">No observations match this filter.</div>
            ) : view === "Trail" ? (
              <ol className="recovery-timeline">
                {visible.map((r, i) => (
                  <React.Fragment key={r.id}>
                    {Date.parse(r.at) >= Date.parse(file.lostAt) &&
                      (i === 0 ||
                        Date.parse(visible[i - 1].at) <
                          Date.parse(file.lostAt)) && (
                        <li className="loss-marker">
                          <span />
                          <strong>Reported loss / theft</strong>
                          <time>{date(file.lostAt)}</time>
                        </li>
                      )}
                    <li className={"recovery-event " + r.kind}>
                      <span className="event-icon">
                        {r.kind === "associated-device" ? (
                          <Link2 size={17} />
                        ) : r.confidence === "Unverified" ||
                          r.kind === "ambiguous" ? (
                          <AlertTriangle size={17} />
                        ) : r.kind === "sim-change" ? (
                          <CreditCard size={17} />
                        ) : (
                          <Smartphone size={17} />
                        )}
                      </span>
                      <button
                        className={
                          "event-content " +
                          (selected === r.id ? "event-selected" : "")
                        }
                        onClick={() => setSelected(r.id)}
                      >
                        <div className="event-top">
                          <span>{r.label}</span>
                          <time>{date(r.at)}</time>
                        </div>
                        <strong>
                          {r.direct ? "Reported handset" : "Other handset"}{" "}
                          <span className="imei-inline">
                            {maskImei(r.imei)}
                          </span>
                        </strong>
                        <div className="sim-flow">
                          {r.previousSim && (
                            <>
                              <span>{r.previousSim}</span>
                              <ArrowRight size={13} />
                            </>
                          )}
                          <CreditCard size={14} />
                          <span>{r.sim}</span>
                          <span className="evidence-level">{r.confidence}</span>
                        </div>
                        <small>
                          <FileText size={12} />
                          {r.source}
                        </small>
                        <p>{r.note}</p>
                      </button>
                    </li>
                  </React.Fragment>
                ))}
              </ol>
            ) : (
              <div className="connection-scroll">
                <div className="connection-flow">
                  {visible.map((r, i) => (
                    <React.Fragment key={r.id}>
                      {i > 0 && (
                        <div className="connection-arrow">
                          <ArrowRight size={22} />
                          <small>next record</small>
                        </div>
                      )}
                      <button
                        className={
                          "connection-node " +
                          r.kind +
                          (selected === r.id ? " event-selected" : "")
                        }
                        onClick={() => setSelected(r.id)}
                      >
                        <span className="connection-step">
                          OBSERVATION {i + 1}
                        </span>
                        <Smartphone size={36} />
                        <strong>
                          {r.direct ? "Reported handset" : "Other handset"}
                        </strong>
                        <span>{maskImei(r.imei)}</span>
                        <span className="sim-chip">
                          <CreditCard size={15} />
                          {r.sim}
                        </span>
                        <small>{date(r.at)}</small>
                        <span className="connection-label">{r.label}</span>
                      </button>
                    </React.Fragment>
                  ))}
                </div>
                <p className="connection-caution">
                  Arrows show record order only, not physical movement or
                  transfer. Only direct SIM associations with the reported IMEI
                  are considered; no recursive subscriber-network tracing.
                </p>
              </div>
            )}
          </section>
          {chosen && (
            <section className="panel detail recovery-inspector">
              <div className="panel-heading">
                <h2>Selected evidence · {chosen.sim}</h2>
                <button
                  aria-label="Close evidence detail"
                  onClick={() => setSelected(null)}
                >
                  <X size={17} />
                </button>
              </div>
              <div className="inspector-grid">
                <div>
                  <span>OBSERVED</span>
                  <p>{date(chosen.at)}</p>
                </div>
                <div>
                  <span>RECORDED LOCALLY</span>
                  <p>{date(chosen.recordedAt)}</p>
                </div>
                <div>
                  <span>SOURCE REFERENCE</span>
                  <p>{chosen.source}</p>
                </div>
                <div>
                  <span>CLASSIFICATION</span>
                  <p>
                    {chosen.confidence} · {chosen.label}
                  </p>
                </div>
              </div>
              <p>{chosen.note || "No additional note supplied."}</p>
              <small>
                Recorded by demo operator Sarah Namusoke (not authenticated).
                Observation records are append-only in this interface, but
                browser storage is editable and not tamper-evident.
              </small>
            </section>
          )}
          <div className="recovery-limit">
            <AlertTriangle size={18} />
            <p>
              <strong>Interpretation matters.</strong> A changed SIM reference
              is not necessarily a carrier SIM-swap event. Dual-SIM slots,
              recycled SIM references, incorrect records, and cloned or modified
              IMEIs can create misleading links. IMEI format checks do not
              establish authenticity. Corroborate with authorized source records
              before any action.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

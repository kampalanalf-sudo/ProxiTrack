import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  LayoutDashboard,
  FolderOpen,
  MapPin,
  Activity,
  Settings,
  ChevronDown,
  Plus,
  Search,
  ArrowUpRight,
  ArrowRight,
  Bell,
  CircleHelp,
  X,
  MoreHorizontal,
  Check,
  Clock3,
  FileText,
  Download,
  LockKeyhole,
  Users,
  ChevronRight,
  ExternalLink,
  Smartphone,
} from "lucide-react";
import "./styles.css";
import Recovery from "./Recovery";
import {
  STOLEN_HANDSET_CATEGORY,
  validImei,
  maskImei,
  type RecoveryRegistration,
} from "./recovery";

type Case = {
  recovery?: RecoveryRegistration;
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  assignee: string;
  date: string;
  description: string;
  notes: string[];
  evidence: { label: string; url: string; time: string }[];
};
type Subject = {
  id: string;
  name: string;
  phone: string;
  purpose: string;
  consent: "Pending" | "Approved" | "Revoked";
  expires: number;
  result?: string;
};
const initialCases: Case[] = [
  {
    id: "CSU-2026-0048",
    title: "Suspicious SIM swap activity",
    category: "SIM swap",
    priority: "High",
    status: "In progress",
    assignee: "Sarah Namusoke",
    date: "2026-12-16",
    description:
      "Review a cluster of suspicious SIM swap alerts reported by the security operations team. All records in this workspace are fictional examples.",
    notes: ["Initial triage completed. Awaiting supporting documentation."],
    evidence: [],
  },
  {
    id: "CSU-2026-0047",
    title: "Mobile money transaction dispute",
    category: "Financial fraud",
    priority: "Critical",
    status: "Open",
    assignee: "David Okello",
    date: "2026-12-16",
    description: "Investigate a reported mobile money transaction dispute.",
    notes: [],
    evidence: [],
  },
  {
    id: "CSU-2026-0046",
    title: "Phishing campaign investigation",
    category: "Phishing",
    priority: "High",
    status: "In progress",
    assignee: "Sarah Namusoke",
    date: "2026-12-15",
    description:
      "Review reported phishing messages and preserve evidence references.",
    notes: [],
    evidence: [],
  },
  {
    id: "CSU-2026-0045",
    title: "Unauthorized account access",
    category: "Account security",
    priority: "Medium",
    status: "Under review",
    assignee: "James Kato",
    date: "2026-12-15",
    description: "Review an account access complaint.",
    notes: [],
    evidence: [],
  },
  {
    id: "CSU-2026-0044",
    title: "Identity verification mismatch",
    category: "Identity fraud",
    priority: "Medium",
    status: "Open",
    assignee: "David Okello",
    date: "2026-12-14",
    description:
      "Validate the documentation provided for an identity mismatch.",
    notes: [],
    evidence: [],
  },
  {
    id: "CSU-2026-0043",
    title: "Reported social engineering attempt",
    category: "Social engineering",
    priority: "Low",
    status: "Resolved",
    assignee: "James Kato",
    date: "2026-12-14",
    description: "Awareness guidance shared with the reporting party.",
    notes: [],
    evidence: [],
  },
];
function useStored<T>(
  key: string,
  initial: T,
): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null") ?? initial;
    } catch {
      return initial;
    }
  });
  return [
    value,
    (v) => {
      setValue((p) => {
        const n = typeof v === "function" ? (v as (p: T) => T)(p) : v;
        localStorage.setItem(key, JSON.stringify(n));
        return n;
      });
    },
  ];
}
const initials = (s: string) =>
  s
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");
const Badge = ({ value }: { value: string }) => (
  <span className={"badge " + value.toLowerCase().replaceAll(" ", "-")}>
    <i />
    {value}
  </span>
);
export default function App() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const [page, setPage] = useState("Overview");
  const [cases, setCases] = useStored<Case[]>("pt-cases-v1", initialCases);
  const [subjects, setSubjects] = useStored<Subject[]>("pt-subjects-v1", [
    {
      id: "1",
      name: "Alex Muwanga",
      phone: "+256 700 000 001",
      purpose: "Delivery confirmation — fictional participant",
      consent: "Pending",
      expires: 0,
    },
  ]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [modal, setModal] = useState("");
  const [caseCategory, setCaseCategory] = useState("SIM swap");
  const [intakeError, setIntakeError] = useState("");
  useEffect(() => {
    if (modal === "New case") {
      setCaseCategory("SIM swap");
      setIntakeError("");
    }
  }, [modal]);
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState("All cases");
  const [checks, setChecks] = useStored<
    { id: string; reference: string; result: string; time: string }[]
  >("pt-checks-v1", []);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModal("");
      if (e.key === "Tab") {
        const dialog = document.querySelector("[role=dialog]");
        const items = dialog?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input, select, textarea, a[href]",
        );
        if (items?.length) {
          const first = items[0],
            last = items[items.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
      previous?.focus();
    };
  }, [modal]);
  const notify = (s: string) => {
    setToast(s);
    window.setTimeout(() => setToast(""), 4000);
  };
  const active = cases.find((c) => c.id === selected);
  const update = (patch: Partial<Case>) =>
    setCases(cases.map((c) => (c.id === selected ? { ...c, ...patch } : c)));
  const visible = cases.filter(
    (c) =>
      (filter === "All statuses" || c.status === filter) &&
      (tab !== "My cases" || c.assignee === "Sarah Namusoke") &&
      (tab !== "High priority" || ["High", "Critical"].includes(c.priority)) &&
      `${c.id} ${c.title} ${c.assignee}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const val = (k: string) => String(d.get(k) || "").trim();
    if (modal === "New case") {
      let recovery: RecoveryRegistration | undefined;
      if (val("category") === STOLEN_HANDSET_CATEGORY) {
        const imeis = val("recoveryImeis")
          .split(/[\s,]+/)
          .filter(Boolean);
        const lostAt = val("recoveryLostAt") + "Z";
        if (
          imeis.length < 1 ||
          imeis.length > 2 ||
          !imeis.every(validImei) ||
          new Set(imeis).size !== imeis.length
        ) {
          setIntakeError(
            "Provide one or two distinct valid 15-digit IMEIs, including their check digits.",
          );
          return;
        }
        if (
          !Number.isFinite(Date.parse(lostAt)) ||
          Date.parse(lostAt) > Date.now()
        ) {
          setIntakeError(
            "Enter a valid loss date and time that is not in the future.",
          );
          return;
        }
        if (!val("recoveryAuthority") || !d.get("recoveryAuthorized")) {
          setIntakeError(
            "Provide the ownership/authority reference and confirm authorization.",
          );
          return;
        }
        recovery = { imeis, lostAt, authority: val("recoveryAuthority") };
      }
      const n: Case = {
        ...(recovery ? { recovery } : {}),
        id: `CSU-2026-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        title: val("title"),
        category: val("category"),
        priority: val("priority"),
        status: "Open",
        assignee: val("assignee"),
        date: new Date().toISOString().slice(0, 10),
        description: val("description"),
        notes: [],
        evidence: [],
      };
      setCases([n, ...cases]);
      if (recovery) {
        setSelected(n.id);
        setPage("Cases");
        notify("Case created with a linked IMEI / SIM recovery worksheet.");
      } else notify("Case created successfully");
    } else if (modal === "Add participant") {
      if (!/^\+256\d{9}$/.test(val("phone"))) {
        notify("Use a valid +256 number with 9 following digits.");
        return;
      }
      setSubjects([
        ...subjects,
        {
          id: crypto.randomUUID(),
          name: val("title"),
          phone: val("phone"),
          purpose: val("description"),
          consent: "Pending",
          expires: 0,
        },
      ]);
      notify("Demo participant added. Consent is pending.");
    } else if (modal === "Add evidence" && active) {
      const url = val("url");
      if (url && !/^https:\/\//i.test(url)) {
        notify("Evidence links must use HTTPS.");
        return;
      }
      update({
        evidence: [
          ...active.evidence,
          { label: val("title"), url, time: new Date().toISOString() },
        ],
      });
      notify("Evidence reference added to custody log");
    } else if (modal === "Run verification") {
      const reference = val("title");
      const result =
        reference.length % 3 === 0
          ? "Mismatch"
          : reference.length % 3 === 1
            ? "Match"
            : "Partial match";
      setChecks([
        {
          id: crypto.randomUUID(),
          reference,
          result,
          time: new Date().toISOString(),
        },
        ...checks,
      ]);
      notify("Simulated verification completed — no carrier was contacted.");
    }
    setModal("");
  }
  function exportCases() {
    const exportedCases = cases.map((c) =>
      c.recovery
        ? {
            ...c,
            recovery: { ...c.recovery, imeis: c.recovery.imeis.map(maskImei) },
          }
        : c,
    );
    const blob = new Blob([JSON.stringify(exportedCases, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "proxitrack-cases.json";
    a.click();
    URL.revokeObjectURL(url);
    notify(
      "Case export downloaded. Registered IMEIs are masked; review free-text references before sharing.",
    );
  }
  return (
    <div className="app">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage("Overview");
            setSelected(null);
          }}
        >
          <span className="brand-icon">
            <ShieldCheck size={24} />
          </span>
          Proxi<span>Track</span>
        </a>
        <div className="workspace">
          <div className="workspace-icon">C</div>
          <div>
            <strong>CyberSafe Uganda</strong>
            <small>Security workspace</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {[
            [LayoutDashboard, "Overview"],
            [FolderOpen, "Cases"],
            [MapPin, "Location sharing"],
            [Activity, "Fraud dashboard"],
            [Smartphone, "Device recovery"],
          ].map(([Icon, label]: any) => (
            <button
              key={label}
              className={page === label ? "nav active" : "nav"}
              onClick={() => {
                setPage(label);
                setSelected(null);
                setQuery("");
              }}
            >
              <Icon size={19} />
              {label}
              {label === "Cases" && (
                <span className="count">
                  {cases.filter((c) => c.status !== "Resolved").length}
                </span>
              )}
              {label === "Location sharing" && (
                <span className="tiny-new">NEW</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-card">
            <span className="secure-icon">
              <ShieldCheck size={19} />
            </span>
            <strong>Privacy by design</strong>
            <p>
              Consent-led. Secure.
              <br />
              Built for responsible investigations.
            </p>
            <button onClick={() => setModal("Privacy & security")}>
              Our commitment <ArrowUpRight size={14} />
            </button>
          </div>
          <button
            className={"nav " + (page === "Settings" ? "active" : "")}
            onClick={() => {
              setPage("Settings");
              setSelected(null);
            }}
          >
            <Settings size={18} />
            Settings
          </button>
          <button className="nav" onClick={() => setModal("Help & resources")}>
            <CircleHelp size={18} />
            Help & resources <ArrowUpRight size={14} />
          </button>
          <div className="profile">
            <div className="avatar green">SN</div>
            <div>
              <strong>Sarah Namusoke</strong>
              <small>Workspace admin · Demo</small>
            </div>
            <button
              aria-label="Profile details"
              onClick={() => setModal("Your profile")}
            >
              <MoreHorizontal size={19} />
            </button>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} /> <span>{page}</span>
            {active && (
              <>
                <ChevronRight size={14} />
                <span>{active.id}</span>
              </>
            )}
          </div>
          <div className="top-actions">
            <span className="demo-dot" /> <span>Demo workspace</span>
            <span className="divider" />
            <button
              aria-label="Notifications"
              onClick={() => setModal("Notifications")}
            >
              <Bell size={19} />
              <i className="notification-dot" />
            </button>
            <div className="avatar green small">SN</div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                CYBERSAFE UGANDA · SECURITY OPERATIONS
              </div>
              <h1>
                {active
                  ? active.title
                  : page === "Overview"
                    ? "A clearer view. A safer community."
                    : page}
              </h1>
              <p>
                {active
                  ? `${active.id} · ${active.category}`
                  : page === "Overview"
                    ? "Your investigations, insights, and security operations — in one place."
                    : page === "Cases"
                      ? "Manage investigations and keep every detail connected."
                      : page === "Location sharing"
                        ? "Purpose-led location requests, with consent at every step."
                        : page === "Fraud dashboard"
                          ? "Spot suspicious patterns. Verify claims without exposing movement."
                          : page === "Device recovery"
                            ? "Connect authorized device observations into a clear, evidence-led recovery trail."
                            : "Manage your workspace and integration readiness."}
              </p>
            </div>
            {page !== "Device recovery" && (
              <button
                className="primary"
                onClick={() =>
                  setModal(
                    page === "Location sharing"
                      ? "Add participant"
                      : page === "Fraud dashboard"
                        ? "Run verification"
                        : "New case",
                  )
                }
              >
                <Plus size={17} />
                {page === "Location sharing"
                  ? "Add participant"
                  : page === "Fraud dashboard"
                    ? "Run verification"
                    : "New case"}
              </button>
            )}
          </div>
          {active ? (
            <>
              <button className="back" onClick={() => setSelected(null)}>
                ← Back to cases
              </button>
              <div className="detail-grid">
                <section className="panel detail">
                  <div className="panel-heading">
                    <h2>Case details</h2>
                    <Badge value={active.priority} />
                  </div>
                  <p>{active.description}</p>
                  <label>
                    Status
                    <select
                      value={active.status}
                      onChange={(e) => update({ status: e.target.value })}
                    >
                      {["Open", "In progress", "Under review", "Resolved"].map(
                        (s) => (
                          <option key={s}>{s}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <p>
                    Assigned to <strong>{active.assignee}</strong>
                  </p>
                  <h3>Investigator notes</h3>
                  {active.notes.map((n, i) => (
                    <div className="note" key={i}>
                      <strong>Sarah Namusoke · Demo operator</strong>
                      <p>{n}</p>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget;
                      const n = String(
                        new FormData(f).get("note") || "",
                      ).trim();
                      if (n) {
                        update({ notes: [...active.notes, n] });
                        f.reset();
                        notify("Note added");
                      }
                    }}
                  >
                    <textarea
                      name="note"
                      required
                      placeholder="Add an investigation note…"
                    />
                    <button className="primary">Add note</button>
                  </form>
                </section>
                <section className="panel detail">
                  <div className="panel-heading">
                    <h2>Evidence & custody</h2>
                    <button
                      className="secondary"
                      onClick={() => setModal("Add evidence")}
                    >
                      <Plus size={15} />
                      Add reference
                    </button>
                  </div>
                  <p className="muted">
                    Reference-only intake. Do not add sensitive evidence to this
                    local demo.
                  </p>
                  {active.evidence.length === 0 ? (
                    <div className="empty">
                      <FileText />
                      <h3>No evidence yet</h3>
                      <p>Add a label and optional secure reference link.</p>
                    </div>
                  ) : (
                    active.evidence.map((v, i) => (
                      <div className="note" key={i}>
                        <strong>
                          <FileText size={15} /> {v.label}
                        </strong>
                        {v.url && (
                          <a href={v.url} target="_blank" rel="noreferrer">
                            Open reference <ExternalLink size={13} />
                          </a>
                        )}
                        <p>
                          Collected · Sarah Namusoke (demo operator)
                          <br />
                          {new Date(v.time).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </section>
              </div>
              {active.category === STOLEN_HANDSET_CATEGORY && (
                <section className="case-recovery-section">
                  <div className="panel-heading">
                    <div>
                      <h2>Stolen handset · IMEI / SIM recovery</h2>
                      <p>
                        Case-linked observations and a color-coded evidence
                        trail.
                      </p>
                    </div>
                  </div>
                  <Recovery
                    key={active.id}
                    cases={[active]}
                    caseId={active.id}
                  />
                </section>
              )}
            </>
          ) : (
            <>
              {(page === "Overview" || page === "Cases") && (
                <>
                  <div className="stats">
                    <Stat
                      title="Total cases"
                      value={cases.length.toString().padStart(2, "0")}
                      icon={<FolderOpen size={19} />}
                      footer="All investigations"
                      tone="green"
                    />
                    <Stat
                      title="Active investigations"
                      value={cases
                        .filter((c) => !["Resolved"].includes(c.status))
                        .length.toString()
                        .padStart(2, "0")}
                      icon={<Activity size={19} />}
                      footer="Across your workspace"
                      tone="blue"
                    />
                    <Stat
                      title="High-priority cases"
                      value={cases
                        .filter(
                          (c) =>
                            ["High", "Critical"].includes(c.priority) &&
                            c.status !== "Resolved",
                        )
                        .length.toString()
                        .padStart(2, "0")}
                      icon={<ShieldCheck size={19} />}
                      footer="Require your attention"
                      tone="orange"
                    />
                    <Stat
                      title="Resolved cases"
                      value={cases
                        .filter((c) => c.status === "Resolved")
                        .length.toString()
                        .padStart(2, "0")}
                      icon={<Check size={19} />}
                      footer="Successfully closed"
                      tone="green"
                    />
                  </div>
                  {page === "Overview" && (
                    <div className="overview-grid">
                      <section className="panel activity-panel">
                        <div className="panel-heading">
                          <div>
                            <h2>Investigation activity</h2>
                            <p>Case activity across your workspace</p>
                          </div>
                          <span className="period">
                            Last 7 days <ChevronDown size={13} />
                          </span>
                        </div>
                        <div className="chart-legend">
                          <span>
                            <i className="legend-dot" />
                            Cases opened
                          </span>
                          <span>
                            <i className="legend-dot light" />
                            Cases resolved
                          </span>
                        </div>
                        <div className="chart">
                          <div className="axis">
                            <span>12</span>
                            <span>9</span>
                            <span>6</span>
                            <span>3</span>
                            <span>0</span>
                          </div>
                          <div className="bars">
                            {[
                              [35, 15],
                              [52, 26],
                              [43, 35],
                              [75, 40],
                              [57, 30],
                              [90, 57],
                              [66, 42],
                            ].map(([a, b], i) => (
                              <div className="bar-group" key={i}>
                                <div className="bar-pair">
                                  <div style={{ height: a + "%" }} />
                                  <div style={{ height: b + "%" }} />
                                </div>
                                <span>
                                  {
                                    [
                                      "Thu",
                                      "Fri",
                                      "Sat",
                                      "Sun",
                                      "Mon",
                                      "Tue",
                                      "Wed",
                                    ][i]
                                  }
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="chart-caption">
                          <span className="demo-dot" /> Illustrative activity ·
                          not live analytics
                        </div>
                      </section>
                      <section className="quick-panel">
                        <div className="quick-title">
                          <span className="quick-shield">
                            <ShieldCheck size={23} />
                          </span>
                          <span className="pill">YOUR OPERATIONS TOOLKIT</span>
                        </div>
                        <h2>
                          Connected tools.
                          <br />
                          Stronger protection.
                        </h2>
                        <p>
                          Everything you need to investigate responsibly and act
                          with confidence.
                        </p>
                        <button onClick={() => setPage("Location sharing")}>
                          <span className="quick-icon">
                            <MapPin size={18} />
                          </span>
                          <span>
                            <strong>Consent-based sharing</strong>
                            <small>Location access, on their terms</small>
                          </span>
                          <ArrowUpRight size={18} />
                        </button>
                        <button onClick={() => setPage("Fraud dashboard")}>
                          <span className="quick-icon">
                            <Activity size={18} />
                          </span>
                          <span>
                            <strong>Fraud verification</strong>
                            <small>Validate signals. Reduce risk.</small>
                          </span>
                          <ArrowUpRight size={18} />
                        </button>
                        <div className="quick-foot">
                          <LockKeyhole size={13} /> Privacy is built in, not
                          added on.
                        </div>
                      </section>
                    </div>
                  )}
                  <section className="panel cases-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>
                          {page === "Overview"
                            ? "Recent cases"
                            : "Case register"}{" "}
                          <span className="number-label">{cases.length}</span>
                        </h2>
                        <p>A little clarity for every investigation.</p>
                      </div>
                      <button
                        className="text-button"
                        onClick={() =>
                          page === "Overview" ? setPage("Cases") : exportCases()
                        }
                      >
                        {page === "Overview"
                          ? "View all cases"
                          : "Export cases"}{" "}
                        <ArrowRight size={15} />
                      </button>
                    </div>
                    <div className="table-toolbar">
                      <div className="tabs">
                        {["All cases", "My cases", "High priority"].map((t) => (
                          <button
                            key={t}
                            className={tab === t ? "selected" : ""}
                            onClick={() => setTab(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <div className="table-filters">
                        <div className="search">
                          <Search size={15} />
                          <input
                            aria-label="Search cases"
                            placeholder="Search cases…"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                          />
                        </div>
                        <select
                          aria-label="Filter case status"
                          value={filter}
                          onChange={(e) => setFilter(e.target.value)}
                        >
                          {[
                            "All statuses",
                            "Open",
                            "In progress",
                            "Under review",
                            "Resolved",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>CASE / TITLE</th>
                            <th>STATUS</th>
                            <th>PRIORITY</th>
                            <th>ASSIGNED TO</th>
                            <th>CREATED</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {visible.map((c) => (
                            <tr key={c.id} onClick={() => setSelected(c.id)}>
                              <td>
                                <button
                                  className="case-link"
                                  onClick={() => setSelected(c.id)}
                                >
                                  <small>{c.id}</small>
                                  <strong>{c.title}</strong>
                                </button>
                              </td>
                              <td>
                                <Badge value={c.status} />
                              </td>
                              <td>
                                <span
                                  className={
                                    "priority " + c.priority.toLowerCase()
                                  }
                                >
                                  <i />
                                  {c.priority}
                                </span>
                              </td>
                              <td>
                                <div className="assignee">
                                  <span
                                    className={
                                      "avatar tiny " +
                                      (c.assignee.startsWith("Sarah")
                                        ? "green"
                                        : c.assignee.startsWith("David")
                                          ? "blue"
                                          : "purple")
                                    }
                                  >
                                    {initials(c.assignee)}
                                  </span>
                                  {c.assignee}
                                </div>
                              </td>
                              <td className="date">
                                {new Date(
                                  c.date + "T12:00:00",
                                ).toLocaleDateString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </td>
                              <td>
                                <ChevronRight size={16} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {visible.length === 0 && (
                        <div className="empty">
                          No cases match your filters.
                        </div>
                      )}
                    </div>
                    <div className="table-footer">
                      Showing {visible.length} of {cases.length} cases
                      <span>
                        <span className="demo-dot" /> Local demo data
                      </span>
                    </div>
                  </section>
                </>
              )}
              {page === "Location sharing" && (
                <>
                  <div className="notice">
                    <ShieldCheck size={21} />
                    <div>
                      <strong>Consent comes first. Always.</strong>
                      <p>
                        This sandbox uses fictional participants and simulated
                        locations. No carrier connection, real invitations, or
                        phone lookups are enabled.
                      </p>
                    </div>
                  </div>
                  <div className="stats three">
                    <Stat
                      title="Participants"
                      value={String(subjects.length)}
                      icon={<Users size={19} />}
                      footer="Fictional workspace records"
                      tone="green"
                    />
                    <Stat
                      title="Active consent"
                      value={String(
                        subjects.filter(
                          (s) => s.consent === "Approved" && s.expires > now,
                        ).length,
                      )}
                      icon={<ShieldCheck size={19} />}
                      footer="Demo approvals expire after 1 hour"
                      tone="blue"
                    />
                    <Stat
                      title="Awaiting consent"
                      value={String(
                        subjects.filter((s) => s.consent === "Pending").length,
                      )}
                      icon={<Clock3 size={19} />}
                      footer="No location access until approved"
                      tone="orange"
                    />
                  </div>
                  <section className="panel detail">
                    <div className="panel-heading">
                      <h2>Sharing participants</h2>
                      <span className="sandbox">SANDBOX ONLY</span>
                    </div>
                    {subjects.map((s) => (
                      <div className="subject" key={s.id}>
                        <div className="subject-header">
                          <div className="avatar green">{initials(s.name)}</div>
                          <div>
                            <h3>{s.name}</h3>
                            <p>
                              {s.phone} · {s.purpose}
                            </p>
                          </div>
                          <Badge
                            value={
                              s.consent === "Approved" && s.expires <= now
                                ? "Expired"
                                : s.consent
                            }
                          />
                        </div>
                        <div className="subject-actions">
                          {s.consent === "Pending" && (
                            <button
                              className="secondary"
                              onClick={() => {
                                setSubjects(
                                  subjects.map((x) =>
                                    x.id === s.id
                                      ? {
                                          ...x,
                                          consent: "Approved",
                                          expires: Date.now() + 3600000,
                                        }
                                      : x,
                                  ),
                                );
                                notify(
                                  "Demo consent simulated. This is not real subscriber authorization.",
                                );
                              }}
                            >
                              Simulate consent · demo only
                            </button>
                          )}
                          <button
                            className="primary"
                            disabled={
                              s.consent !== "Approved" || s.expires <= now
                            }
                            onClick={() => {
                              if (s.consent !== "Approved" || s.expires <= now)
                                return;
                              setSubjects(
                                subjects.map((x) =>
                                  x.id === s.id
                                    ? { ...x, result: new Date().toISOString() }
                                    : x,
                                ),
                              );
                              notify(
                                "Simulated location returned. No phone was located.",
                              );
                            }}
                          >
                            <MapPin size={15} />
                            Request demo location
                          </button>
                          {s.consent === "Approved" && (
                            <button
                              className="secondary"
                              onClick={() =>
                                setSubjects(
                                  subjects.map((x) =>
                                    x.id === s.id
                                      ? {
                                          ...x,
                                          consent: "Revoked",
                                          result: undefined,
                                          expires: 0,
                                        }
                                      : x,
                                  ),
                                )
                              }
                            >
                              Revoke consent
                            </button>
                          )}
                        </div>
                        {s.result &&
                          s.consent === "Approved" &&
                          s.expires > now && (
                            <div className="location-result">
                              <div className="map-preview">
                                <div className="map-road r1" />
                                <div className="map-road r2" />
                                <div className="map-road r3" />
                                <span className="map-place">KAMPALA</span>
                                <span className="map-pin">
                                  <MapPin size={29} />
                                </span>
                                <span className="map-disclaimer">
                                  Illustrative map · not a live map
                                </span>
                              </div>
                              <div>
                                <span className="sandbox">
                                  SIMULATED RESULT
                                </span>
                                <h3>Kampala, Central Region</h3>
                                <p>0.3476, 32.5825 · accuracy ±130 m</p>
                                <p>
                                  Requested by Sarah Namusoke
                                  <br />
                                  {new Date(s.result).toLocaleString()}
                                </p>
                                <small>
                                  Fictional coordinates, not this participant’s
                                  actual location.
                                </small>
                              </div>
                            </div>
                          )}
                      </div>
                    ))}
                  </section>
                </>
              )}
              {page === "Fraud dashboard" && (
                <>
                  <div className="notice">
                    <LockKeyhole size={21} />
                    <div>
                      <strong>Verify a claim, not a person’s movements.</strong>
                      <p>
                        Demo checks return a simulated match signal. No actual
                        subscriber information or location history is collected.
                      </p>
                    </div>
                  </div>
                  <div className="stats three">
                    {["Total checks", "Match", "Mismatch"].map((v, i) => (
                      <Stat
                        key={v}
                        title={v}
                        value={String(
                          i === 0
                            ? checks.length
                            : checks.filter((c) => c.result === v).length,
                        )}
                        icon={<Activity size={19} />}
                        footer="Simulated verification results"
                        tone={i === 2 ? "orange" : "green"}
                      />
                    ))}
                  </div>
                  <section className="panel detail">
                    <div className="panel-heading">
                      <h2>Verification history</h2>
                      <span className="sandbox">DEMO SIGNALS</span>
                    </div>
                    {checks.length === 0 ? (
                      <div className="empty">
                        <ShieldCheck size={34} />
                        <h3>A safer way to verify</h3>
                        <p>
                          Run your first simulated check using a non-identifying
                          transaction reference.
                        </p>
                        <button
                          className="primary"
                          onClick={() => setModal("Run verification")}
                        >
                          <Plus size={16} />
                          Run verification
                        </button>
                      </div>
                    ) : (
                      <table>
                        <thead>
                          <tr>
                            <th>TRANSACTION REFERENCE</th>
                            <th>RESULT</th>
                            <th>CHECKED AT</th>
                            <th>SOURCE</th>
                          </tr>
                        </thead>
                        <tbody>
                          {checks.map((c) => (
                            <tr key={c.id}>
                              <td>{c.reference}</td>
                              <td>
                                <Badge value={c.result} />
                              </td>
                              <td>{new Date(c.time).toLocaleString()}</td>
                              <td>Simulated · no carrier access</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </section>
                </>
              )}
              {page === "Device recovery" && <Recovery cases={cases} />}
              {page === "Settings" && (
                <div className="detail-grid">
                  <section className="panel detail">
                    <h2>Workspace settings</h2>
                    <label>
                      Organization
                      <input value="CyberSafe Uganda" readOnly />
                    </label>
                    <label>
                      Workspace mode
                      <input value="Local demonstration" readOnly />
                    </label>
                    <div className="notice">
                      <LockKeyhole size={20} />
                      <p>
                        No staff authentication is configured. Do not store real
                        personal data or confidential evidence.
                      </p>
                    </div>
                    <button className="secondary" onClick={exportCases}>
                      <Download size={16} />
                      Export case records
                    </button>
                  </section>
                  <section className="panel detail">
                    <h2>Carrier integration</h2>
                    <Badge value="Not connected" />
                    <p>
                      CAMARA DeviceLocation and SIM information are not
                      connected. Setting an API key alone does not enable
                      production access.
                    </p>
                    <h3>Before going live</h3>
                    <ul className="checklist">
                      <li>Authenticated staff and role-based access</li>
                      <li>Carrier-approved end-user consent flow</li>
                      <li>Server-side consent and expiry enforcement</li>
                      <li>Secure evidence storage and immutable audit logs</li>
                      <li>Approved Airtel endpoint, scopes, and credentials</li>
                    </ul>
                  </section>
                </div>
              )}
            </>
          )}
          <footer>
            <span>
              <ShieldCheck size={14} /> Built for trust. Designed for impact.
            </span>
            <span>
              CyberSafe Uganda <i /> ProxiTrack v0.1
            </span>
          </footer>
        </div>
      </main>
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button onClick={() => setToast("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-heading">
              <h2>{modal}</h2>
              <button aria-label="Close dialog" onClick={() => setModal("")}>
                <X size={20} />
              </button>
            </div>
            {[
              "New case",
              "Add participant",
              "Add evidence",
              "Run verification",
            ].includes(modal) ? (
              <form onSubmit={submit}>
                <p className="muted">
                  {modal === "New case"
                    ? "Open an investigation in your local workspace."
                    : modal === "Add participant"
                      ? "Add a fictional participant to test the consent workflow."
                      : modal === "Add evidence"
                        ? "Register an evidence reference and collection event."
                        : "Sandbox verification only. Results are deterministic simulations."}
                </p>
                <label>
                  {modal === "Add participant"
                    ? "Participant name"
                    : modal === "Add evidence"
                      ? "Evidence label"
                      : modal === "Run verification"
                        ? "Transaction reference"
                        : "Case title"}
                  <input autoFocus name="title" required maxLength={120} />
                </label>
                {modal === "New case" && (
                  <>
                    <div className="form-row">
                      <label>
                        Category
                        <select
                          name="category"
                          value={caseCategory}
                          onChange={(e) => {
                            setCaseCategory(e.target.value);
                            setIntakeError("");
                          }}
                        >
                          {[
                            "SIM swap",
                            STOLEN_HANDSET_CATEGORY,
                            "Financial fraud",
                            "Phishing",
                            "Account security",
                            "Identity fraud",
                            "Social engineering",
                            "Other",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Priority
                        <select name="priority">
                          {["Low", "Medium", "High", "Critical"].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {caseCategory === STOLEN_HANDSET_CATEGORY && (
                      <fieldset className="handset-intake">
                        <legend>
                          <Smartphone size={15} /> Stolen handset recovery
                        </legend>
                        <p>
                          Creates a linked IMEI / SIM evidence worksheet. No
                          live tracking or carrier lookup. Use fictional data in
                          this demo.
                        </p>
                        <label>
                          Reported IMEI(s)
                          <input
                            name="recoveryImeis"
                            required
                            maxLength={40}
                            placeholder="One or two 15-digit IMEIs, comma-separated"
                          />
                        </label>
                        <label>
                          Loss / theft time (UTC)
                          <input
                            type="datetime-local"
                            name="recoveryLostAt"
                            required
                          />
                        </label>
                        <label>
                          Ownership / authority reference
                          <input
                            name="recoveryAuthority"
                            required
                            maxLength={250}
                            placeholder="Receipt, owner report, or authorization reference"
                          />
                        </label>
                        <label className="handset-authorized">
                          <input
                            type="checkbox"
                            name="recoveryAuthorized"
                            required
                          />
                          I am authorized to use the supplied records for this
                          case and am using fictional data in this demo.
                        </label>
                        <p>
                          After registration, add sourced SIM/IMEI observations
                          to build the colored evidence trail. A SIM association
                          alone does not prove ownership.
                        </p>
                      </fieldset>
                    )}
                    {intakeError && (
                      <p role="alert" className="recovery-error">
                        {intakeError}
                      </p>
                    )}
                    <label>
                      Assigned to
                      <select name="assignee">
                        {["Sarah Namusoke", "David Okello", "James Kato"].map(
                          (s) => (
                            <option key={s}>{s}</option>
                          ),
                        )}
                      </select>
                    </label>
                  </>
                )}
                {modal === "Add participant" && (
                  <label>
                    Demo phone number
                    <input name="phone" required placeholder="+256700000001" />
                  </label>
                )}
                {["New case", "Add participant"].includes(modal) && (
                  <label>
                    {modal === "New case"
                      ? "Description"
                      : "Purpose of sharing"}
                    <textarea name="description" required maxLength={3000} />
                  </label>
                )}
                {modal === "Add evidence" && (
                  <label>
                    Reference URL (optional, HTTPS)
                    <input type="url" name="url" placeholder="https://…" />
                  </label>
                )}
                {modal === "Run verification" && (
                  <div className="notice">
                    <ShieldCheck size={20} />
                    <p>
                      No phone number is needed. This test does not call a
                      network API.
                    </p>
                  </div>
                )}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setModal("")}
                  >
                    Cancel
                  </button>
                  <button className="primary" type="submit">
                    {modal === "New case"
                      ? "Create case"
                      : modal === "Run verification"
                        ? "Run demo check"
                        : "Save record"}
                    <ArrowRight size={15} />
                  </button>
                </div>
              </form>
            ) : (
              <div className="modal-info">
                {modal === "Privacy & security" ? (
                  <>
                    <ShieldCheck size={35} />
                    <h3>Responsible by default</h3>
                    <p>
                      ProxiTrack is a local prototype. Location sharing is
                      simulated, consent-gated, and revocable. There is no real
                      carrier access. All initial records and activity charts
                      are illustrative.
                    </p>
                    <p>
                      Production requires authentication, secure server storage,
                      immutable audit logs, and a subscriber-controlled consent
                      flow.
                    </p>
                  </>
                ) : modal === "Notifications" ? (
                  <>
                    <Bell size={30} />
                    <h3>You’re all caught up</h3>
                    <p>No new workspace notifications.</p>
                  </>
                ) : modal === "Your profile" ? (
                  <>
                    <div className="avatar green">SN</div>
                    <h3>Sarah Namusoke</h3>
                    <p>
                      Demo workspace administrator. This is a simulated
                      identity, not an authenticated session.
                    </p>
                  </>
                ) : (
                  <>
                    <CircleHelp size={30} />
                    <h3>Your investigation workspace</h3>
                    <p>
                      Create and filter cases, add investigator notes, and
                      register evidence references. Explore consent and
                      verification workflows using fictional data.
                    </p>
                    <p>
                      Records are saved in this browser only. Export cases from
                      Settings to keep a copy. Do not use this demo for real
                      investigations.
                    </p>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
function Stat({
  title,
  value,
  icon,
  footer,
  tone,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  footer: string;
  tone: string;
}) {
  return (
    <section className="stat">
      <div className="stat-top">
        <span>{title}</span>
        <span className={"stat-icon " + tone}>{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      <div className="stat-footer">
        <span className={"stat-dot " + tone} />
        {footer}
      </div>
    </section>
  );
}

"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { ROLES, STATUSES, getRole } from "@/lib/roles";

function fmtDate(s) {
  return s ? new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
}

function toCsv(rows) {
  const extraKeys = [...new Set(rows.flatMap((r) => Object.keys(r.extra || {})))];
  const cols = ["created_at", "role", "status", "full_name", "email", "phone", "college", "year_of_study", "apartment_no", "apartment_name", "road", "landmark", "city", "district", "state", "linkedin", "start_date", "duration", "hours_per_week", "why_saslab", "notes"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = [...cols, ...extraKeys].map(esc).join(",");
  const body = rows.map((r) => [...cols.map((c) => r[c]), ...extraKeys.map((k) => r.extra?.[k])].map(esc).join(","));
  return [head, ...body].join("\n");
}

export default function AdminDashboard() {
  const router = useRouter();
  const sb = supabaseBrowser();
  const [token, setToken] = useState(null);
  const [apps, setApps] = useState([]);
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/admin/login");
      else setToken(data.session.access_token);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (!session) router.replace("/admin/login");
      else setToken(session.access_token);
    });
    return () => sub.subscription.unsubscribe();
  }, [sb, router]);

  const api = useCallback(
    async (url, opts = {}) => {
      const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Request failed");
      return json;
    },
    [token]
  );

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const p = new URLSearchParams();
      if (role) p.set("role", role);
      if (status) p.set("status", status);
      if (q.trim()) p.set("q", q.trim());
      const json = await api(`/api/admin/applications?${p}`);
      setApps(json.applications);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [api, token, role, status, q]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const counts = useMemo(() => {
    const c = {};
    for (const s of STATUSES) c[s] = 0;
    for (const a of apps) c[a.status] = (c[a.status] || 0) + 1;
    return c;
  }, [apps]);

  async function logout() {
    await sb.auth.signOut();
    router.replace("/admin/login");
  }

  function exportCsv() {
    const blob = new Blob([toCsv(apps)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `saslab-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <main className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h1 style={{ margin: 0 }}>Applications</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={exportCsv} disabled={!apps.length}>Export CSV</button>
          <button className="btn btn-outline btn-sm" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="toolbar">
        <input placeholder="Search name, email, college…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat"><b>{apps.length}</b>Total</div>
        {STATUSES.map((s) => <div className="stat" key={s}><b>{counts[s]}</b>{s}</div>)}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Applied</th><th>Name</th><th>Role</th><th>College</th><th>Start</th><th>Status</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6}>Loading…</td></tr>}
            {!loading && !apps.length && <tr><td colSpan={6}>No applications found.</td></tr>}
            {!loading && apps.map((a) => (
              <tr key={a.id} className="clickable" onClick={() => setSelected(a)}>
                <td>{fmtDate(a.created_at)}</td>
                <td><b>{a.full_name}</b><br /><span style={{ color: "var(--muted)" }}>{a.email}</span></td>
                <td>{getRole(a.role)?.title || a.role}</td>
                <td>{a.college}<br /><span style={{ color: "var(--muted)" }}>{a.year_of_study}</span></td>
                <td>{fmtDate(a.start_date)}<br /><span style={{ color: "var(--muted)" }}>{a.duration}</span></td>
                <td><span className={`badge b-${a.status}`}>{a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <Detail
          app={selected}
          api={api}
          onClose={() => setSelected(null)}
          onUpdated={(u) => {
            setApps((list) => list.map((x) => (x.id === u.id ? u : x)));
            setSelected(u);
          }}
        />
      )}
    </main>
  );
}

function Detail({ app, api, onClose, onUpdated }) {
  const role = getRole(app.role);
  const [status, setStatus] = useState(app.status);
  const [notify, setNotify] = useState(true);
  const [notes, setNotes] = useState(app.notes || "");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStatus(app.status);
    setNotes(app.notes || "");
    setMsg("");
    setErr("");
  }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    setBusy(true); setMsg(""); setErr("");
    try {
      const body = { notes };
      if (status !== app.status) Object.assign(body, { status, notify: notify && status !== "New" });
      const json = await api(`/api/admin/applications/${app.id}`, { method: "PATCH", body: JSON.stringify(body) });
      onUpdated(json.application);
      setMsg(json.emailed ? "Saved and email sent to applicant." : "Saved.");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function resume(kind) {
    setErr("");
    try {
      const json = await api(`/api/admin/resume/${app.id}`);
      window.open(kind === "download" ? json.download : json.view, "_blank");
    } catch (e) {
      setErr(e.message);
    }
  }

  const link = (v) => (/^https?:\/\//i.test(v || "") ? <a href={v} target="_blank" rel="noreferrer">{v}</a> : v);

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
          <div>
            <h2 style={{ margin: 0 }}>{app.full_name}</h2>
            <div style={{ color: "var(--muted)" }}>{role?.title || app.role} · applied {fmtDate(app.created_at)}</div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
        </div>

        <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
          <button className="btn btn-sm" onClick={() => resume("view")}>View resume</button>
          <button className="btn btn-outline btn-sm" onClick={() => resume("download")}>Download resume</button>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div className="field">
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          {status !== app.status && status !== "New" && (
            <label className="check" style={{ marginBottom: 12 }}>
              <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
              <span>Email the applicant about this update</span>
            </label>
          )}
          <div className="field">
            <label>Internal notes (only admins see this)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <button className="btn btn-sm" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
          {msg && <div className="alert alert-ok">{msg}</div>}
          {err && <div className="alert alert-error">{err}</div>}
        </div>

        <dl className="detail">
          <dt>Email</dt><dd><a href={`mailto:${app.email}`}>{app.email}</a></dd>
          <dt>Phone</dt><dd>{app.phone}</dd>
          <dt>College</dt><dd>{app.college} ({app.year_of_study})</dd>
          <dt>Address</dt>
          <dd>{[app.apartment_no, app.apartment_name, app.road, app.landmark && `Landmark: ${app.landmark}`].filter(Boolean).join(", ")}
            {"\n"}{[app.city, app.district && `${app.district} district`, app.state].filter(Boolean).join(", ")}</dd>
          {app.linkedin && (<><dt>LinkedIn</dt><dd>{link(app.linkedin)}</dd></>)}
          {role?.fields.map((f) => app.extra?.[f.name] && (
            <div key={f.name}><dt>{f.label}</dt><dd>{link(app.extra[f.name])}</dd></div>
          ))}
          <dt>Start date</dt><dd>{fmtDate(app.start_date)}</dd>
          <dt>Duration</dt><dd>{app.duration}</dd>
          <dt>Hours per week</dt><dd>{app.hours_per_week}</dd>
          <dt>Why SASLab</dt><dd>{app.why_saslab}</dd>
        </dl>
      </aside>
    </>
  );
}

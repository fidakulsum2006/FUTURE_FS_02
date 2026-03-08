import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "/api";
const ADMIN_API_KEY = process.env.REACT_APP_ADMIN_API_KEY || "";
const STATUS_OPTIONS = ["new", "contacted", "converted"];

const initialLeadForm = {
  name: "",
  email: "",
  source: "",
  status: "new",
};

const initialFollowUp = {
  leadId: "",
  note: "",
  nextFollowUp: "",
};

function formatDate(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("en-US");
}

function App() {
  const [leads, setLeads] = useState([]);
  const [leadForm, setLeadForm] = useState(initialLeadForm);
  const [followUpForm, setFollowUpForm] = useState(initialFollowUp);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  function getRequestHeaders() {
    const headers = { "Content-Type": "application/json" };
    if (ADMIN_API_KEY) {
      headers["x-admin-api-key"] = ADMIN_API_KEY;
    }
    return headers;
  }

  function getApiErrorMessage(error, fallback) {
    if (error instanceof TypeError) {
      return "Unable to connect to backend API. Start server and try again.";
    }
    return error.message || fallback;
  }

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const statusMatch = statusFilter === "all" || lead.status === statusFilter;
      const text = searchTerm.trim().toLowerCase();
      const searchMatch =
        !text ||
        lead.name.toLowerCase().includes(text) ||
        lead.email.toLowerCase().includes(text) ||
        (lead.source || "").toLowerCase().includes(text);
      return statusMatch && searchMatch;
    });
  }, [leads, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const summary = {
      total: leads.length,
      new: 0,
      contacted: 0,
      converted: 0,
    };

    leads.forEach((lead) => {
      if (summary[lead.status] !== undefined) {
        summary[lead.status] += 1;
      }
    });

    return summary;
  }, [leads]);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/leads`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not load leads");
      }
      const data = await response.json();
      setLeads(data);
    } catch (error) {
      setMessage({ type: "error", text: getApiErrorMessage(error, "Failed to load leads.") });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  async function createLead(event) {
    event.preventDefault();
    setSubmittingLead(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await fetch(`${API_BASE_URL}/leads`, {
        method: "POST",
        headers: getRequestHeaders(),
        body: JSON.stringify(leadForm),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not create lead");
      }

      setLeadForm(initialLeadForm);
      setMessage({ type: "success", text: "Lead created successfully." });
      await loadLeads();
    } catch (error) {
      setMessage({ type: "error", text: getApiErrorMessage(error, "Failed to create lead.") });
    } finally {
      setSubmittingLead(false);
    }
  }

  async function updateLeadStatus(leadId, status) {
    setMessage({ type: "", text: "" });
    try {
      const response = await fetch(`${API_BASE_URL}/leads/${leadId}`, {
        method: "PUT",
        headers: getRequestHeaders(),
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not update lead");
      }

      setMessage({ type: "success", text: "Lead status updated." });
      await loadLeads();
    } catch (error) {
      setMessage({ type: "error", text: getApiErrorMessage(error, "Failed to update lead.") });
    }
  }

  async function saveFollowUp(event) {
    event.preventDefault();
    if (!followUpForm.leadId) {
      setMessage({ type: "error", text: "Select a lead before adding follow-up notes." });
      return;
    }

    setSubmittingFollowUp(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await fetch(`${API_BASE_URL}/leads/${followUpForm.leadId}/notes`, {
        method: "POST",
        headers: getRequestHeaders(),
        body: JSON.stringify({
          note: followUpForm.note,
          nextFollowUp: followUpForm.nextFollowUp || null,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not save follow-up details");
      }

      setFollowUpForm(initialFollowUp);
      setMessage({ type: "success", text: "Follow-up saved." });
      await loadLeads();
    } catch (error) {
      setMessage({ type: "error", text: getApiErrorMessage(error, "Failed to save follow-up.") });
    } finally {
      setSubmittingFollowUp(false);
    }
  }

  return (
    <div className="crm-page">
      <div className="background-orb orb-1" />
      <div className="background-orb orb-2" />
      <main className="crm-shell">
        <header className="hero-section">
          <p className="eyebrow"> Client Lead Management</p>
          <h1>Mini CRM Dashboard</h1>
          <p className="subtitle">
            Manage leads, track statuses, and schedule follow-ups through a complete professional workflow.
          </p>
        </header>

        {message.text && (
          <div className={`toast ${message.type === "error" ? "toast-error" : "toast-success"}`}>
            {message.text}
          </div>
        )}

        <section className="stats-grid">
          <article className="stat-card">
            <h3>Total Leads</h3>
            <p>{stats.total}</p>
          </article>
          <article className="stat-card">
            <h3>New</h3>
            <p>{stats.new}</p>
          </article>
          <article className="stat-card">
            <h3>Contacted</h3>
            <p>{stats.contacted}</p>
          </article>
          <article className="stat-card">
            <h3>Converted</h3>
            <p>{stats.converted}</p>
          </article>
        </section>

        <section className="panel-grid">
          <form className="panel" onSubmit={createLead}>
            <h2>Add Lead</h2>
            <label>
              Name
              <input
                type="text"
                value={leadForm.name}
                onChange={(event) => setLeadForm({ ...leadForm, name: event.target.value })}
                placeholder="Client name"
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={leadForm.email}
                onChange={(event) => setLeadForm({ ...leadForm, email: event.target.value })}
                placeholder="client@email.com"
                required
              />
            </label>
            <label>
              Source
              <input
                type="text"
                value={leadForm.source}
                onChange={(event) => setLeadForm({ ...leadForm, source: event.target.value })}
                placeholder="Website, referral, ad campaign..."
                required
              />
            </label>
            <label>
              Initial Status
              <select
                value={leadForm.status}
                onChange={(event) => setLeadForm({ ...leadForm, status: event.target.value })}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" disabled={submittingLead}>
              {submittingLead ? "Saving..." : "Save Lead"}
            </button>
          </form>

          <form className="panel" onSubmit={saveFollowUp}>
            <h2>Notes & Follow-Up</h2>
            <label>
              Select Lead
              <select
                value={followUpForm.leadId}
                onChange={(event) => setFollowUpForm({ ...followUpForm, leadId: event.target.value })}
                required
              >
                <option value="">Select lead</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name} ({lead.status})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Follow-up Note
              <textarea
                value={followUpForm.note}
                onChange={(event) => setFollowUpForm({ ...followUpForm, note: event.target.value })}
                placeholder="Add latest call summary, next action, and context..."
                rows="4"
                required
              />
            </label>
            <label>
              Next Follow-up Date
              <input
                type="date"
                value={followUpForm.nextFollowUp}
                onChange={(event) => setFollowUpForm({ ...followUpForm, nextFollowUp: event.target.value })}
              />
            </label>
            <button type="submit" disabled={submittingFollowUp}>
              {submittingFollowUp ? "Updating..." : "Add Follow-up"}
            </button>
          </form>
        </section>

        <section className="panel leads-panel">
          <div className="leads-header">
            <h2>Lead Pipeline</h2>
            <div className="lead-controls">
              <input
                type="search"
                placeholder="Search by name, email, source"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p>Loading leads...</p>
          ) : filteredLeads.length === 0 ? (
            <p>No leads found. Create your first one from the form above.</p>
          ) : (
            <div className="lead-list">
              {filteredLeads.map((lead) => (
                <article key={lead.id} className="lead-card">
                  <div>
                    <h3>{lead.name}</h3>
                    <p>{lead.email}</p>
                    <p>Source: {lead.source}</p>
                  </div>
                  <div className="lead-meta">
                    <span className={`status-badge badge-${lead.status}`}>{lead.status}</span>
                    <label>
                      Update Status
                      <select
                        value={lead.status}
                        onChange={(event) => updateLeadStatus(lead.id, event.target.value)}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <footer>
                    <span>Last Note: {lead.last_note || "-"}</span>
                    <span>Next Follow-up: {formatDate(lead.next_follow_up)}</span>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;

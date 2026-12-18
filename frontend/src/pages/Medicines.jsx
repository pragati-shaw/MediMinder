import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import PrescriptionScanner from "../components/PrescriptionScanner.jsx";
import TodayDoses from "../components/TodayDoses.jsx";
import TiltCard from "../components/TiltCard.jsx";

const EMPTY_FORM = {
  name: "",
  dose: "",
  frequency: "",
  scheduleTimes: "",
  notes: "",
};

// Form values -> API payload
function toPayload(form) {
  return {
    name: form.name.trim(),
    dose: form.dose.trim(),
    frequency: form.frequency.trim(),
    notes: form.notes.trim(),
    scheduleTimes: form.scheduleTimes
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
}

// Saved medicine -> form values (for editing)
function toForm(m) {
  return {
    name: m.name,
    dose: m.dose || "",
    frequency: m.frequency || "",
    notes: m.notes || "",
    scheduleTimes: (m.scheduleTimes || []).join(", "),
  };
}

// Shown until the user has conditions. "Skip" hides it on this browser.
function HealthPrompt({ token }) {
  const [count, setCount] = useState(null);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem("healthPromptDismissed") === "1",
  );

  useEffect(() => {
    if (dismissed) return;
    api("/conditions", { token })
      .then((data) => setCount(data.conditions.length))
      .catch(() => {});
  }, [token, dismissed]);

  if (dismissed || count !== 0) return null;

  function skip() {
    localStorage.setItem("healthPromptDismissed", "1");
    setDismissed(true);
  }

  return (
    <div className="tilt plain">
      <h2>Add your health conditions</h2>
      <p className="muted">
        This helps group your medicines by condition on your dashboard. It's
        optional.
      </p>
      <div className="row">
        <Link to="/health" className="btn-primary">
          Set up
        </Link>
        <button type="button" className="secondary" onClick={skip}>
          Skip for now
        </button>
      </div>
    </div>
  );
}

export default function Medicines() {
  const { token } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const formRef = useRef(null);

  async function load() {
    try {
      const data = await api("/medicines", { token });
      setMedicines(data.medicines);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    try {
      const payload = toPayload(form);
      if (editingId) {
        await api(`/medicines/${editingId}`, {
          method: "PUT",
          body: payload,
          token,
        });
      } else {
        await api("/medicines", { method: "POST", body: payload, token });
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this medicine?")) return;
    setError("");
    try {
      await api(`/medicines/${id}`, { method: "DELETE", token });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  // Fills the form, then scrolls to it. The frame delay lets React finish rendering first.
  function startEdit(medicine) {
    setEditingId(medicine._id);
    setForm(toForm(medicine));
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  return (
    <>
      <HealthPrompt token={token} />

      <TodayDoses token={token} />

      <PrescriptionScanner token={token} onSaved={load} />

      <div ref={formRef} className="tilt plain add-card">
        <h1>{editingId ? "Edit medicine ✏️" : "Add a medicine 💊"}</h1>

        <form onSubmit={handleSave}>
          <label>
            Medicine name *
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label>
            Dose (e.g. 500 mg)
            <input
              value={form.dose}
              onChange={(e) => setForm({ ...form, dose: e.target.value })}
            />
          </label>

          <label>
            Frequency (e.g. twice daily)
            <input
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            />
          </label>

          <label>
            Reminder times (24-hour, comma separated)
            <input
              placeholder="08:00, 20:00"
              value={form.scheduleTimes}
              onChange={(e) =>
                setForm({ ...form, scheduleTimes: e.target.value })
              }
            />
          </label>

          <label>
            Notes
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="row">
            <button type="submit">
              {editingId ? "Save changes 💾" : "Add medicine ➕"}
            </button>
            {editingId && (
              <button type="button" className="secondary" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <section>
        <h2>
          Your medicines{" "}
          {!loading && <span className="count">{medicines.length}</span>}
        </h2>

        {loading && <p className="muted">Loading...</p>}

        {!loading && medicines.length === 0 && (
          <TiltCard still>
            <div className="empty">
              <span className="big">🩺</span>
              <p className="muted">
                No medicines yet. Add your first one above.
              </p>
            </div>
          </TiltCard>
        )}

        <ul className="list">
          {medicines.map((m, i) => (
            <li key={m._id}>
              <TiltCard
                still
                className={`item accent-${i % 5}`}
                style={{ animationDelay: `${i * 90}ms` }}
              >
                <span className="icon">💊</span>

                <div className="info">
                  <h3>{m.name}</h3>
                  <div>
                    {m.dose && <span className="tag">{m.dose}</span>}
                    {m.frequency && <span className="tag">{m.frequency}</span>}
                    {!m.dose && !m.frequency && (
                      <span className="muted">No dose or frequency set</span>
                    )}
                  </div>
                  {m.scheduleTimes?.length > 0 && (
                    <p className="muted">
                      ⏰ Reminders at {m.scheduleTimes.join(", ")}
                    </p>
                  )}
                  {m.notes && <p className="muted">{m.notes}</p>}
                </div>

                <div className="row">
                  <button className="secondary" onClick={() => startEdit(m)}>
                    Edit
                  </button>
                  <button
                    className="danger"
                    onClick={() => handleDelete(m._id)}
                  >
                    Delete
                  </button>
                </div>
              </TiltCard>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

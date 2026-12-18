import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import HealthGroups from "../components/HealthGroups.jsx";
import AdherenceCard from "../components/AdherenceCard.jsx";
import NextDoseCard from "../components/NextDoseCard.jsx";

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

// Loads a stored photo with the auth token, since <img> tags can't send headers
function PhotoThumb({ prescriptionId, token }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let url;
    let cancelled = false;

    fetch(`/api/prescriptions/${prescriptionId}/image`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob && !cancelled) {
          url = URL.createObjectURL(blob);
          setSrc(url);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [prescriptionId, token]);

  if (!src) return null;
  return <img src={src} alt="Stored prescription" className="photo-thumb" />;
}

export default function Dashboard() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const result = await api("/dashboard", { token });
      setData(result);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id) {
    if (
      !window.confirm(
        "Remove this prescription from your history? Medicines you already saved stay on your medicines list.",
      )
    ) {
      return;
    }
    try {
      await api(`/prescriptions/${id}`, { method: "DELETE", token });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="center">Loading your dashboard...</p>;
  if (!data) {
    return (
      <p className="error" role="alert">
        {error || "Could not load your dashboard"}
      </p>
    );
  }

  return (
    <>
      <div className="dash-hero">
        <div className="dash-hero-text">
          <p className="dash-eyebrow">Overview</p>
          <h1>My dashboard</h1>
          <p className="muted">
            Your prescriptions, reminders, and adherence in one place.
          </p>
        </div>
        <div className="dash-actions">
          <Link to="/doctor-list" className="dash-btn primary">
            Doctor-ready list
          </Link>
          <Link to="/medicines" className="dash-btn">
            Back to medicines
          </Link>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>

      <section>
        <h2>
          Prescription history{" "}
          <span className="count">{data.prescriptions.length}</span>
        </h2>
        <p className="muted">
          The latest 20 prescriptions are kept. Older ones are removed
          automatically.
        </p>

        {data.prescriptions.length === 0 && (
          <div className="tilt plain">
            <p className="muted">
              No prescriptions yet. Scan one from the medicines page.
            </p>
          </div>
        )}

        {data.prescriptions.map((p) => (
          <div key={p._id} className="tilt plain rx-card">
            <div className="rx-meta">
              <strong>{formatDate(p.createdAt)}</strong>
              <span className={`badge-status ${p.status}`}>
                {p.status === "confirmed" ? "Saved to medicines" : "Not saved"}
              </span>
              <span className="muted">Scan confidence: {p.confidence}</span>
            </div>

            {p.hasImage && <PhotoThumb prescriptionId={p._id} token={token} />}

            {p.medicines.length === 0 ? (
              <p className="muted">No medicines were read from this photo.</p>
            ) : (
              <ul className="med-list">
                {p.medicines.map((m, i) => (
                  <li key={i}>
                    <strong>{m.name}</strong>
                    {m.genericName && <> · {m.genericName}</>}
                    {m.dose && <> · {m.dose}</>}
                    {m.frequency && <> · {m.frequency}</>}
                  </li>
                ))}
              </ul>
            )}

            <div className="row">
              <button
                type="button"
                className="danger"
                onClick={() => handleDelete(p._id)}
              >
                Delete from history
              </button>
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2>Reminder history</h2>
        {data.reminders.length === 0 ? (
          <div className="tilt plain">
            <p className="muted">
              No reminders recorded yet. Once reminders are set up, each dose's
              time and whether it was marked taken or missed will appear here.
            </p>
          </div>
        ) : (
          data.reminders.map((r) => (
            <div key={r._id} className="tilt plain">
              <strong>{r.medicineName}</strong>
              {r.dose && <> · {r.dose}</>}
              <p className="muted">
                Scheduled: {formatDate(r.scheduledFor)} · Status: {r.status}
                {r.respondedAt && (
                  <> · Responded: {formatDate(r.respondedAt)}</>
                )}
              </p>
            </div>
          ))
        )}
      </section>

      <p className="footer-note">
        MediMinder supports medicine tracking and reminders. It does not replace
        medical advice. Always follow your doctor's and pharmacist's
        instructions.
      </p>
    </>
  );
}

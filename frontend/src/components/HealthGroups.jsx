import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function HealthGroups({ token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    const result = await api("/conditions/overview", { token });
    setData(result);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function moveMedicine(medicineId, conditionId) {
    setError("");
    try {
      await api(`/medicines/${medicineId}`, {
        method: "PUT",
        body: { conditionId: conditionId || null },
        token,
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!data) return null;

  function MedicineLine({ m }) {
    return (
      <li className="group-med">
        <div>
          <strong>{m.name}</strong>
          {m.dose && <span className="muted"> · {m.dose}</span>}
        </div>
        <select
          value={m.conditionId || ""}
          onChange={(e) => moveMedicine(m._id, e.target.value)}
          aria-label={`Condition for ${m.name}`}
        >
          <option value="">General</option>
          {data.conditions.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </li>
    );
  }

  const hasAnything = data.conditions.length > 0 || data.general.length > 0;

  return (
    <section>
      <div className="dash-header">
        <h2>Medicines by condition</h2>
        <Link to="/health" className="link-quiet">
          Edit health profile
        </Link>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {!hasAnything && (
        <div className="tilt plain">
          <p className="muted">
            Add medicines first, then group them by condition here.
          </p>
        </div>
      )}

      {data.conditions.map((c) => (
        <div key={c._id} className="tilt plain group-card">
          <div className="group-head">
            <h3>{c.name}</h3>
            <span className="count">{c.medicines.length}</span>
          </div>
          {c.medicines.length === 0 ? (
            <p className="muted">
              No medicines linked yet. Use the dropdown on a medicine to add it
              here.
            </p>
          ) : (
            <ul className="group-list">
              {c.medicines.map((m) => (
                <MedicineLine key={m._id} m={m} />
              ))}
            </ul>
          )}
        </div>
      ))}

      {data.general.length > 0 && (
        <div className="tilt plain group-card">
          <div className="group-head">
            <h3>General</h3>
            <span className="count">{data.general.length}</span>
          </div>
          <p className="muted">Medicines not linked to a condition.</p>
          <ul className="group-list">
            {data.general.map((m) => (
              <MedicineLine key={m._id} m={m} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

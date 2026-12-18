import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function DoctorList() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/reports/medicine-list", { token })
      .then(setData)
      .catch((err) => setError(err.message));
  }, [token]);

  if (error)
    return (
      <p className="error" role="alert">
        {error}
      </p>
    );
  if (!data) return <p className="center">Preparing your list...</p>;

  return (
    <>
      <div className="tilt plain no-print print-bar">
        <div>
          <h1>Doctor-ready medicine list</h1>
          <p className="muted">Review it, then print it or save it as a PDF.</p>
        </div>
        <div className="row">
          <button type="button" onClick={() => window.print()}>
            Print or save as PDF
          </button>
          <Link to="/dashboard" className="link-quiet">
            Back to dashboard
          </Link>
        </div>
      </div>

      <article className="sheet">
        <header className="sheet-head">
          <h2>Medicine list</h2>
          <p>
            Patient: <strong>{data.patient.name}</strong>
          </p>
          <p className="muted">
            Generated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </header>

        {data.medicines.length === 0 ? (
          <p>No active medicines on record.</p>
        ) : (
          data.medicines.map((group) => (
            <section key={group.condition} className="sheet-group">
              <h3>{group.condition}</h3>
              <table className="sheet-table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Active ingredient</th>
                    <th>Dose</th>
                    <th>Frequency</th>
                    <th>Times</th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((m, i) => (
                    <tr key={i}>
                      <td>{m.name}</td>
                      <td>{m.genericName || "-"}</td>
                      <td>{m.dose || "-"}</td>
                      <td>{m.frequency || "-"}</td>
                      <td>{m.scheduleTimes.join(", ") || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))
        )}

        <p className="sheet-note">{data.disclaimer}</p>
      </article>
    </>
  );
}

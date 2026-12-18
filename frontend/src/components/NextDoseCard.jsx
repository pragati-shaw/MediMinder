import { useEffect, useState } from "react";
import { api } from "../api.js";

// Turns a number of minutes into a short, readable phrase
function formatAway(minutes) {
  if (minutes === 0) return "due now";
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `in ${hours} h ${rest} min` : `in ${hours} h`;
}

export default function NextDoseCard({ token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await api("/dashboard/next-dose", { token });
        if (!cancelled) {
          setData(result);
          setError("");
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    load();
    // Refresh every minute so the countdown stays accurate
    const id = setInterval(load, 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [token]);

  if (error) {
    return (
      <div className="tilt plain">
        <p className="error">{error}</p>
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="tilt plain next-dose">
      <p className="next-label">Next dose</p>
      {data.next ? (
        <>
          <h2 className="next-name">
            {data.next.name}
            {data.next.dose && (
              <span className="muted"> · {data.next.dose}</span>
            )}
          </h2>
          <p className="next-meta">
            <span className="next-time">{data.next.time}</span>
            <span className="next-away">
              {formatAway(data.next.minutesAway)}
            </span>
          </p>
        </>
      ) : (
        <p className="muted">
          No scheduled doses yet. Add reminder times to a medicine to see it
          here.
        </p>
      )}
    </div>
  );
}

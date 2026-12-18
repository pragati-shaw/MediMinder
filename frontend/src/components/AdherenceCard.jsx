import { useEffect, useState } from "react";
import { api } from "../api.js";

const RANGES = [7, 30, 90];

function Ring({ value }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  const pct = value ?? 0;

  return (
    <svg
      width="140"
      height="140"
      viewBox="0 0 140 140"
      role="img"
      aria-label={value === null ? "No answered doses yet" : `${value}% taken`}
    >
      <circle
        cx="70"
        cy="70"
        r={r}
        fill="none"
        stroke="var(--line)"
        strokeWidth="12"
      />
      <circle
        cx="70"
        cy="70"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - pct / 100)}
        transform="rotate(-90 70 70)"
        style={{ transition: "stroke-dashoffset 0.8s ease" }}
      />
      <text
        x="70"
        y="78"
        textAnchor="middle"
        fontSize="26"
        fontWeight="800"
        fill="var(--ink)"
      >
        {value === null ? "–" : `${value}%`}
      </text>
    </svg>
  );
}

function DailyBars({ series }) {
  const max = Math.max(
    1,
    ...series.map((d) => d.taken + d.missed + d.unanswered),
  );
  const width = 600;
  const height = 160;
  const gap = 2;
  const barWidth = width / series.length - gap;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="bars"
      role="img"
      aria-label="Doses per day"
    >
      {series.map((day, i) => {
        let y = height;
        const x = i * (barWidth + gap);
        return ["taken", "missed", "unanswered"].map((kind) => {
          const count = day[kind];
          if (!count) return null;
          const h = (count / max) * height;
          y -= h;
          return (
            <rect
              key={`${day.date}-${kind}`}
              x={x}
              y={y}
              width={barWidth}
              height={h}
              rx="2"
              className={`bar-${kind}`}
            >
              <title>{`${day.date}: ${count} ${kind}`}</title>
            </rect>
          );
        });
      })}
    </svg>
  );
}

export default function AdherenceCard({ token }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    api(`/reports/adherence?days=${days}`, { token })
      .then(setData)
      .catch((err) => setError(err.message));
  }, [days, token]);

  if (error)
    return (
      <div className="tilt plain">
        <p className="error">{error}</p>
      </div>
    );
  if (!data)
    return (
      <div className="tilt plain">
        <p className="muted">Loading your adherence...</p>
      </div>
    );

  const { totals, rate, series, medicines } = data;
  const total = totals.taken + totals.missed + totals.unanswered;

  return (
    <div className="tilt plain">
      <div className="dash-header">
        <h2>Adherence</h2>
        <div className="segmented" role="group" aria-label="Period">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              className={days === r ? "seg active" : "seg"}
              onClick={() => setDays(r)}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <div className="adherence-top">
        <Ring value={rate} />
        <div className="stat-chips">
          <span className="stat taken">{totals.taken} taken</span>
          <span className="stat missed">{totals.missed} missed</span>
          <span className="stat unanswered">
            {totals.unanswered} unanswered
          </span>
          <p className="muted">{total} doses in this period</p>
        </div>
      </div>

      {total === 0 ? (
        <p className="muted">No doses in this period yet.</p>
      ) : (
        <>
          <DailyBars series={series} />
          <div className="legend muted">
            <span className="dot-taken" /> Taken
            <span className="dot-missed" /> Missed
            <span className="dot-unanswered" /> Unanswered
          </div>

          <table className="sheet-table adherence-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Taken</th>
                <th>Missed</th>
                <th>Unanswered</th>
              </tr>
            </thead>
            <tbody>
              {medicines.map((m) => (
                <tr key={m.name}>
                  <td>{m.name}</td>
                  <td>{m.taken}</td>
                  <td>{m.missed}</td>
                  <td>{m.unanswered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="muted small-note">
        The rate counts only doses you answered as taken or missed. Doses you
        never answered are shown as unanswered.
      </p>
    </div>
  );
}

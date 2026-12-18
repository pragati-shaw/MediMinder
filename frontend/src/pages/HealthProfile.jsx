import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function HealthProfile() {
  const { token } = useAuth();
  const [presets, setPresets] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api("/conditions", { token });
    setPresets(data.presets);
    setConditions(data.conditions);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const findPreset = (key) => conditions.find((c) => c.preset && c.key === key);
  const customList = conditions.filter((c) => !c.preset);

  async function togglePreset(preset) {
    setError("");
    setBusy(preset.key);
    try {
      const existing = findPreset(preset.key);
      if (existing) {
        await api(`/conditions/${existing._id}`, { method: "DELETE", token });
      } else {
        await api("/conditions", {
          method: "POST",
          body: { key: preset.key },
          token,
        });
      }
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function addCustom(e) {
    e.preventDefault();
    const name = custom.trim();
    if (!name) return;
    setError("");
    try {
      await api("/conditions", { method: "POST", body: { name }, token });
      setCustom("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeCustom(id) {
    setError("");
    try {
      await api(`/conditions/${id}`, { method: "DELETE", token });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="tilt plain">
        <h1>Your health profile</h1>
        <div className="notice">
          We store only the conditions you choose here. We use them to group
          your medicines on your dashboard. You can change or remove them at any
          time. Removing a condition does not delete its medicines. They move to
          "General."
        </div>
        <p className="muted">
          This is optional. You can skip it and come back later.
        </p>
      </div>

      <div className="tilt plain">
        <h2>Common conditions</h2>
        {presets.map((p) => {
          const checked = Boolean(findPreset(p.key));
          return (
            <label key={p.key} className="check-row">
              <input
                type="checkbox"
                checked={checked}
                disabled={busy === p.key}
                onChange={() => togglePreset(p)}
              />
              {p.name}
            </label>
          );
        })}
      </div>

      <div className="tilt plain">
        <h2>Other condition</h2>
        <form onSubmit={addCustom} className="row">
          <input
            placeholder="e.g. Arthritis"
            value={custom}
            maxLength={60}
            onChange={(e) => setCustom(e.target.value)}
            aria-label="Other condition name"
          />
          <button type="submit">Add</button>
        </form>

        {customList.length > 0 && (
          <ul className="med-list">
            {customList.map((c) => (
              <li key={c._id}>
                {c.name}{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() => removeCustom(c._id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

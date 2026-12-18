import { useState } from "react";
import { api } from "../api.js";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const EMPTY_ROW = {
  name: "",
  genericName: "",
  dose: "",
  frequency: "",
  scheduleTimes: "",
};

export default function PrescriptionScanner({ token, onSaved }) {
  const [file, setFile] = useState(null);
  const [step, setStep] = useState("idle"); // idle | scanning | review | saving
  const [scanId, setScanId] = useState(null);
  const [rows, setRows] = useState([]);
  const [confidence, setConfidence] = useState("");
  const [error, setError] = useState("");
  const [storeImage, setStoreImage] = useState(false);

  async function handleScan(e) {
    e.preventDefault();
    if (!file) {
      setError("Choose a prescription photo first");
      return;
    }
    setError("");
    setStep("scanning");
    try {
      const form = new FormData();
      form.append("prescription", file);
      form.append("storeImage", storeImage ? "true" : "false");

      const data = await api("/prescriptions/scan", {
        method: "POST",
        body: form,
        token,
      });
      setScanId(data.prescription._id);
      setConfidence(data.prescription.confidence);
      setRows(
        data.prescription.medicines.map((m) => ({
          name: m.name,
          genericName: m.genericName || "",
          dose: m.dose || "",
          frequency: m.frequency || "",
          scheduleTimes: (m.scheduleTimes || []).join(", "),
        })),
      );
      setStep("review");
    } catch (err) {
      setError(err.message);
      setStep("idle");
    }
  }

  function updateRow(index, field, value) {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  }

  function removeRow(index) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  function addRow() {
    setRows((prev) => [...prev, { ...EMPTY_ROW }]);
  }

  function reset() {
    setFile(null);
    setStoreImage(false);
    setRows([]);
    setScanId(null);
    setConfidence("");
    setError("");
    setStep("idle");
  }

  async function handleConfirm() {
    setError("");

    const medicines = rows
      .filter((r) => r.name.trim())
      .map((r) => ({
        name: r.name.trim(),
        genericName: r.genericName.trim().toLowerCase(),
        dose: r.dose.trim(),
        frequency: r.frequency.trim(),
        scheduleTimes: r.scheduleTimes
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }));

    if (medicines.length === 0) {
      setError("Keep at least one medicine with a name");
      return;
    }

    const badTime = medicines
      .flatMap((m) => m.scheduleTimes)
      .find((t) => !TIME_RE.test(t));
    if (badTime) {
      setError(`"${badTime}" is not a valid time. Use HH:MM, such as 08:00.`);
      return;
    }

    setStep("saving");
    try {
      await api(`/prescriptions/${scanId}/confirm`, {
        method: "POST",
        body: { medicines },
        token,
      });
      reset();
      onSaved?.();
    } catch (err) {
      setError(err.message);
      setStep("review");
    }
  }

  return (
    <div className="tilt plain">
      <h2>Scan a prescription 📷</h2>

      <div className="notice">
        The photo is sent to Google's Gemini service to read the medicines. It
        is kept on our server only if you tick the box below.
      </div>

      {step === "idle" || step === "scanning" ? (
        <form onSubmit={handleScan}>
          <label>
            Prescription photo (JPG, PNG, or WebP, up to 5 MB)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="file-input"
              onChange={(e) => setFile(e.target.files[0] || null)}
              disabled={step === "scanning"}
            />
          </label>

          <label className="consent">
            <input
              type="checkbox"
              checked={storeImage}
              onChange={(e) => setStoreImage(e.target.checked)}
              disabled={step === "scanning"}
            />
            Keep a copy of this photo in my dashboard history. Off by default.
            You can delete it at any time.
          </label>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={step === "scanning"}>
            {step === "scanning"
              ? "Reading the prescription..."
              : "Scan prescription"}
          </button>
        </form>
      ) : (
        <>
          {confidence !== "high" && (
            <div className="notice">
              The scan was {confidence} confidence. Check every field against
              the photo before saving.
            </div>
          )}

          <p className="muted">
            Review and correct the medicines below, then save them. The active
            ingredient is optional. Medicines without one are still saved.
          </p>

          {rows.map((row, i) => (
            <div key={i} className="review-row">
              <label>
                Medicine name
                <input
                  value={row.name}
                  onChange={(e) => updateRow(i, "name", e.target.value)}
                />
              </label>

              <label>
                Active ingredient (see the medicine strip or ask your
                pharmacist)
                <input
                  placeholder="e.g. atorvastatin"
                  value={row.genericName}
                  onChange={(e) => updateRow(i, "genericName", e.target.value)}
                />
              </label>

              <label>
                Dose
                <input
                  value={row.dose}
                  onChange={(e) => updateRow(i, "dose", e.target.value)}
                />
              </label>

              <label>
                Frequency
                <input
                  value={row.frequency}
                  onChange={(e) => updateRow(i, "frequency", e.target.value)}
                />
              </label>

              <label>
                Reminder times (24-hour, comma separated)
                <input
                  placeholder="08:00, 20:00"
                  value={row.scheduleTimes}
                  onChange={(e) =>
                    updateRow(i, "scheduleTimes", e.target.value)
                  }
                />
              </label>

              <div className="row">
                <button
                  type="button"
                  className="danger"
                  onClick={() => removeRow(i)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="row">
            <button type="button" className="secondary" onClick={addRow}>
              Add a row
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={step === "saving"}
            >
              {step === "saving" ? "Saving..." : "Save medicines"}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={reset}
              disabled={step === "saving"}
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  );
}

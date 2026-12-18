import { useEffect, useState } from "react";
import { api } from "../api.js";

// Converts the server's public key into the format the browser needs
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function BellIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

const supported =
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

export default function TodayDoses({ token }) {
  const [doses, setDoses] = useState([]);
  const [subscribed, setSubscribed] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadDoses() {
    const data = await api("/reminders/today", { token });
    setDoses(data.doses);
  }

  useEffect(() => {
    // Save the browser's time zone, so reminders fire at the user's local time
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    api("/reminders/timezone", {
      method: "PUT",
      body: { timeZone },
      token,
    }).catch(() => {});

    loadDoses().catch((err) => setError(err.message));

    if (supported) {
      navigator.serviceWorker
        .getRegistration("/sw.js")
        .then(async (reg) => {
          if (reg)
            setSubscribed(Boolean(await reg.pushManager.getSubscription()));
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function enableNotifications() {
    setError("");
    setMessage("");

    if (!supported) {
      setError(
        "This browser doesn't support notifications. Use Chrome on a computer or Android.",
      );
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setError(
        "Notifications are blocked. Allow them for this site in the browser's site settings, then try again.",
      );
      return;
    }

    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const { publicKey } = await api("/push/public-key", { token });
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      await api("/push/subscribe", {
        method: "POST",
        body: sub.toJSON(),
        token,
      });
      setSubscribed(true);
      setMessage("Notifications are on for this browser.");
    } catch (err) {
      setError(err.message || "Could not turn on notifications");
    }
  }

  // Removes the server record first, then the browser's own subscription
  async function disableNotifications() {
    setError("");
    setMessage("");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;

      if (sub) {
        await api("/push/subscribe", {
          method: "DELETE",
          body: { endpoint: sub.endpoint },
          token,
        });
        await sub.unsubscribe();
      }

      setSubscribed(false);
      setMessage("Notifications are off for this browser.");
    } catch (err) {
      setError(err.message || "Could not turn off notifications");
    }
  }

  async function sendTest() {
    setError("");
    setMessage("");
    try {
      const data = await api("/push/test", { method: "POST", token });
      setMessage(
        data.sent
          ? "Test notification sent. Check your screen."
          : "No browser is subscribed yet. Turn on notifications first.",
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // Taken, missed, or snooze. The server's reply tells the user what happened.
  async function respond(id, status) {
    setError("");
    setMessage("");
    try {
      const data = await api(`/reminders/${id}/respond`, {
        method: "POST",
        body: { status },
        token,
      });
      setMessage(data.message);
      await loadDoses();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="tilt plain">
      <h2>Today's reminders ⏰</h2>
      <p className="muted">
        Turn on notifications in this browser to get reminders on time. If you
        don't respond within 15 minutes, we also email you at your registered
        address.
      </p>

      {!supported && (
        <div className="notice">
          This browser can't show reminders. Use Chrome on a computer or
          Android.
        </div>
      )}

      <div className="row notify-row">
        {subscribed ? (
          <div className="notify-bell-wrap">
            <button
              type="button"
              className="notify-bell"
              onClick={disableNotifications}
              aria-label="Notifications are on. Turn off notifications"
            >
              <BellIcon />
            </button>
            <span className="notify-tip" role="tooltip">
              Turn off notifications
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={enableNotifications}
            disabled={!supported}
          >
            Turn on notifications
          </button>
        )}

        <button
          type="button"
          className="secondary"
          onClick={sendTest}
          disabled={!supported}
        >
          Send test notification
        </button>
      </div>

      {message && <p className="muted">{message}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {doses.length === 0 ? (
        <p className="muted">No doses waiting for a response.</p>
      ) : (
        doses.map((d) => (
          <div key={d._id} className="dose-row">
            <div>
              <strong>{d.medicineName}</strong>
              {d.dose && <> · {d.dose}</>}
              <div className="muted">Reminder time: {d.slotTime}</div>
            </div>
            <div className="row">
              <button type="button" onClick={() => respond(d._id, "taken")}>
                Taken
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => respond(d._id, "snooze")}
              >
                Snooze 10 min
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => respond(d._id, "missed")}
              >
                Missed
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

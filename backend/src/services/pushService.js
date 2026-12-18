import { createRequire } from "module";
import PushSubscription from "../models/PushSubscription.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

let configured = false;
function configure() {
    if (configured) return;
    const { VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
    if (!VAPID_SUBJECT || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
        throw new Error("VAPID keys are missing in .env");
    }
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    configured = true;
}

export async function sendPushToUser(userId, payload) {
    configure();

    const subscriptions = await PushSubscription.find({ userId });
    let sent = 0;

    await Promise.all(
        subscriptions.map(async (sub) => {
            try {
                await webpush.sendNotification(
                    { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
                    JSON.stringify(payload)
                );
                sent++;
            } catch (err) {
                // 404 or 410 means the browser unsubscribed, so remove the stale record
                if (err.statusCode === 404 || err.statusCode === 410) {
                    await PushSubscription.deleteOne({ _id: sub._id });
                } else {
                    console.error("Push failed:", err.statusCode, err.body);
                }
            }
        })
    );

    return sent;
}
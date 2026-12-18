import PushSubscription from "../models/PushSubscription.js";
import { sendPushToUser } from "../services/pushService.js";

// GET /api/push/public-key
export function getPublicKey(req, res) {
    res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
}

// POST /api/push/subscribe
// Body is the browser's PushSubscription object: { endpoint, keys: { p256dh, auth } }
export async function subscribe(req, res, next) {
    try {
        const { endpoint, keys } = req.body;
        if (!endpoint || !keys?.p256dh || !keys?.auth) {
            return res.status(400).json({ message: "Invalid notification subscription" });
        }

        await PushSubscription.findOneAndUpdate(
            { endpoint },
            { userId: req.userId, endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
            { upsert: true }
        );

        res.status(201).json({ message: "Notifications turned on" });
    } catch (err) {
        next(err);
    }
}

// DELETE /api/push/subscribe
// Body: { endpoint } identifies which browser to remove
export async function unsubscribe(req, res, next) {
    try {
        const { endpoint } = req.body;
        if (!endpoint) {
            return res.status(400).json({ message: "Missing subscription endpoint" });
        }

        // Only removes a subscription that belongs to the logged-in user
        await PushSubscription.deleteOne({ endpoint, userId: req.userId });

        res.json({ message: "Notifications turned off" });
    } catch (err) {
        next(err);
    }
}
// POST /api/push/test
export async function sendTest(req, res, next) {
    try {
        const sent = await sendPushToUser(req.userId, {
            title: "MediMinder test",
            body: "Notifications are working.",
            tag: "test",
            url: "/medicines",
        });
        res.json({ sent });
    } catch (err) {
        next(err);
    }
}
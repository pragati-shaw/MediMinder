import DoseLog from "../models/DoseLog.js";
import Medicine from "../models/Medicine.js";
import { sendReminderEmail } from "./emailService.js";
import { sendPushToUser } from "./pushService.js";
import { isDueNow, localParts } from "./timeService.js";

const WINDOW_MINUTES = 30; // a dose is due for 30 minutes after its time, so late scheduler runs still catch it
const EMAIL_AFTER_MINUTES = 15; // email if the user hasn't responded after this long
const MISSED_AFTER_HOURS = 4; // unanswered doses are marked missed after this long

export async function runReminders(now = new Date()) {
    const result = { created: 0, pushed: 0, emailed: 0, missed: 0 };

    // 1. Create doses for medicines whose time has just started (in each user's time zone)
    const medicines = await Medicine.find({ active: true, "scheduleTimes.0": { $exists: true } }).populate(
        "userId",
        "timeZone"
    );

    for (const medicine of medicines) {
        const user = medicine.userId;
        if (!user) continue;

        const { date, minutes } = localParts(user.timeZone || "UTC", now);

        for (const time of medicine.scheduleTimes) {
            if (!isDueNow(time, minutes, WINDOW_MINUTES)) continue;
            try {
                await DoseLog.create({
                    userId: user._id,
                    medicineId: medicine._id,
                    slotKey: `${medicine._id}|${date}|${time}`,
                    slotTime: time,
                    scheduledFor: now,
                    status: "pending",
                });
                result.created++;
            } catch (err) {
                if (err.code !== 11000) throw err; // 11000 = this dose already exists, which is fine
            }
        }
    }

    // 2. Send the push notification for doses that haven't had one yet
    const due = await DoseLog.find({
        status: "pending",
        pushSentAt: null,
        // Snoozed doses wait until their snooze time has passed
        $or: [{ snoozedUntil: null }, { snoozedUntil: { $lte: now } }],
    }).populate("medicineId", "name dose");
    
    for (const dose of due) {
        try {
            const name = dose.medicineId?.name || "your medicine";
            const dosePart = dose.medicineId?.dose ? ` (${dose.medicineId.dose})` : "";

            await sendPushToUser(dose.userId, {
                title: "Time to take your medicine",
                body: `${name}${dosePart} · ${dose.slotTime}`,
                tag: String(dose._id),
                url: "/medicines",
            });

            // Set even if the user has no browser subscribed, so the email fallback still runs
            await DoseLog.updateOne({ _id: dose._id }, { pushSentAt: now });
            result.pushed++;
        } catch (err) {
            console.error("Reminder push error:", err.message);
        }
    }

    // 3. Email the user if they haven't responded after the grace period
    const cutoff = new Date(now.getTime() - EMAIL_AFTER_MINUTES * 60 * 1000);
    const unanswered = await DoseLog.find({
        status: "pending",
        emailSentAt: null,
        pushSentAt: { $lte: cutoff },
    })
        .populate("medicineId", "name dose")
        .populate("userId", "name email");

    for (const dose of unanswered) {
        if (!dose.userId?.email) continue;
        try {
            await sendReminderEmail({
                user: dose.userId,
                medicine: dose.medicineId || { name: "your medicine" },
                time: dose.slotTime,
            });
            await DoseLog.updateOne({ _id: dose._id }, { emailSentAt: now });
            result.emailed++;
        } catch (err) {
            console.error("Reminder email error:", err.message);
        }
    }

    // 4. Mark very old unanswered doses as missed, so they don't pile up
    const missedCutoff = new Date(now.getTime() - MISSED_AFTER_HOURS * 60 * 60 * 1000);
    const marked = await DoseLog.updateMany(
        { status: "pending", scheduledFor: { $lte: missedCutoff } },
        { status: "missed" }
    );
    result.missed = marked.modifiedCount;
    return result;
}
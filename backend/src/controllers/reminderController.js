import crypto from "crypto";
import { z } from "zod";
import DoseLog from "../models/DoseLog.js";
import User from "../models/User.js";
import { runReminders } from "../services/reminderService.js";
import { isValidTimeZone } from "../services/timeService.js";

// Compares the secret in constant time, so the check doesn't leak information through timing
function secretMatches(given) {
    const expected = process.env.CRON_SECRET;
    if (!expected || !given) return false;
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// POST /api/reminders/run  (called by GitHub Actions, not by users)
export async function runDueReminders(req, res, next) {
    try {
        if (!secretMatches(req.get("x-cron-secret"))) {
            return res.status(401).json({ message: "Not allowed" });
        }
        const result = await runReminders();
        res.json(result);
    } catch (err) {
        next(err);
    }
}

// GET /api/reminders/today
// Doses from the last 24 hours that are still waiting for a response
export async function getTodayDoses(req, res, next) {
    try {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const doses = await DoseLog.find({
            userId: req.userId,
            status: "pending",
            scheduledFor: { $gte: since },
        })
            .sort({ scheduledFor: -1 })
            .limit(20)
            .populate("medicineId", "name dose");

        res.json({
            doses: doses.map((d) => ({
                _id: d._id,
                medicineName: d.medicineId?.name || "Removed medicine",
                dose: d.medicineId?.dose || "",
                slotTime: d.slotTime,
                scheduledFor: d.scheduledFor,
            })),
        });
    } catch (err) {
        next(err);
    }
}

const respondSchema = z.object({ status: z.enum(["taken", "missed", "snooze"]) });

const SNOOZE_MINUTES = 10;
const MAX_SNOOZES = 3;

// POST /api/reminders/:id/respond
export async function respondToDose(req, res, next) {
    try {
        const { status } = respondSchema.parse(req.body);

        const dose = await DoseLog.findOne({ _id: req.params.id, userId: req.userId });
        if (!dose) return res.status(404).json({ message: "Reminder not found" });

        if (dose.status !== "pending") {
            return res.status(409).json({ message: "This dose is already answered" });
        }

        if (status === "snooze") {
            if (dose.snoozeCount >= MAX_SNOOZES) {
                return res.status(400).json({
                    message: "You can snooze a dose up to 3 times. Please mark it taken or missed.",
                });
            }
            dose.snoozeCount += 1;
            dose.snoozedUntil = new Date(Date.now() + SNOOZE_MINUTES * 60 * 1000);
            // Clearing these makes the scheduler send a fresh push, and the email timer restarts from it
            dose.pushSentAt = null;
            dose.emailSentAt = null;
            await dose.save();
            return res.json({
                message: `Snoozed for ${SNOOZE_MINUTES} minutes`,
                snoozedUntil: dose.snoozedUntil,
            });
        }

        dose.status = status;
        dose.respondedAt = new Date();
        await dose.save();
        res.json({ message: `Marked as ${status}` });
    } catch (err) {
        next(err);
    }
}
const timeZoneSchema = z.object({
    timeZone: z.string().max(60).refine(isValidTimeZone, "Unknown time zone"),
});

// PUT /api/reminders/timezone
export async function setTimeZone(req, res, next) {
    try {
        const { timeZone } = timeZoneSchema.parse(req.body);
        await User.updateOne({ _id: req.userId }, { timeZone });
        res.json({ timeZone });
    } catch (err) {
        next(err);
    }
}
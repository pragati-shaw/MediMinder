import Condition from "../models/Condition.js";
import DoseLog from "../models/DoseLog.js";
import Medicine from "../models/Medicine.js";
import User from "../models/User.js";
import { localParts } from "../services/timeService.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const DISCLAIMER =
    "Prepared from MediMinder records. Information entered by the patient or read from a photo may contain errors. Check it against the original prescription and medicine strips. This list does not replace advice from your doctor or pharmacist.";

// GET /api/reports/adherence?days=30
// Counts Taken, Missed, and Unanswered doses over the chosen period, in the user's time zone
export async function getAdherence(req, res, next) {
    try {
        const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 90);
        const user = await User.findById(req.userId);
        const timeZone = user?.timeZone || "UTC";
        const now = Date.now();
        const since = new Date(now - days * DAY_MS);

        const doses = await DoseLog.find({
            userId: req.userId,
            scheduledFor: { $gte: since },
        }).populate("medicineId", "name");

        const totals = { taken: 0, missed: 0, unanswered: 0 };
        const perDay = new Map();
        const perMedicine = new Map();

        for (const d of doses) {
            const key = d.status === "taken" ? "taken" : d.status === "missed" ? "missed" : "unanswered";
            totals[key] += 1;

            const day = localParts(timeZone, d.scheduledFor).date;
            if (!perDay.has(day)) perDay.set(day, { taken: 0, missed: 0, unanswered: 0 });
            perDay.get(day)[key] += 1;

            const name = d.medicineId?.name || "Removed medicine";
            if (!perMedicine.has(name)) perMedicine.set(name, { taken: 0, missed: 0, unanswered: 0 });
            perMedicine.get(name)[key] += 1;
        }

        // One entry per day, so the chart has no gaps
        const series = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = localParts(timeZone, new Date(now - i * DAY_MS)).date;
            series.push({ date, ...(perDay.get(date) || { taken: 0, missed: 0, unanswered: 0 }) });
        }

        const answered = totals.taken + totals.missed;

        res.json({
            days,
            timeZone,
            totals,
            rate: answered ? Math.round((totals.taken / answered) * 100) : null,
            series,
            medicines: [...perMedicine.entries()]
                .map(([name, counts]) => ({ name, ...counts }))
                .sort((a, b) => a.name.localeCompare(b.name)),
        });
    } catch (err) {
        next(err);
    }
}

// GET /api/reports/medicine-list
// Active medicines grouped by condition, with General last
export async function getMedicineList(req, res, next) {
    try {
        const [user, medicines] = await Promise.all([
            User.findById(req.userId),
            Medicine.find({ userId: req.userId, active: true })
                .populate("conditionId", "name")
                .sort({ name: 1 }),
        ]);
        if (!user) return res.status(404).json({ message: "User not found" });

        const groups = new Map();
        for (const m of medicines) {
            const label = m.conditionId?.name || "General";
            if (!groups.has(label)) groups.set(label, []);
            groups.get(label).push({
                name: m.name,
                genericName: m.genericName,
                dose: m.dose,
                frequency: m.frequency,
                scheduleTimes: m.scheduleTimes,
            });
        }

        const ordered = [...groups.entries()]
            .sort(([a], [b]) => (a === "General") - (b === "General") || a.localeCompare(b))
            .map(([condition, items]) => ({ condition, items }));

        res.json({
            patient: { name: user.name },
            generatedAt: new Date(),
            medicines: ordered,
            disclaimer: DISCLAIMER,
        });
    } catch (err) {
        next(err);
    }
}
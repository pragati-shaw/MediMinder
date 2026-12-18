import DoseLog from "../models/DoseLog.js";
import Prescription from "../models/Prescription.js";
import User from "../models/User.js";
import Medicine from "../models/Medicine.js";
import { findNextDose } from "../services/nextDoseService.js";

const HISTORY_LIMIT = 20;

function toPrescriptionSummary(p) {
    return {
        _id: p._id,
        status: p.status,
        confidence: p.confidence,
        medicines: p.medicines,
        createdAt: p.createdAt,
        confirmedAt: p.confirmedAt,
        hasImage: Boolean(p.imageType),
    };
}

function toReminderSummary(d) {
    return {
        _id: d._id,
        medicineName: d.medicineId?.name || "Removed medicine",
        dose: d.medicineId?.dose || "",
        scheduledFor: d.scheduledFor,
        status: d.status,
        respondedAt: d.respondedAt,
    };
}

// GET /api/dashboard
export async function getDashboard(req, res, next) {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const [prescriptions, doses] = await Promise.all([
            Prescription.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(HISTORY_LIMIT),
            DoseLog.find({ userId: req.userId })
                .sort({ scheduledFor: -1 })
                .limit(HISTORY_LIMIT)
                .populate("medicineId", "name dose"),
        ]);

        res.json({
            user: user.toSafeJSON(),
            prescriptions: prescriptions.map(toPrescriptionSummary),
            reminders: doses.map(toReminderSummary),
        });
    } catch (err) {
        next(err);
    }
}
// GET /api/dashboard/next-dose
export async function getNextDose(req, res, next) {
    try {
        const user = await User.findById(req.userId);
        const timeZone = user?.timeZone || "UTC";

        const medicines = await Medicine.find({
            userId: req.userId,
            active: true,
            "scheduleTimes.0": { $exists: true },
        });

        res.json({ next: findNextDose(medicines, timeZone), timeZone });
    } catch (err) {
        next(err);
    }
}
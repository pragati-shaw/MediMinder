import mongoose from "mongoose";
import { z } from "zod";
import Medicine from "../models/Medicine.js";
import Condition from "../models/Condition.js";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/; // 00:00 to 23:59

// Fields for creating a medicine. Only name is required.
const medicineBase = z.object({
    name: z.string().trim().min(1, "Medicine name is required").max(120),
    dose: z.string().trim().max(50).optional(),
    frequency: z.string().trim().max(100).optional(),
    scheduleTimes: z
        .array(z.string().regex(timeRegex, "Times must use HH:MM format, e.g. 08:00"))
        .max(10)
        .optional(),
    notes: z.string().trim().max(500).optional(),
    active: z.boolean().optional(),
});

const createSchema = medicineBase;
// partial() makes every field optional, so an update only changes the fields you send
const updateSchema = medicineBase
    .extend({ conditionId: z.string().nullable().optional() })
    .partial();
// Reject malformed ids before they reach the database
function requireValidId(id) {
    if (!mongoose.isValidObjectId(id)) {
        const err = new Error("Invalid medicine id");
        err.status = 400;
        throw err;
    }
}

// GET /api/medicines
export async function listMedicines(req, res, next) {
    try {
        const medicines = await Medicine.find({ userId: req.userId }).sort({ createdAt: -1 });
        res.json({ medicines });
    } catch (err) {
        next(err);
    }
}

// POST /api/medicines
export async function createMedicine(req, res, next) {
    try {
        const data = createSchema.parse(req.body);
        const medicine = await Medicine.create({ ...data, userId: req.userId });
        res.status(201).json({ medicine });
    } catch (err) {
        next(err);
    }
}

export async function updateMedicine(req, res, next) {
    try {
        requireValidId(req.params.id);
        const { conditionId, ...fields } = updateSchema.parse(req.body);
        const update = { ...fields };

        if (conditionId !== undefined) {
            if (!conditionId) {
                update.conditionId = null;
            } else {
                requireValidId(conditionId);
                const owned = await Condition.exists({ _id: conditionId, userId: req.userId });
                if (!owned) return res.status(404).json({ message: "Condition not found" });
                update.conditionId = conditionId;
            }
        }

        const medicine = await Medicine.findOneAndUpdate(
            { _id: req.params.id, userId: req.userId },
            update,
            { returnDocument: "after", runValidators: true }
        );

        if (!medicine) return res.status(404).json({ message: "Medicine not found" });
        res.json({ medicine });
    } catch (err) {
        next(err);
    }
}

// DELETE /api/medicines/:id
export async function deleteMedicine(req, res, next) {
    try {
        requireValidId(req.params.id);
        const result = await Medicine.deleteOne({ _id: req.params.id, userId: req.userId });

        if (result.deletedCount === 0) {
            return res.status(404).json({ message: "Medicine not found" });
        }
        res.json({ message: "Medicine deleted" });
    } catch (err) {
        next(err);
    }
}
import mongoose from "mongoose";
import { z } from "zod";
import Condition from "../models/Condition.js";
import Medicine from "../models/Medicine.js";

// The preset list lives on the server so the app and the API always agree
export const PRESETS = [
    { key: "diabetes", name: "Diabetes" },
    { key: "high-blood-pressure", name: "High blood pressure" },
    { key: "high-cholesterol", name: "High cholesterol" },
    { key: "heart-disease", name: "Heart disease" },
    { key: "asthma", name: "Asthma" },
    { key: "thyroid", name: "Thyroid disorder" },
    { key: "kidney-disease", name: "Kidney disease" },
];

const addSchema = z.union([
    z.object({ key: z.string().min(1) }),
    z.object({ name: z.string().trim().min(1, "Enter a condition name").max(60) }),
]);

function requireValidId(id) {
    if (!mongoose.isValidObjectId(id)) {
        const err = new Error("Invalid condition id");
        err.status = 400;
        throw err;
    }
}

// GET /api/conditions
export async function listConditions(req, res, next) {
    try {
        const conditions = await Condition.find({ userId: req.userId }).sort({ name: 1 });
        res.json({ presets: PRESETS, conditions });
    } catch (err) {
        next(err);
    }
}

// POST /api/conditions  (body: { key } for a preset, or { name } for a custom condition)
export async function addCondition(req, res, next) {
    try {
        const data = addSchema.parse(req.body);

        if ("key" in data) {
            const preset = PRESETS.find((p) => p.key === data.key);
            if (!preset) return res.status(400).json({ message: "Unknown condition" });

            // Upsert so pressing the checkbox twice never creates a duplicate
            const condition = await Condition.findOneAndUpdate(
                { userId: req.userId, key: preset.key },
                { userId: req.userId, key: preset.key, name: preset.name, preset: true },
                { upsert: true, returnDocument: "after" }
            );
            return res.status(201).json({ condition });
        }

        const condition = await Condition.create({
            userId: req.userId,
            name: data.name,
            preset: false,
        });
        res.status(201).json({ condition });
    } catch (err) {
        next(err);
    }
}

// DELETE /api/conditions/:id
// Medicines linked to it are moved to "General". They are never deleted.
export async function removeCondition(req, res, next) {
    try {
        requireValidId(req.params.id);

        const condition = await Condition.findOne({ _id: req.params.id, userId: req.userId });
        if (!condition) return res.status(404).json({ message: "Condition not found" });

        await Medicine.updateMany(
            { userId: req.userId, conditionId: condition._id },
            { conditionId: null }
        );
        await condition.deleteOne();

        res.json({ message: "Condition removed. Its medicines are now in General." });
    } catch (err) {
        next(err);
    }
}

// GET /api/conditions/overview
// Medicines grouped by condition, plus the General group
export async function getOverview(req, res, next) {
    try {
        const [conditions, medicines] = await Promise.all([
            Condition.find({ userId: req.userId }).sort({ name: 1 }),
            Medicine.find({ userId: req.userId, active: true }).sort({ name: 1 }),
        ]);

        const groups = new Map(
            conditions.map((c) => [
                c._id.toString(),
                { _id: c._id, name: c.name, preset: c.preset, medicines: [] },
            ])
        );
        const general = [];

        for (const m of medicines) {
            const item = {
                _id: m._id,
                name: m.name,
                dose: m.dose,
                frequency: m.frequency,
                conditionId: m.conditionId ? m.conditionId.toString() : null,
            };
            const group = m.conditionId && groups.get(m.conditionId.toString());
            if (group) group.medicines.push(item);
            else general.push(item);
        }

        res.json({ conditions: [...groups.values()], general });
    } catch (err) {
        next(err);
    }
}
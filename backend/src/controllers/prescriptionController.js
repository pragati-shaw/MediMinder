import mongoose from "mongoose";
import { z } from "zod";
import Medicine from "../models/Medicine.js";
import Prescription from "../models/Prescription.js";
import { extractMedicinesFromImage } from "../services/prescriptionService.js";

const MAX_HISTORY = 20;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const confirmSchema = z.object({
    medicines: z
        .array(
            z.object({
                name: z.string().trim().min(1, "Medicine name is required").max(120),
                genericName: z.string().trim().max(120).optional(),
                dose: z.string().trim().max(50).optional(),
                frequency: z.string().trim().max(100).optional(),
                scheduleTimes: z
                    .array(z.string().regex(timeRegex, "Times must use HH:MM format"))
                    .max(10)
                    .optional(),
            })
        )
        .min(1, "Add at least one medicine"),
});

function requireValidId(id) {
    if (!mongoose.isValidObjectId(id)) {
        const err = new Error("Invalid prescription id");
        err.status = 400;
        throw err;
    }
}

// Keeps only the newest 20 prescriptions for a user. Removing one also removes its stored photo.
async function trimHistory(userId) {
    const extra = await Prescription.find({ userId })
        .sort({ createdAt: -1 })
        .skip(MAX_HISTORY)
        .select("_id");

    if (extra.length > 0) {
        await Prescription.deleteMany({ _id: { $in: extra.map((p) => p._id) } });
    }
}

// POST /api/prescriptions/scan
export async function scanPrescription(req, res, next) {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Choose a prescription photo first" });
        }

        const result = await extractMedicinesFromImage(req.file.buffer, req.file.mimetype);
        const keepPhoto = req.body.storeImage === "true";

        const created = await Prescription.create({
            userId: req.userId,
            medicines: result.medicines,
            confidence: result.confidence,
            status: "draft",
            ...(keepPhoto ? { imageType: req.file.mimetype, imageData: req.file.buffer } : {}),
        });

        await trimHistory(req.userId);

        // Never send the raw image bytes back in the JSON response
        const { imageData, ...prescription } = created.toObject();
        res.status(201).json({ prescription: { ...prescription, hasImage: keepPhoto } });
    } catch (err) {
        next(err);
    }
}

// POST /api/prescriptions/:id/confirm
export async function confirmPrescription(req, res, next) {
    try {
        requireValidId(req.params.id);

        const prescription = await Prescription.findOne({ _id: req.params.id, userId: req.userId });
        if (!prescription) {
            return res.status(404).json({ message: "Prescription not found" });
        }
        if (prescription.status === "confirmed") {
            return res.status(409).json({ message: "These medicines are already saved" });
        }

        const data = confirmSchema.parse(req.body);

        await Medicine.insertMany(
            data.medicines.map((m) => ({
                ...m,
                genericName: (m.genericName || "").toLowerCase(),
                userId: req.userId,
            }))
        );

        prescription.medicines = data.medicines.map((m) => ({
            ...m,
            genericName: (m.genericName || "").toLowerCase(),
        }));
        prescription.status = "confirmed";
        prescription.confirmedAt = new Date();
        await prescription.save();

        res.status(201).json({ message: "Medicines saved" });
    } catch (err) {
        next(err);
    }
}

// GET /api/prescriptions/:id/image
// The image is private: only the owner's token can fetch it, and browsers are told not to cache it.
export async function getPrescriptionImage(req, res, next) {
    try {
        requireValidId(req.params.id);

        const prescription = await Prescription.findOne({
            _id: req.params.id,
            userId: req.userId,
        }).select("+imageData imageType");

        if (!prescription || !prescription.imageData) {
            return res.status(404).json({ message: "No stored photo for this prescription" });
        }

        res.set("Content-Type", prescription.imageType);
        res.set("Cache-Control", "private, no-store");
        res.send(prescription.imageData);
    } catch (err) {
        next(err);
    }
}
// DELETE /api/prescriptions/:id
// Removes the scan record and its photo. Medicines already saved are kept.
export async function deletePrescription(req, res, next) {
    try {
        requireValidId(req.params.id);

        const result = await Prescription.deleteOne({ _id: req.params.id, userId: req.userId });
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: "Prescription not found" });
        }

        res.json({ message: "Removed from your history. Medicines already saved are kept." });
    } catch (err) {
        next(err);
    }
}
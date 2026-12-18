import mongoose from "mongoose";

const doseLogSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        medicineId: { type: mongoose.Schema.Types.ObjectId, ref: "Medicine", required: true },
        // Unique key for one medicine, one day, and one time. Prevents duplicate reminders.
        slotKey: { type: String, required: true, unique: true },
        slotTime: { type: String, required: true }, // "HH:MM" in the user's time zone
        scheduledFor: { type: Date, required: true },
        status: { type: String, enum: ["pending", "taken", "missed"], default: "pending" },
        pushSentAt: { type: Date, default: null },
        emailSentAt: { type: Date, default: null },
        respondedAt: { type: Date, default: null },
        // Snooze: the push is held back until snoozedUntil, and at most 3 snoozes are allowed
        snoozeCount: { type: Number, default: 0 },
        snoozedUntil: { type: Date, default: null },
    },
    { timestamps: true }
);

doseLogSchema.index({ status: 1, scheduledFor: 1 });

export default mongoose.model("DoseLog", doseLogSchema);
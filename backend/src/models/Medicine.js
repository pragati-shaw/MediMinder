import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        name: { type: String, required: true, trim: true },
        // Active ingredient, used for interaction checks. Confirmed by the user, not trusted automatically.
        genericName: { type: String, trim: true, lowercase: true, default: "" },
        dose: { type: String, trim: true, default: "" },
        frequency: { type: String, trim: true, default: "" },
        scheduleTimes: { type: [String], default: [] }, // "HH:MM" strings
        notes: { type: String, trim: true, default: "" },
        conditionId: { type: mongoose.Schema.Types.ObjectId, ref: "Condition", default: null, index: true },
        active: { type: Boolean, default: true },
    },
    { timestamps: true }
);

export default mongoose.model("Medicine", medicineSchema);
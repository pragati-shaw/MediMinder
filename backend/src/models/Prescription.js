import mongoose from "mongoose";

// One medicine as extracted from the photo. Not saved as a Medicine until the user confirms.
const draftMedicineSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        genericName: { type: String, trim: true, lowercase: true, default: "" },
        dose: { type: String, trim: true, default: "" },
        frequency: { type: String, trim: true, default: "" },
        scheduleTimes: { type: [String], default: [] },
    },
    { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        status: { type: String, enum: ["draft", "confirmed"], default: "draft" },
        medicines: { type: [draftMedicineSchema], default: [] },
        confidence: { type: String, enum: ["high", "medium", "low"], default: "low" },
        confirmedAt: { type: Date, default: null },

        // Filled only when the user ticks "keep a copy of this photo".
        imageType: { type: String, default: "" },
        // select: false keeps the image out of normal queries, so lists stay fast.
        imageData: { type: Buffer, default: null, select: false },
    },
    { timestamps: true }
);

prescriptionSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Prescription", prescriptionSchema);
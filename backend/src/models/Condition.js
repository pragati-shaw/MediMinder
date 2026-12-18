import mongoose from "mongoose";

const conditionSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        // Preset key such as "diabetes". Empty for custom conditions.
        key: { type: String, default: "" },
        name: { type: String, required: true, trim: true, maxlength: 60 },
        preset: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// A user can't add the same condition name twice
conditionSchema.index({ userId: 1, name: 1 }, { unique: true });

export default mongoose.model("Condition", conditionSchema);
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        passwordHash: { type: String, required: true },
        timeZone: { type: String, default: "UTC" },
    },
    { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
    return { id: this._id.toString(), name: this.name, email: this.email };
};

export default mongoose.model("User", userSchema);
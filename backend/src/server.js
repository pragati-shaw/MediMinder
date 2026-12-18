import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import medicineRoutes from "./routes/medicines.js";
import prescriptionRoutes from "./routes/prescriptions.js";
import dashboardRoutes from "./routes/dashboard.js";
import pushRoutes from "./routes/push.js";
import reminderRoutes from "./routes/reminders.js";
import { runReminders } from "./services/reminderService.js";
import conditionRoutes from "./routes/condition.js";
import reportRoutes from "./routes/reports.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/push", pushRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/conditions", conditionRoutes);
app.use("/api/reports", reportRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set in .env");
    process.exit(1);
}

connectDB()
    .then(() => {
        app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
    })
    .catch((err) => {
        console.error("Failed to connect to MongoDB:", err.message);
        process.exit(1);
    });
// Local testing: runs the reminder check at the start of every minute,
// so reminders fire on the exact minute. Set LOCAL_SCHEDULER=true in backend/.env.
// Leave it out in production.
if (process.env.LOCAL_SCHEDULER === "true") {
    const tick = async () => {
        try {
            const result = await runReminders();
            if (result.created || result.pushed || result.emailed || result.missed) {
                console.log(new Date().toLocaleTimeString(), "Reminders:", result);
            }
        } catch (err) {
            console.error("Reminder check failed:", err.message);
        }
    };

    // Wait until the next whole minute, then run every 60 seconds from there
    const msToNextMinute = 60000 - (Date.now() % 60000);
    setTimeout(() => {
        tick();
        setInterval(tick, 60000);
    }, msToNextMinute);

    console.log("Local reminder scheduler is on (runs on the exact minute)");
}
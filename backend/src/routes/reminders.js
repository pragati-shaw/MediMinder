import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
    runDueReminders,
    getTodayDoses,
    respondToDose,
    setTimeZone,
} from "../controllers/reminderController.js";

const router = Router();
// The scheduler uses a secret header, not a user login, so this route is defined before requireAuth
router.post("/run", runDueReminders);

router.use(requireAuth);
router.get("/today", getTodayDoses);
router.post("/:id/respond", respondToDose);
router.put("/timezone", setTimeZone);

export default router;
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getDashboard } from "../controllers/dashboardController.js";
import { getNextDose } from "../controllers/dashboardController.js";

const router = Router();

router.use(requireAuth);
router.get("/", getDashboard);
router.get("/next-dose", getNextDose);

export default router;
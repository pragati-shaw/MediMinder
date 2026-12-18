import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getAdherence, getMedicineList } from "../controllers/reportController.js";

const router = Router();

router.use(requireAuth);
router.get("/adherence", getAdherence);
router.get("/medicine-list", getMedicineList);

export default router;
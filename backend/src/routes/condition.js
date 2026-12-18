import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
    listConditions,
    addCondition,
    removeCondition,
    getOverview,
} from "../controllers/conditionController.js";

const router = Router();

router.use(requireAuth);
router.get("/", listConditions);
router.get("/overview", getOverview);
router.post("/", addCondition);
router.delete("/:id", removeCondition);

export default router;
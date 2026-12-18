import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
    listMedicines,
    createMedicine,
    updateMedicine,
    deleteMedicine,
} from "../controllers/medicineController.js";

const router = Router();

// Every route below requires a valid token
router.use(requireAuth);

router.get("/", listMedicines);
router.post("/", createMedicine);
router.put("/:id", updateMedicine);
router.delete("/:id", deleteMedicine);

export default router;
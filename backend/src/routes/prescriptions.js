import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { uploadPrescription } from "../middleware/upload.js";
import {
    scanPrescription,
    confirmPrescription,
    getPrescriptionImage,
    deletePrescription,
} from "../controllers/prescriptionController.js";

const router = Router();

router.use(requireAuth);

router.post("/scan", uploadPrescription, scanPrescription);
router.post("/:id/confirm", confirmPrescription);
router.get("/:id/image", getPrescriptionImage);
router.delete("/:id", deletePrescription);

export default router;
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getPublicKey, subscribe, unsubscribe, sendTest } from "../controllers/pushController.js";

const router = Router();

router.use(requireAuth);
router.get("/public-key", getPublicKey);
router.post("/subscribe", subscribe);
router.delete("/subscribe", unsubscribe);
router.post("/test", sendTest);

export default router;
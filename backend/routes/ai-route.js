import express from "express";
import {
    naturalLanguageQuery,
    getAnomalies,
    getBusinessRecommendations,
} from "../controllers/ai-controller.js";
import { protectRoute } from "../middleware/auth-middleware.js";
import { projectOwnerRoute } from "../middleware/auth-middleware.js";

const router = express.Router({ mergeParams: true });

router.use(protectRoute, projectOwnerRoute);

router.post("/query", naturalLanguageQuery);
router.get("/anomalies", getAnomalies);
router.get("/recommendations", getBusinessRecommendations);

export default router;
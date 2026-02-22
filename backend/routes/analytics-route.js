import express from "express";
import {
    getProjectOverview,
    getRevenueTimeSeries,
    getChurnAnalytics,
    getMarketingAnalytics,
    getSalesAnalytics,
} from "../controllers/analytics-controller.js";
import { protectRoute } from "../middleware/auth-middleware.js";
import { projectOwnerRoute } from "../middleware/auth-middleware.js";

const router = express.Router({ mergeParams: true });

router.use(protectRoute, projectOwnerRoute);

router.get("/overview", getProjectOverview);
router.get("/revenue", getRevenueTimeSeries);
router.get("/churn", getChurnAnalytics);
router.get("/marketing", getMarketingAnalytics);
router.get("/sales", getSalesAnalytics);

export default router;
import express from "express";
import {
    getProjectKPIs,
    updateKPI,
    refreshKPIs,
    createCustomKPI,
    toggleKPIVisibility,
} from "../controllers/kpi-controller.js";
import { protectRoute } from "../middleware/auth-middleware.js";
import { projectOwnerRoute } from "../middleware/auth-middleware.js";

const router = express.Router({ mergeParams: true });

router.use(protectRoute, projectOwnerRoute);

router.get("/", getProjectKPIs);
router.post("/", createCustomKPI);
router.post("/refresh", refreshKPIs);

router.put("/:kpiId", updateKPI);
router.patch("/:kpiId/visibility", toggleKPIVisibility);

export default router;
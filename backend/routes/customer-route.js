import express from "express";
import {
    getCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomerInsights,
    recomputeRiskScores,
} from "../controllers/customer-controller.js";
import { protectRoute } from "../middleware/auth-middleware.js";
import { projectOwnerRoute } from "../middleware/auth-middleware.js";

const router = express.Router({ mergeParams: true });

router.use(protectRoute, projectOwnerRoute);

router.get("/", getCustomers);
router.post("/", createCustomer);
router.post("/recompute-risk", recomputeRiskScores);

router.get("/:customerId", getCustomerById);
router.put("/:customerId", updateCustomer);
router.delete("/:customerId", deleteCustomer);
router.get("/:customerId/insights", getCustomerInsights);

export default router;
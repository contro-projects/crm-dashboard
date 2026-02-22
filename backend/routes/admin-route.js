import express from "express";
import {
    getAllUsers,
    getUserWithProjects,
    updateUserRole,
    deactivateUser,
    getPlatformAnalytics,
} from "../controllers/admin-controller.js";
import { protectRoute, adminRoute } from "../middleware/auth-middleware.js";

const router = express.Router();

router.use(protectRoute, adminRoute);

router.get("/users", getAllUsers);
router.get("/users/:userId", getUserWithProjects);
router.put("/users/:userId/role", updateUserRole);
router.patch("/users/:userId/deactivate", deactivateUser);
router.get("/analytics", getPlatformAnalytics);

export default router;
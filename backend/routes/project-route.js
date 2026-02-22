import express from "express";
import {
    createProject,
    getUserProjects,
    getProjectById,
    updateProject,
    deleteProject,
    getProjectSummary,
} from "../controllers/project-controller.js";
import { protectRoute } from "../middleware/auth-middleware.js";
import { projectOwnerRoute } from "../middleware/auth-middleware.js";

const router = express.Router();

router.use(protectRoute);

router.get("/", getUserProjects);
router.post("/", createProject);

router.get("/:projectId", projectOwnerRoute, getProjectById);
router.put("/:projectId", projectOwnerRoute, updateProject);
router.delete("/:projectId", projectOwnerRoute, deleteProject);
router.get("/:projectId/summary", projectOwnerRoute, getProjectSummary);

export default router;
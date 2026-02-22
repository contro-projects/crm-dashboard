import express from "express";
import { getTemplateController } from "../controllers/ai-controller.js";
import { getAllTemplates, getTemplateById } from "../services/template-service.js";
import { protectRoute } from "../middleware/auth-middleware.js";

const router = express.Router();

router.use(protectRoute);

router.get("/", async (req, res) => {
    try {
        const templates = await getAllTemplates();
        res.json({ templates });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

router.get("/:templateId", async (req, res) => {
    try {
        const template = await getTemplateById(req.params.templateId);
        if (!template) return res.status(404).json({ message: "Template not found" });
        res.json(template);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

export default router;
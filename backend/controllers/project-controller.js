import Project from "../models/project-model.js";
import KPI from "../models/kpi-model.js";
import { seedProjectKPIs } from "../services/kpi-engine.js";
import { getTemplateById } from "../services/template-service.js";
import mongoose from "mongoose";

export const createProject = async (req, res) => {
    try {
        const { name, description, industry, templateId } = req.body;

        const project = await Project.create({
            name,
            description,
            industry: industry || "other",
            owner: req.user._id,
            templateId: templateId || null,
        });

        // Seed default KPIs from template or global defaults
        await seedProjectKPIs(project._id, industry, templateId);

        res.status(201).json(project);
    } catch (error) {
        console.log("Error in createProject:", error.message);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getUserProjects = async (req, res) => {
    try {
        const projects = await Project.find({ owner: req.user._id })
            .sort({ createdAt: -1 })
            .lean();
        res.json({ projects });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getProjectById = async (req, res) => {
    try {
        const project = await Project.findById(req.params.projectId)
            .populate("owner", "name email")
            .populate("templateId", "name industry")
            .lean();

        if (!project) return res.status(404).json({ message: "Project not found" });

        res.json(project);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const updateProject = async (req, res) => {
    try {
        const { name, description, industry, settings } = req.body;

        const updated = await Project.findByIdAndUpdate(
            req.params.projectId,
            {
                name: name ?? req.project.name,
                description: description ?? req.project.description,
                industry: industry ?? req.project.industry,
                settings: settings ?? req.project.settings,
            },
            { new: true }
        );

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const deleteProject = async (req, res) => {
    try {
        await Project.findByIdAndDelete(req.params.projectId);

        // Cascade delete related data
        const Customer = (await import("../models/customer-model.js")).default;
        const KPI = (await import("../models/kpi-model.js")).default;
        const Deal = (await import("../models/deal-model.js")).default;
        const Transaction = (await import("../models/transaction-model.js")).default;
        const Activity = (await import("../models/activity-model.js")).default;

        await Promise.all([
            Customer.deleteMany({ project: req.params.projectId }),
            KPI.deleteMany({ project: req.params.projectId }),
            Deal.deleteMany({ project: req.params.projectId }),
            Transaction.deleteMany({ project: req.params.projectId }),
            Activity.deleteMany({ project: req.params.projectId }),
        ]);

        res.json({ message: "Project and all related data deleted" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getProjectSummary = async (req, res) => {
    try {
        const projectId = req.params.projectId;
        const pid = new mongoose.Types.ObjectId(projectId);

        const Customer = (await import("../models/customer-model.js")).default;
        const Deal = (await import("../models/deal-model.js")).default;
        const Transaction = (await import("../models/transaction-model.js")).default;

        const [totalCustomers, totalDeals, revenueData, riskCounts] = await Promise.all([
            Customer.countDocuments({ project: projectId }),
            Deal.countDocuments({ project: projectId }),
            Transaction.aggregate([
                { $match: { project: pid, type: "revenue" } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
            Customer.aggregate([
                { $match: { project: pid } },
                { $group: { _id: "$riskLevel", count: { $sum: 1 } } },
            ]),
        ]);

        res.json({
            totalCustomers,
            totalDeals,
            totalRevenue: revenueData[0]?.total || 0,
            riskBreakdown: riskCounts,
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
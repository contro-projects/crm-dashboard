import KPI from "../models/kpi-model.js";
import { computeKPI, seedProjectKPIs } from "../services/kpi-engine.js";

export const getProjectKPIs = async (req, res) => {
    try {
        const { projectId } = req.params;
        const kpis = await KPI.find({ project: projectId, isVisible: true }).sort({ sortOrder: 1 }).lean();
        res.json({ kpis });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const updateKPI = async (req, res) => {
    try {
        const { kpiId } = req.params;
        const { name, timeframe, filters, aggregation } = req.body;

        const kpi = await KPI.findByIdAndUpdate(
            kpiId,
            { name, timeframe, filters, aggregation },
            { new: true, runValidators: true }
        );

        if (!kpi) return res.status(404).json({ message: "KPI not found" });

        // Recompute immediately after edit
        const { value, previousValue, changePercent } = await computeKPI(kpi);
        kpi.currentValue = value;
        kpi.previousValue = previousValue;
        kpi.changePercent = changePercent;
        kpi.lastComputedAt = new Date();
        await kpi.save();

        res.json(kpi);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const refreshKPIs = async (req, res) => {
    try {
        const { projectId } = req.params;
        const kpis = await KPI.find({ project: projectId });

        const updates = await Promise.all(
            kpis.map(async (kpi) => {
                const { value, previousValue, changePercent } = await computeKPI(kpi);
                kpi.currentValue = value;
                kpi.previousValue = previousValue;
                kpi.changePercent = changePercent;
                kpi.lastComputedAt = new Date();
                return kpi.save();
            })
        );

        res.json({ message: `${updates.length} KPIs refreshed` });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const createCustomKPI = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { key, name, category, description, timeframe, aggregation, unit } = req.body;

        const kpi = await KPI.create({
            project: projectId,
            key,
            name,
            category,
            description,
            timeframe,
            aggregation,
            unit,
            isCustom: true,
        });

        res.status(201).json(kpi);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const toggleKPIVisibility = async (req, res) => {
    try {
        const { kpiId } = req.params;
        const kpi = await KPI.findById(kpiId);
        if (!kpi) return res.status(404).json({ message: "KPI not found" });
        kpi.isVisible = !kpi.isVisible;
        await kpi.save();
        res.json(kpi);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
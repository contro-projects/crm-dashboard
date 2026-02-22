import path from "path";
import fs from "fs";
import { parseCSV } from "../services/csv-parser.js";
import { runCleaningPipeline } from "../services/cleaning-engine.js";
import { detectMissingValues, aiMapCSVFields } from "../services/ai-service.js";
import { categorizeToCRM } from "../services/categorization-engine.js";
import Project from "../models/project-model.js";

export const uploadDataset = async (req, res) => {
    try {
        const { projectId } = req.params;

        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const project = await Project.findById(projectId);
        if (!project) return res.status(404).json({ message: "Project not found" });

        // Parse raw CSV
        const rawData = await parseCSV(req.file.path);

        // ── Step 2: Rule-based cleaning ──────────────────────────────────
        const { cleanedData, cleaningLog } = runCleaningPipeline(rawData);

        // ── Step 3: AI missing-value suggestions ─────────────────────────
        const suggestions = await detectMissingValues(cleanedData);

        // Register dataset on project
        const datasetEntry = {
            filename: req.file.filename,
            originalName: req.file.originalname,
            rowCount: cleanedData.length,
            status: "cleaned",
            cleaningLog,
            suggestionLog: suggestions,
        };

        project.datasets.push(datasetEntry);
        await project.save();

        const datasetId = project.datasets[project.datasets.length - 1]._id;

        // Clean up temp file
        fs.unlinkSync(req.file.path);

        res.status(201).json({
            datasetId,
            rowCount: cleanedData.length,
            cleaningLog,
            suggestions,
            preview: cleanedData.slice(0, 10),
        });
    } catch (error) {
        console.log("Error in uploadDataset:", error.message);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const applySuggestions = async (req, res) => {
    try {
        const { projectId, datasetId } = req.params;
        const { selectedIndices, applyAll } = req.body; // applyAll: bool, selectedIndices: number[]

        const project = await Project.findById(projectId);
        if (!project) return res.status(404).json({ message: "Project not found" });

        const dataset = project.datasets.id(datasetId);
        if (!dataset) return res.status(404).json({ message: "Dataset not found" });

        const toApply = applyAll
            ? dataset.suggestionLog
            : dataset.suggestionLog.filter((_, i) => selectedIndices.includes(i));

        toApply.forEach((s) => {
            s.applied = true;
            s.appliedAt = new Date();
        });

        await project.save();

        res.json({ message: `${toApply.length} suggestions applied`, applied: toApply });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const categorizeDataset = async (req, res) => {
    try {
        const { projectId, datasetId } = req.params;

        const project = await Project.findById(projectId);
        if (!project) return res.status(404).json({ message: "Project not found" });

        const dataset = project.datasets.id(datasetId);
        if (!dataset) return res.status(404).json({ message: "Dataset not found" });

        // ── Step 4: Categorize into canonical CRM objects ─────────────────
        const result = await categorizeToCRM(project._id, dataset);

        dataset.status = "categorized";
        await project.save();

        res.json({
            message: "Data categorized into CRM objects",
            summary: result,
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getDatasets = async (req, res) => {
    try {
        const { projectId } = req.params;
        const project = await Project.findById(projectId).select("datasets").lean();
        if (!project) return res.status(404).json({ message: "Project not found" });
        res.json({ datasets: project.datasets });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const aiMapFields = async (req, res) => {
    try {
        const { columns, sampleData } = req.body;

        if (!columns || !Array.isArray(columns)) {
            return res.status(400).json({ message: "columns array is required" });
        }

        if (!sampleData || !Array.isArray(sampleData)) {
            return res.status(400).json({ message: "sampleData array is required" });
        }

        const result = await aiMapCSVFields(columns, sampleData);
        res.json(result);
    } catch (error) {
        console.error("AI field mapping error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
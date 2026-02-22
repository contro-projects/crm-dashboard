import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, "Project name is required"], trim: true },
        description: { type: String, default: "" },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        industry: {
            type: String,
            enum: [
                "healthcare", "it_services", "saas", "ecommerce", "real_estate",
                "agency", "manufacturing", "consulting", "education", "logistics",
                "fintech", "subscription", "local_retail", "marketing_agency",
                "coaching", "other"
            ],
            default: "other",
        },
        templateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Template",
            default: null,
        },
        status: {
            type: String,
            enum: ["active", "archived", "processing"],
            default: "active",
        },
        // Holds all uploaded & cleaned datasets for the project
        datasets: [
            {
                filename: String,
                originalName: String,
                uploadedAt: { type: Date, default: Date.now },
                rowCount: { type: Number, default: 0 },
                status: {
                    type: String,
                    enum: ["raw", "cleaned", "categorized"],
                    default: "raw",
                },
                cleaningLog: [
                    {
                        action: String,
                        count: Number,
                        field: String,
                        timestamp: { type: Date, default: Date.now },
                    },
                ],
                suggestionLog: [
                    {
                        field: String,
                        missingCount: Number,
                        suggestedValue: String,
                        confidence: Number,
                        reasoning: String,
                        applied: { type: Boolean, default: false },
                        appliedAt: { type: Date, default: null },
                    },
                ],
            },
        ],
        // Editable KPI overrides for the project
        kpiConfig: [
            {
                kpiKey: String,
                name: String,
                timeframe: String,
                filters: mongoose.Schema.Types.Mixed,
                aggregation: String,
                isCustom: { type: Boolean, default: false },
            },
        ],
        settings: {
            currency: { type: String, default: "USD" },
            timezone: { type: String, default: "UTC" },
            dateFormat: { type: String, default: "YYYY-MM-DD" },
        },
    },
    { timestamps: true }
);

const Project = mongoose.model("Project", projectSchema);
export default Project;
import mongoose from "mongoose";

const kpiSchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
        key: { type: String, required: true },           // e.g. "monthly_revenue"
        name: { type: String, required: true },
        category: {
            type: String,
            enum: ["sales", "marketing", "retention", "engagement"],
            required: true,
        },
        description: { type: String, default: "" },
        // Editable fields
        timeframe: {
            type: String,
            enum: ["daily", "weekly", "monthly", "quarterly", "yearly", "all_time"],
            default: "monthly",
        },
        filters: { type: mongoose.Schema.Types.Mixed, default: {} },
        aggregation: {
            type: String,
            enum: ["sum", "avg", "count", "rate", "min", "max"],
            default: "sum",
        },
        unit: {
            type: String,
            enum: ["currency", "percentage", "number", "days"],
            default: "number",
        },
        // Cached computed value (refreshed by the KPI engine)
        currentValue: { type: Number, default: null },
        previousValue: { type: Number, default: null },
        changePercent: { type: Number, default: null },
        lastComputedAt: { type: Date, default: null },
        isCustom: { type: Boolean, default: false },
        isVisible: { type: Boolean, default: true },
        sortOrder: { type: Number, default: 0 },
    },
    { timestamps: true }
);

kpiSchema.index({ project: 1, key: 1 }, { unique: true });

const KPI = mongoose.model("KPI", kpiSchema);
export default KPI;
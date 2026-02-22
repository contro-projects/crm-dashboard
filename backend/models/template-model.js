import mongoose from "mongoose";

const templateSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        industry: { type: String, required: true },
        description: { type: String, default: "" },
        isBuiltIn: { type: Boolean, default: true },

        // Predefined KPIs for this template
        kpis: [
            {
                key: String,
                name: String,
                category: { type: String, enum: ["sales", "marketing", "retention", "engagement"] },
                description: String,
                formula: String,         // human-readable formula
                aggregation: String,     // sum | avg | count | rate
                timeframe: String,       // monthly | weekly | quarterly
                unit: String,            // currency | percentage | number
            },
        ],

        // Predefined canonical objects relevant to this industry
        objects: [
            {
                type: {
                    type: String,
                    enum: ["leads", "customers", "deals", "transactions", "marketing_spend", "churn", "activities"],
                },
                label: String,
                isRequired: { type: Boolean, default: true },
            },
        ],

        // Suggested custom fields for this industry
        suggestedFields: [
            {
                name: String,
                label: String,
                type: {
                    type: String,
                    enum: ["id", "datetime", "enum", "integer", "float", "currency", "percentage", "email", "tags", "text"],
                },
                options: [String],       // for enum fields
                isRequired: { type: Boolean, default: false },
            },
        ],

        // Common stage values for this industry
        defaultStages: [String],
    },
    { timestamps: true }
);

const Template = mongoose.model("Template", templateSchema);
export default Template;
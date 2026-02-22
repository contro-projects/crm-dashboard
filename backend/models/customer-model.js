import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
    {
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
            index: true,
        },

        // ── Basic Information ─────────────────────────────────────────────
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            trim: true,
            lowercase: true,
            validate: {
                validator: (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
                message: "Invalid email address",
            },
        },
        phone: { type: String, default: "" },
        industry: { type: String, default: "" },
        segment: { type: String, default: "" },
        location: { type: String, default: "" },
        status: {
            type: String,
            enum: ["lead", "prospect", "active", "churned", "inactive"],
            default: "lead",
        },
        customerSince: { type: Date, default: null },
        tags: [{ type: String }],

        // ── Revenue Summary ───────────────────────────────────────────────
        totalRevenue: { type: Number, default: 0, min: 0 },
        lastPaymentDate: { type: Date, default: null },
        averageOrderValue: { type: Number, default: 0 },
        lifetimeValue: { type: Number, default: 0 },
        subscriptionPlan: { type: String, default: "" },

        // ── Deal Summary ──────────────────────────────────────────────────
        totalDeals: { type: Number, default: 0 },
        wonDeals: { type: Number, default: 0 },
        lostDeals: { type: Number, default: 0 },
        openDeals: { type: Number, default: 0 },
        winRate: { type: Number, default: 0, min: 0, max: 100 }, // percentage

        // ── Engagement Summary ────────────────────────────────────────────
        totalActivities: { type: Number, default: 0 },
        lastContactDate: { type: Date, default: null },
        supportTickets: { type: Number, default: 0 },
        avgResponseTimeDays: { type: Number, default: 0 },

        // ── Churn & Risk Indicators ───────────────────────────────────────
        churnStatus: { type: Boolean, default: false },
        churnDate: { type: Date, default: null },
        daysSinceLastActivity: { type: Number, default: 0 },
        daysSinceLastPayment: { type: Number, default: 0 },
        stuckDeals: { type: Number, default: 0 },

        // ── Risk Score (computed) ─────────────────────────────────────────
        riskLevel: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "low",
        },
        riskScore: { type: Number, default: 0, min: 0, max: 100 },
        riskReasons: [{ type: String }],

        // ── AI Insights (stored after generation) ─────────────────────────
        aiInsights: [
            {
                text: String,
                type: {
                    type: String,
                    enum: ["engagement", "payment", "deal", "churn", "general"],
                },
                generatedAt: { type: Date, default: Date.now },
            },
        ],
        aiNextActions: [
            {
                action: String,
                priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
                generatedAt: { type: Date, default: Date.now },
            },
        ],
        aiInsightsUpdatedAt: { type: Date, default: null },

        // ── Source tracking ───────────────────────────────────────────────
        sourceDataset: { type: String, default: "" }, // which upload this came from
        externalId: { type: String, default: "" },    // original ID from source data
    },
    { timestamps: true }
);

// Compound index for fast per-project queries
customerSchema.index({ project: 1, email: 1 });
customerSchema.index({ project: 1, status: 1 });
customerSchema.index({ project: 1, riskLevel: 1 });

const Customer = mongoose.model("Customer", customerSchema);
export default Customer;
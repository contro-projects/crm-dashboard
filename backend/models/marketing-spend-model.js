import mongoose from "mongoose";

const marketingSpendSchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
        channel: {
            type: String,
            enum: ["google_ads", "facebook_ads", "email", "seo", "events", "referral", "other"],
            default: "other",
        },
        campaign: { type: String, default: "" },
        amount: { type: Number, required: true, min: 0 },
        currency: { type: String, default: "USD" },
        date: { type: Date, required: true },
        impressions: { type: Number, default: 0 },
        clicks: { type: Number, default: 0 },
        conversions: { type: Number, default: 0 },
        revenue: { type: Number, default: 0 }, // revenue attributed to this spend
        externalId: { type: String, default: "" },
    },
    { timestamps: true }
);

marketingSpendSchema.index({ project: 1, date: -1 });

const MarketingSpend = mongoose.model("MarketingSpend", marketingSpendSchema);
export default MarketingSpend;
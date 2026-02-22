import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
        customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
        deal: { type: mongoose.Schema.Types.ObjectId, ref: "Deal", default: null },
        type: {
            type: String,
            enum: ["revenue", "refund", "subscription", "one_time", "marketing_spend"],
            default: "revenue",
        },
        amount: { type: Number, required: true },
        currency: { type: String, default: "USD" },
        date: { type: Date, required: true },
        description: { type: String, default: "" },
        status: {
            type: String,
            enum: ["paid", "pending", "failed", "refunded"],
            default: "paid",
        },
        externalId: { type: String, default: "" },
        source: { type: String, default: "" }, // stripe, csv, manual
    },
    { timestamps: true }
);

transactionSchema.index({ project: 1, date: -1 });
transactionSchema.index({ project: 1, customer: 1 });

const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
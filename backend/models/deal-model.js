import mongoose from "mongoose";

const dealSchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
        customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
        name: { type: String, required: true },
        value: { type: Number, default: 0, min: 0 },
        currency: { type: String, default: "USD" },
        stage: {
            type: String,
            enum: ["prospecting", "qualified", "proposal", "negotiation", "closed_won", "closed_lost"],
            default: "prospecting",
        },
        closeDate: { type: Date, default: null },
        probability: { type: Number, default: 0, min: 0, max: 100 },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        // Track when stage last changed to detect stuck deals
        stageChangedAt: { type: Date, default: Date.now },
        isStuck: { type: Boolean, default: false },     // stuck if > 20 days in same stage
        notes: { type: String, default: "" },
        source: { type: String, default: "" },
        externalId: { type: String, default: "" },
    },
    { timestamps: true }
);

dealSchema.index({ project: 1, customer: 1 });
dealSchema.index({ project: 1, stage: 1 });

const Deal = mongoose.model("Deal", dealSchema);
export default Deal;
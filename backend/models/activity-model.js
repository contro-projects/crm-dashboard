import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
        customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
        deal: { type: mongoose.Schema.Types.ObjectId, ref: "Deal", default: null },
        type: {
            type: String,
            enum: ["call", "email", "meeting", "note", "task", "support_ticket", "demo", "follow_up"],
            default: "note",
        },
        subject: { type: String, default: "" },
        description: { type: String, default: "" },
        date: { type: Date, required: true },
        outcome: { type: String, default: "" },
        durationMinutes: { type: Number, default: 0 },
        performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        externalId: { type: String, default: "" },
    },
    { timestamps: true }
);

activitySchema.index({ project: 1, customer: 1 });
activitySchema.index({ project: 1, date: -1 });

const Activity = mongoose.model("Activity", activitySchema);
export default Activity;
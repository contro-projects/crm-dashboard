import KPI from "../models/kpi-model.js";
import Customer from "../models/customer-model.js";
import Deal from "../models/deal-model.js";
import Transaction from "../models/transaction-model.js";
import Activity from "../models/activity-model.js";
import mongoose from "mongoose";

const toObjId = (id) => new mongoose.Types.ObjectId(id.toString());

// ── 11 Standard KPI Definitions ───────────────────────────────────────────

const STANDARD_KPIS = [
    // Sales (4)
    {
        key: "total_revenue", name: "Total Revenue", category: "sales",
        description: "Sum of all paid transactions", aggregation: "sum", unit: "currency", timeframe: "monthly",
    },
    {
        key: "avg_deal_value", name: "Avg Deal Value", category: "sales",
        description: "Average value of won deals", aggregation: "avg", unit: "currency", timeframe: "monthly",
    },
    {
        key: "win_rate", name: "Win Rate", category: "sales",
        description: "Closed-won / (closed-won + closed-lost)", aggregation: "rate", unit: "percentage", timeframe: "monthly",
    },
    {
        key: "pipeline_value", name: "Pipeline Value", category: "sales",
        description: "Total value of all open deals", aggregation: "sum", unit: "currency", timeframe: "all_time",
    },

    // Marketing (3)
    {
        key: "total_marketing_spend", name: "Marketing Spend", category: "marketing",
        description: "Total marketing expenditure", aggregation: "sum", unit: "currency", timeframe: "monthly",
    },
    {
        key: "roas", name: "ROAS", category: "marketing",
        description: "Return on Ad Spend = attributed revenue / spend", aggregation: "rate", unit: "number", timeframe: "monthly",
    },
    {
        key: "cac", name: "CAC", category: "marketing",
        description: "Customer Acquisition Cost = spend / new customers", aggregation: "rate", unit: "currency", timeframe: "monthly",
    },

    // Retention (2)
    {
        key: "churn_rate", name: "Churn Rate", category: "retention",
        description: "% of customers churned in period", aggregation: "rate", unit: "percentage", timeframe: "monthly",
    },
    {
        key: "avg_ltv", name: "Avg LTV", category: "retention",
        description: "Average Customer Lifetime Value", aggregation: "avg", unit: "currency", timeframe: "all_time",
    },

    // Engagement (2)
    {
        key: "total_activities", name: "Total Activities", category: "engagement",
        description: "All logged activities in period", aggregation: "count", unit: "number", timeframe: "monthly",
    },
    {
        key: "avg_response_time", name: "Avg Response Time (days)", category: "engagement",
        description: "Average days to respond to customer", aggregation: "avg", unit: "days", timeframe: "monthly",
    },
];

// ── Seed KPIs when a project is created ──────────────────────────────────────

export const seedProjectKPIs = async (projectId, industry, templateId) => {
    const kpiDocs = STANDARD_KPIS.map((k, i) => ({
        ...k,
        project: projectId,
        sortOrder: i,
        isCustom: false,
    }));

    await KPI.insertMany(kpiDocs, { ordered: false });
};

// ── Date range helper ─────────────────────────────────────────────────────────

const getDateRange = (timeframe) => {
    const end = new Date();
    const start = new Date();

    switch (timeframe) {
        case "daily": start.setDate(start.getDate() - 1); break;
        case "weekly": start.setDate(start.getDate() - 7); break;
        case "monthly": start.setMonth(start.getMonth() - 1); break;
        case "quarterly": start.setMonth(start.getMonth() - 3); break;
        case "yearly": start.setFullYear(start.getFullYear() - 1); break;
        case "all_time": start.setFullYear(2000); break;
        default: start.setMonth(start.getMonth() - 1);
    }

    return { start, end };
};

const getPreviousDateRange = (timeframe) => {
    const { start: curStart } = getDateRange(timeframe);
    const prevEnd = new Date(curStart);
    const prevStart = new Date(curStart);

    switch (timeframe) {
        case "daily": prevStart.setDate(prevStart.getDate() - 1); break;
        case "weekly": prevStart.setDate(prevStart.getDate() - 7); break;
        case "monthly": prevStart.setMonth(prevStart.getMonth() - 1); break;
        case "quarterly": prevStart.setMonth(prevStart.getMonth() - 3); break;
        case "yearly": prevStart.setFullYear(prevStart.getFullYear() - 1); break;
        default: prevStart.setMonth(prevStart.getMonth() - 1);
    }

    return { start: prevStart, end: prevEnd };
};

// ── Individual KPI Calculators ─────────────────────────────────────────────────

const calculators = {
    total_revenue: async (projectId, timeframe, filters) => {
        const { start, end } = getDateRange(timeframe);
        const { start: pStart, end: pEnd } = getPreviousDateRange(timeframe);
        const pid = toObjId(projectId);

        const [cur, prev] = await Promise.all([
            Transaction.aggregate([
                { $match: { project: pid, date: { $gte: start, $lte: end }, type: "revenue", status: "paid" } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
            Transaction.aggregate([
                { $match: { project: pid, date: { $gte: pStart, $lte: pEnd }, type: "revenue", status: "paid" } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
        ]);

        return { value: cur[0]?.total || 0, previousValue: prev[0]?.total || 0 };
    },

    avg_deal_value: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);
        const { start: pStart, end: pEnd } = getPreviousDateRange(timeframe);

        const [cur, prev] = await Promise.all([
            Deal.aggregate([
                { $match: { project: pid, stage: "closed_won", updatedAt: { $gte: start, $lte: end } } },
                { $group: { _id: null, avg: { $avg: "$value" } } },
            ]),
            Deal.aggregate([
                { $match: { project: pid, stage: "closed_won", updatedAt: { $gte: pStart, $lte: pEnd } } },
                { $group: { _id: null, avg: { $avg: "$value" } } },
            ]),
        ]);

        return { value: cur[0]?.avg || 0, previousValue: prev[0]?.avg || 0 };
    },

    win_rate: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);

        const deals = await Deal.find({
            project: pid,
            stage: { $in: ["closed_won", "closed_lost"] },
            updatedAt: { $gte: start, $lte: end },
        }).lean();

        const won = deals.filter((d) => d.stage === "closed_won").length;
        const total = deals.length;
        const value = total > 0 ? (won / total) * 100 : 0;
        return { value, previousValue: 0 };
    },

    pipeline_value: async (projectId) => {
        const pid = toObjId(projectId);
        const result = await Deal.aggregate([
            { $match: { project: pid, stage: { $nin: ["closed_won", "closed_lost"] } } },
            { $group: { _id: null, total: { $sum: "$value" } } },
        ]);
        return { value: result[0]?.total || 0, previousValue: 0 };
    },

    total_marketing_spend: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);
        const { start: pStart, end: pEnd } = getPreviousDateRange(timeframe);

        const [cur, prev] = await Promise.all([
            (await import("../models/marketing-spend-model.js")).default.aggregate([
                { $match: { project: pid, date: { $gte: start, $lte: end } } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
            (await import("../models/marketing-spend-model.js")).default.aggregate([
                { $match: { project: pid, date: { $gte: pStart, $lte: pEnd } } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
        ]);

        return { value: cur[0]?.total || 0, previousValue: prev[0]?.total || 0 };
    },

    roas: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);
        const MS = (await import("../models/marketing-spend-model.js")).default;

        const data = await MS.aggregate([
            { $match: { project: pid, date: { $gte: start, $lte: end } } },
            { $group: { _id: null, spend: { $sum: "$amount" }, revenue: { $sum: "$revenue" } } },
        ]);

        const spend = data[0]?.spend || 0;
        const revenue = data[0]?.revenue || 0;
        return { value: spend > 0 ? revenue / spend : 0, previousValue: 0 };
    },

    cac: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);
        const MS = (await import("../models/marketing-spend-model.js")).default;

        const [spendData, newCustomers] = await Promise.all([
            MS.aggregate([
                { $match: { project: pid, date: { $gte: start, $lte: end } } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
            Customer.countDocuments({ project: pid, createdAt: { $gte: start, $lte: end } }),
        ]);

        const spend = spendData[0]?.total || 0;
        return { value: newCustomers > 0 ? spend / newCustomers : 0, previousValue: 0 };
    },

    churn_rate: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);

        const [churned, total] = await Promise.all([
            Customer.countDocuments({ project: pid, churnStatus: true, churnDate: { $gte: start, $lte: end } }),
            Customer.countDocuments({ project: pid }),
        ]);

        return { value: total > 0 ? (churned / total) * 100 : 0, previousValue: 0 };
    },

    avg_ltv: async (projectId) => {
        const pid = toObjId(projectId);
        const result = await Customer.aggregate([
            { $match: { project: pid } },
            { $group: { _id: null, avg: { $avg: "$lifetimeValue" } } },
        ]);
        return { value: result[0]?.avg || 0, previousValue: 0 };
    },

    total_activities: async (projectId, timeframe) => {
        const pid = toObjId(projectId);
        const { start, end } = getDateRange(timeframe);
        const { start: pStart, end: pEnd } = getPreviousDateRange(timeframe);

        const [cur, prev] = await Promise.all([
            Activity.countDocuments({ project: pid, date: { $gte: start, $lte: end } }),
            Activity.countDocuments({ project: pid, date: { $gte: pStart, $lte: pEnd } }),
        ]);

        return { value: cur, previousValue: prev };
    },

    avg_response_time: async (projectId) => {
        const pid = toObjId(projectId);
        const result = await Customer.aggregate([
            { $match: { project: pid, avgResponseTimeDays: { $gt: 0 } } },
            { $group: { _id: null, avg: { $avg: "$avgResponseTimeDays" } } },
        ]);
        return { value: result[0]?.avg || 0, previousValue: 0 };
    },
};

// ── Public: compute a single KPI ─────────────────────────────────────────────

export const computeKPI = async (kpi) => {
    const calculator = calculators[kpi.key];
    if (!calculator) return { value: 0, previousValue: 0, changePercent: 0 };

    const { value, previousValue } = await calculator(kpi.project.toString(), kpi.timeframe, kpi.filters);
    const changePercent = previousValue > 0 ? ((value - previousValue) / previousValue) * 100 : 0;

    return { value, previousValue, changePercent };
};
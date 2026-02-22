import Customer from "../models/customer-model.js";
import Deal from "../models/deal-model.js";
import Transaction from "../models/transaction-model.js";
import Activity from "../models/activity-model.js";
import MarketingSpend from "../models/marketing-spend-model.js";
import mongoose from "mongoose";

const toObjId = (id) => new mongoose.Types.ObjectId(id);

export const getProjectOverview = async (req, res) => {
    try {
        const { projectId } = req.params;
        const pid = toObjId(projectId);

        const [
            totalCustomers,
            activeCustomers,
            churnedCustomers,
            totalDeals,
            revenueData,
            dealsByStage,
            riskBreakdown,
            recentActivity,
        ] = await Promise.all([
            Customer.countDocuments({ project: pid }),
            Customer.countDocuments({ project: pid, status: "active" }),
            Customer.countDocuments({ project: pid, churnStatus: true }),
            Deal.countDocuments({ project: pid }),
            Transaction.aggregate([
                { $match: { project: pid, type: "revenue", status: "paid" } },
                { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
            ]),
            Deal.aggregate([
                { $match: { project: pid } },
                { $group: { _id: "$stage", count: { $sum: 1 }, value: { $sum: "$value" } } },
            ]),
            Customer.aggregate([
                { $match: { project: pid } },
                { $group: { _id: "$riskLevel", count: { $sum: 1 } } },
            ]),
            Activity.find({ project: pid }).sort({ date: -1 }).limit(10).populate("customer", "name email").lean(),
        ]);

        res.json({
            customers: { total: totalCustomers, active: activeCustomers, churned: churnedCustomers },
            deals: { total: totalDeals, byStage: dealsByStage },
            revenue: { total: revenueData[0]?.total || 0, transactionCount: revenueData[0]?.count || 0 },
            riskBreakdown,
            recentActivity,
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getRevenueTimeSeries = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { period = "monthly", startDate, endDate } = req.query;
        const pid = toObjId(projectId);

        const start = startDate ? new Date(startDate) : new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate) : new Date();

        const groupFormat = period === "daily" ? "%Y-%m-%d" : period === "weekly" ? "%Y-%U" : "%Y-%m";

        const data = await Transaction.aggregate([
            { $match: { project: pid, date: { $gte: start, $lte: end }, type: "revenue", status: "paid" } },
            {
                $group: {
                    _id: { $dateToString: { format: groupFormat, date: "$date" } },
                    revenue: { $sum: "$amount" },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        res.json({ period, data });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getChurnAnalytics = async (req, res) => {
    try {
        const { projectId } = req.params;
        const pid = toObjId(projectId);

        const [churnByMonth, totalChurned, totalCustomers] = await Promise.all([
            Customer.aggregate([
                { $match: { project: pid, churnStatus: true, churnDate: { $ne: null } } },
                {
                    $group: {
                        _id: { $dateToString: { format: "%Y-%m", date: "$churnDate" } },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
            Customer.countDocuments({ project: pid, churnStatus: true }),
            Customer.countDocuments({ project: pid }),
        ]);

        const churnRate = totalCustomers > 0 ? ((totalChurned / totalCustomers) * 100).toFixed(2) : 0;

        res.json({ churnByMonth, totalChurned, totalCustomers, churnRate: parseFloat(churnRate) });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getMarketingAnalytics = async (req, res) => {
    try {
        const { projectId } = req.params;
        const pid = toObjId(projectId);

        const data = await MarketingSpend.aggregate([
            { $match: { project: pid } },
            {
                $group: {
                    _id: "$channel",
                    totalSpend: { $sum: "$amount" },
                    totalRevenue: { $sum: "$revenue" },
                    totalConversions: { $sum: "$conversions" },
                    totalClicks: { $sum: "$clicks" },
                    totalImpressions: { $sum: "$impressions" },
                },
            },
        ]);

        const enriched = data.map((d) => ({
            ...d,
            roas: d.totalSpend > 0 ? (d.totalRevenue / d.totalSpend).toFixed(2) : 0,
            cpc: d.totalClicks > 0 ? (d.totalSpend / d.totalClicks).toFixed(2) : 0,
            conversionRate: d.totalClicks > 0 ? ((d.totalConversions / d.totalClicks) * 100).toFixed(2) : 0,
        }));

        res.json({ byChannel: enriched });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getSalesAnalytics = async (req, res) => {
    try {
        const { projectId } = req.params;
        const pid = toObjId(projectId);

        const [pipeline, winLoss, avgDealValue] = await Promise.all([
            Deal.aggregate([
                { $match: { project: pid } },
                { $group: { _id: "$stage", count: { $sum: 1 }, totalValue: { $sum: "$value" } } },
            ]),
            Deal.aggregate([
                { $match: { project: pid, stage: { $in: ["closed_won", "closed_lost"] } } },
                { $group: { _id: "$stage", count: { $sum: 1 }, totalValue: { $sum: "$value" } } },
            ]),
            Deal.aggregate([
                { $match: { project: pid, stage: "closed_won" } },
                { $group: { _id: null, avg: { $avg: "$value" } } },
            ]),
        ]);

        const won = winLoss.find((d) => d._id === "closed_won");
        const lost = winLoss.find((d) => d._id === "closed_lost");
        const totalClosed = (won?.count || 0) + (lost?.count || 0);
        const winRate = totalClosed > 0 ? (((won?.count || 0) / totalClosed) * 100).toFixed(1) : 0;

        res.json({
            pipeline,
            won: won || { count: 0, totalValue: 0 },
            lost: lost || { count: 0, totalValue: 0 },
            winRate: parseFloat(winRate),
            avgDealValue: avgDealValue[0]?.avg || 0,
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
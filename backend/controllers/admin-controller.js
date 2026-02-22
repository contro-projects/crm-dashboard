import User from "../models/user-model.js";
import Project from "../models/project-model.js";
import Customer from "../models/customer-model.js";
import Transaction from "../models/transaction-model.js";

export const getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 50, search } = req.query;
        const filter = {};
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [users, total] = await Promise.all([
            User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
            User.countDocuments(filter),
        ]);

        res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getUserWithProjects = async (req, res) => {
    try {
        const { userId } = req.params;
        const [user, projects] = await Promise.all([
            User.findById(userId).select("-password").lean(),
            Project.find({ owner: userId }).lean(),
        ]);

        if (!user) return res.status(404).json({ message: "User not found" });

        res.json({ user, projects });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const updateUserRole = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!["user", "admin"].includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const user = await User.findByIdAndUpdate(userId, { role }, { new: true }).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const deactivateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await User.findByIdAndUpdate(userId, { isActive: false }, { new: true }).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({ message: "User deactivated", user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getPlatformAnalytics = async (req, res) => {
    try {
        const [totalUsers, totalProjects, totalCustomers, activeUsers] = await Promise.all([
            User.countDocuments(),
            Project.countDocuments(),
            Customer.countDocuments(),
            User.countDocuments({ isActive: true }),
        ]);

        // Users registered per month (last 6 months)
        const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
        const userGrowth = await User.aggregate([
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Project distribution by industry
        const industryBreakdown = await Project.aggregate([
            { $group: { _id: "$industry", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        res.json({
            totals: { users: totalUsers, projects: totalProjects, customers: totalCustomers, activeUsers },
            userGrowth,
            industryBreakdown,
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
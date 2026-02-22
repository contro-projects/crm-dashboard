import Customer from "../models/customer-model.js";
import { computeRiskScore } from "../services/risk-engine.js";
import { generateCustomerInsights } from "../services/ai-service.js";
import mongoose from "mongoose";

export const getCustomers = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { status, riskLevel, search, page = 1, limit = 50 } = req.query;

        const filter = { project: projectId };
        if (status) filter.status = status;
        if (riskLevel) filter.riskLevel = riskLevel;
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [customers, total] = await Promise.all([
            Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
            Customer.countDocuments(filter),
        ]);

        res.json({ customers, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getCustomerById = async (req, res) => {
    try {
        const { customerId } = req.params;
        const customer = await Customer.findById(customerId).lean();
        if (!customer) return res.status(404).json({ message: "Customer not found" });
        res.json(customer);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const createCustomer = async (req, res) => {
    try {
        const { projectId } = req.params;
        const customer = await Customer.create({ ...req.body, project: projectId });

        // Compute initial risk score
        const { level, score, reasons } = computeRiskScore(customer);
        customer.riskLevel = level;
        customer.riskScore = score;
        customer.riskReasons = reasons;
        await customer.save();

        res.status(201).json(customer);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const updateCustomer = async (req, res) => {
    try {
        const { customerId } = req.params;
        const updated = await Customer.findByIdAndUpdate(customerId, req.body, { new: true, runValidators: true });
        if (!updated) return res.status(404).json({ message: "Customer not found" });

        // Recompute risk score on update
        const { level, score, reasons } = computeRiskScore(updated);
        updated.riskLevel = level;
        updated.riskScore = score;
        updated.riskReasons = reasons;
        await updated.save();

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const deleteCustomer = async (req, res) => {
    try {
        const { customerId } = req.params;
        await Customer.findByIdAndDelete(customerId);
        res.json({ message: "Customer deleted" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getCustomerInsights = async (req, res) => {
    try {
        const { customerId } = req.params;
        const customer = await Customer.findById(customerId);
        if (!customer) return res.status(404).json({ message: "Customer not found" });

        // Use cached insights if generated within last 24h
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        if (customer.aiInsightsUpdatedAt && customer.aiInsightsUpdatedAt > oneDayAgo) {
            return res.json({ insights: customer.aiInsights, actions: customer.aiNextActions, cached: true });
        }

        const { insights, actions } = await generateCustomerInsights(customer);
        customer.aiInsights = insights;
        customer.aiNextActions = actions;
        customer.aiInsightsUpdatedAt = new Date();
        await customer.save();

        res.json({ insights, actions, cached: false });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const recomputeRiskScores = async (req, res) => {
    try {
        const { projectId } = req.params;
        const customers = await Customer.find({ project: projectId });

        const updates = customers.map(async (c) => {
            const { level, score, reasons } = computeRiskScore(c);
            c.riskLevel = level;
            c.riskScore = score;
            c.riskReasons = reasons;
            return c.save();
        });

        await Promise.all(updates);
        res.json({ message: `Risk scores recomputed for ${customers.length} customers` });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
import Groq from "groq-sdk";
import Customer from "../models/customer-model.js";
import Deal from "../models/deal-model.js";
import Transaction from "../models/transaction-model.js";
import mongoose from "mongoose";
import { ENV } from "../lib/env.js";

const groq = new Groq({ apiKey: ENV.GROQ_API_KEY });

const STREAM_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"];
const JSON_MODEL = "llama-3.1-8b-instant";

// ── Customer AI Insights ──────────────────────────────────────────────────────

const CUSTOMER_INSIGHT_PROMPT = `You are a CRM analyst. Given customer data, generate concise actionable insights and next best actions.

Return ONLY valid JSON:
{
  "insights": [
    { "text": "...", "type": "engagement|payment|deal|churn|general" }
  ],
  "actions": [
    { "action": "...", "priority": "low|medium|high" }
  ]
}

Rules:
- Max 4 insights, max 3 actions
- Be specific with numbers and dates
- Actions must be concrete (e.g. "Schedule follow-up call", "Send renewal offer", "Escalate to account manager")
- Keep each insight under 15 words`;

export const generateCustomerInsights = async (customer) => {
    const customerData = JSON.stringify({
        name: customer.name,
        status: customer.status,
        totalRevenue: customer.totalRevenue,
        daysSinceLastActivity: customer.daysSinceLastActivity,
        daysSinceLastPayment: customer.daysSinceLastPayment,
        stuckDeals: customer.stuckDeals,
        openDeals: customer.openDeals,
        winRate: customer.winRate,
        churnStatus: customer.churnStatus,
        supportTickets: customer.supportTickets,
        totalActivities: customer.totalActivities,
        riskLevel: customer.riskLevel,
        riskReasons: customer.riskReasons,
    });

    try {
        const completion = await groq.chat.completions.create({
            model: JSON_MODEL,
            messages: [
                { role: "system", content: CUSTOMER_INSIGHT_PROMPT },
                { role: "user", content: `Customer data: ${customerData}` },
            ],
            temperature: 0.3,
            max_tokens: 512,
            response_format: { type: "json_object" },
        });

        const result = JSON.parse(completion.choices[0].message.content);
        return {
            insights: result.insights || [],
            actions: result.actions || [],
        };
    } catch (error) {
        console.error("Error generating customer insights:", error.message);
        return { insights: [], actions: [] };
    }
};

// ── AI Missing Value Detection ────────────────────────────────────────────────

const MISSING_VALUE_PROMPT = `You are a data analyst. Analyze this dataset sample and detect missing values.
For each field with missing values, suggest the most likely fill value.

Return ONLY valid JSON array:
[
  {
    "field": "column_name",
    "missingCount": 5,
    "suggestedValue": "Qualified",
    "confidence": 78,
    "reasoning": "Most rows with similar revenue have this stage"
  }
]

Rules:
- Only include fields with >= 1 missing value
- Confidence is 0–100
- Be concise in reasoning (under 20 words)
- Return empty array [] if no missing values found`;

export const detectMissingValues = async (data) => {
    if (!data || data.length === 0) return [];

    const columns = Object.keys(data[0]);
    const missingCounts = {};

    columns.forEach((col) => {
        const missing = data.filter((row) => !row[col] || row[col].toString().trim() === "").length;
        if (missing > 0) missingCounts[col] = missing;
    });

    if (Object.keys(missingCounts).length === 0) return [];

    const sample = data.slice(0, 20);
    const prompt = `Dataset sample (${data.length} total rows):\n${JSON.stringify(sample, null, 2)}\n\nMissing value counts: ${JSON.stringify(missingCounts)}`;

    try {
        const completion = await groq.chat.completions.create({
            model: JSON_MODEL,
            messages: [
                { role: "system", content: MISSING_VALUE_PROMPT },
                { role: "user", content: prompt },
            ],
            temperature: 0.2,
            max_tokens: 800,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0].message.content;
        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.suggestions || []);
    } catch (error) {
        console.error("Error detecting missing values:", error.message);
        return [];
    }
};

// ── AI CSV Field Mapping ──────────────────────────────────────────────────────

const FIELD_MAPPING_PROMPT = `You are a CRM data mapping expert. Given CSV column names and a sample of data, map each column to the appropriate CRM field.

Return ONLY valid JSON:
{
  "mappings": [
    {
      "csvColumn": "original_column_name",
      "crmField": "name|email|phone|industry|segment|location|status|totalRevenue|...",
      "confidence": 95,
      "reasoning": "Brief explanation"
    }
  ],
  "entityType": "customer|deal|transaction|activity|marketing_spend"
}

Standard CRM fields:
CUSTOMER: name, email, phone, industry, segment, location, status, customerSince, totalRevenue, lifetimeValue, subscriptionPlan, churnStatus, daysSinceLastActivity, averageOrderValue
DEAL: name, value, stage, closeDate, probability, customer_email
TRANSACTION: amount, date, type, status, description, customer_email
ACTIVITY: type, subject, description, date, outcome, customer_email
MARKETING: channel, campaign, amount, date, impressions, clicks, conversions, revenue

Rules:
- Map each column to the most appropriate field
- Confidence is 0-100
- Be concise in reasoning (under 20 words)
- Return empty array [] if unable to map any columns
- Use null for columns that should be skipped`;

export const aiMapCSVFields = async (columns, sampleData) => {
    const prompt = `CSV Columns: ${JSON.stringify(columns)}

Sample data (first 3 rows):
${JSON.stringify(sampleData.slice(0, 3), null, 2)}

Map these columns to CRM fields.`;

    try {
        const completion = await groq.chat.completions.create({
            model: JSON_MODEL,
            messages: [
                { role: "system", content: FIELD_MAPPING_PROMPT },
                { role: "user", content: prompt },
            ],
            temperature: 0.2,
            max_tokens: 1024,
            response_format: { type: "json_object" },
        });

        const result = JSON.parse(completion.choices[0].message.content);
        return {
            mappings: result.mappings || [],
            entityType: result.entityType || "customer",
        };
    } catch (error) {
        console.error("Error in AI field mapping:", error.message);
        return { mappings: [], entityType: "customer" };
    }
};

// ── Natural Language Query (SSE streamed) ─────────────────────────────────────

const NLQ_SYSTEM_PROMPT = `You are a CRM data analyst assistant. You have access to a project's CRM data.
Answer business questions in natural language. Be concise, data-driven, and actionable.
Do not invent data. If you cannot answer with certainty, say so clearly.
Respond in 3–5 sentences max. No bullet points. No markdown.`;

export const queryNaturalLanguage = async (message, projectId, history, onChunk) => {
    // Gather context snapshot for the LLM
    const pid = new mongoose.Types.ObjectId(projectId);

    const [customerCount, revenueData, dealsData] = await Promise.all([
        Customer.countDocuments({ project: pid }),
        Transaction.aggregate([
            { $match: { project: pid, type: "revenue", status: "paid" } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
        ]),
        Deal.aggregate([
            { $match: { project: pid } },
            { $group: { _id: "$stage", count: { $sum: 1 } } },
        ]),
    ]);

    const contextSummary = `Project context:
- Total customers: ${customerCount}
- Total revenue: $${revenueData[0]?.total || 0} (${revenueData[0]?.count || 0} transactions)
- Deals by stage: ${JSON.stringify(dealsData)}`;

    const messages = [
        ...history.slice(-8),
        { role: "user", content: `${contextSummary}\n\nQuestion: ${message}` },
    ];

    let lastError;
    for (const model of STREAM_MODELS) {
        try {
            const stream = await groq.chat.completions.create({
                model,
                messages: [{ role: "system", content: NLQ_SYSTEM_PROMPT }, ...messages],
                temperature: 0.4,
                max_tokens: 512,
                stream: true,
            });

            let fullText = "";
            for await (const chunk of stream) {
                const delta = chunk.choices[0]?.delta?.content || "";
                if (delta) {
                    fullText += delta;
                    onChunk(delta);
                }
            }
            return fullText;
        } catch (error) {
            console.error(`NLQ model ${model} failed:`, error.message);
            lastError = error;
        }
    }
    throw new Error(`All NLQ models failed: ${lastError?.message}`);
};

// ── Anomaly Detection ─────────────────────────────────────────────────────────

const ANOMALY_PROMPT = `You are a CRM anomaly detector. Given business metrics, identify unusual patterns.
Return ONLY valid JSON array:
[
  {
    "type": "revenue_drop|churn_spike|engagement_drop|deal_stagnation|other",
    "severity": "low|medium|high",
    "description": "...",
    "affectedCount": 5,
    "recommendation": "..."
  }
]
Max 5 anomalies. Return [] if nothing unusual.`;

export const detectAnomalies = async (projectId) => {
    const pid = new mongoose.Types.ObjectId(projectId);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);

    const [highRiskCount, stuckDeals, recentRevenue, prevRevenue, recentChurn] = await Promise.all([
        Customer.countDocuments({ project: pid, riskLevel: "high" }),
        Deal.countDocuments({ project: pid, isStuck: true }),
        Transaction.aggregate([
            { $match: { project: pid, date: { $gte: thirtyDaysAgo }, type: "revenue", status: "paid" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        Transaction.aggregate([
            { $match: { project: pid, date: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }, type: "revenue", status: "paid" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        Customer.countDocuments({ project: pid, churnDate: { $gte: thirtyDaysAgo } }),
    ]);

    const metrics = {
        highRiskCustomers: highRiskCount,
        stuckDeals,
        revenueThisMonth: recentRevenue[0]?.total || 0,
        revenuePrevMonth: prevRevenue[0]?.total || 0,
        recentChurnCount: recentChurn,
    };

    try {
        const completion = await groq.chat.completions.create({
            model: JSON_MODEL,
            messages: [
                { role: "system", content: ANOMALY_PROMPT },
                { role: "user", content: `Metrics: ${JSON.stringify(metrics)}` },
            ],
            temperature: 0.2,
            max_tokens: 512,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0].message.content;
        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.anomalies || []);
    } catch (error) {
        console.error("Error detecting anomalies:", error.message);
        return [];
    }
};

// ── Business Recommendations ──────────────────────────────────────────────────

const RECO_PROMPT = `You are a CRM business consultant. Given project metrics, provide top business recommendations.
Return ONLY valid JSON array:
[
  {
    "title": "...",
    "description": "...",
    "impact": "high|medium|low",
    "effort": "high|medium|low",
    "category": "sales|marketing|retention|engagement"
  }
]
Max 5 recommendations. Be specific and actionable.`;

export const generateBusinessRecommendations = async (projectId) => {
    const pid = new mongoose.Types.ObjectId(projectId);

    const [totalCustomers, highRisk, avgLTV, wonDeals, lostDeals] = await Promise.all([
        Customer.countDocuments({ project: pid }),
        Customer.countDocuments({ project: pid, riskLevel: "high" }),
        Customer.aggregate([{ $match: { project: pid } }, { $group: { _id: null, avg: { $avg: "$lifetimeValue" } } }]),
        Deal.countDocuments({ project: pid, stage: "closed_won" }),
        Deal.countDocuments({ project: pid, stage: "closed_lost" }),
    ]);

    const context = {
        totalCustomers,
        highRiskCustomers: highRisk,
        avgLTV: avgLTV[0]?.avg || 0,
        winRate: wonDeals + lostDeals > 0 ? ((wonDeals / (wonDeals + lostDeals)) * 100).toFixed(1) : 0,
    };

    try {
        const completion = await groq.chat.completions.create({
            model: JSON_MODEL,
            messages: [
                { role: "system", content: RECO_PROMPT },
                { role: "user", content: `Business metrics: ${JSON.stringify(context)}` },
            ],
            temperature: 0.4,
            max_tokens: 600,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0].message.content;
        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.recommendations || []);
    } catch (error) {
        console.error("Error generating recommendations:", error.message);
        return [];
    }
};
import Customer from "../models/customer-model.js";
import Deal from "../models/deal-model.js";
import Transaction from "../models/transaction-model.js";
import Activity from "../models/activity-model.js";
import MarketingSpend from "../models/marketing-spend-model.js";
import mongoose from "mongoose";

// ── Step 4: Categorize cleaned data into canonical CRM model ──────────────
// Heuristic column mapping: detects what kind of record each row represents

const detectSchema = (columns) => {
    const cols = columns.map((c) => c.toLowerCase());

    const hasEmail = cols.some((c) => c.includes("email"));
    const hasAmount = cols.some((c) => c.includes("amount") || c.includes("revenue") || c.includes("price"));
    const hasDeal = cols.some((c) => c.includes("deal") || c.includes("opportunity") || c.includes("stage"));
    const hasActivity = cols.some((c) => c.includes("activity") || c.includes("call") || c.includes("meeting") || c.includes("note"));
    const hasMarketing = cols.some((c) => c.includes("campaign") || c.includes("impression") || c.includes("click") || c.includes("channel"));

    if (hasMarketing) return "marketing_spend";
    if (hasActivity) return "activity";
    if (hasDeal) return "deal";
    if (hasAmount && !hasEmail) return "transaction";
    return "customer"; // default
};

const mapToCustomer = (row, projectId) => {
    const r = normalizeKeys(row);
    return {
        project: projectId,
        name: r.name || r.full_name || r.customer_name || r.contact_name || "",
        email: r.email || r.email_address || "",
        phone: r.phone || r.phone_number || r.mobile || "",
        industry: r.industry || r.sector || "",
        segment: r.segment || r.tier || r.type || "",
        location: r.location || r.city || r.country || r.region || "",
        status: mapStatus(r.status || r.stage || r.state || "lead"),
        customerSince: r.customer_since || r.created_at || r.joined_at || null,
        totalRevenue: parseNum(r.total_revenue || r.revenue || r.ltv || 0),
        lifetimeValue: parseNum(r.ltv || r.lifetime_value || r.total_revenue || 0),
        subscriptionPlan: r.plan || r.subscription_plan || r.tier || "",
        lastPaymentDate: r.last_payment_date || r.last_payment || null,
        churnStatus: toBool(r.churned || r.churn || false),
        churnDate: r.churn_date || null,
        externalId: r.id || r.customer_id || r.contact_id || "",
        sourceDataset: r._sourceDataset || "",
    };
};

const mapToDeal = (row, projectId, customerMap) => {
    const r = normalizeKeys(row);
    const email = r.email || r.customer_email || "";
    const customerId = customerMap[email] || null;

    return {
        project: projectId,
        customer: customerId,
        name: r.deal_name || r.opportunity_name || r.name || "Unnamed Deal",
        value: parseNum(r.value || r.amount || r.deal_value || 0),
        stage: mapStage(r.stage || r.status || "prospecting"),
        closeDate: r.close_date || r.expected_close || null,
        probability: parseNum(r.probability || r.win_probability || 0),
        externalId: r.id || r.deal_id || "",
    };
};

const mapToTransaction = (row, projectId, customerMap) => {
    const r = normalizeKeys(row);
    const email = r.email || r.customer_email || "";
    return {
        project: projectId,
        customer: customerMap[email] || null,
        amount: parseNum(r.amount || r.revenue || r.total || 0),
        date: r.date || r.transaction_date || r.payment_date || new Date(),
        type: detectTransactionType(r),
        status: mapPaymentStatus(r.status || "paid"),
        description: r.description || r.notes || "",
        externalId: r.id || r.transaction_id || "",
        source: r.source || "csv",
    };
};

const mapToMarketingSpend = (row, projectId) => {
    const r = normalizeKeys(row);
    return {
        project: projectId,
        channel: mapChannel(r.channel || r.platform || r.source || "other"),
        campaign: r.campaign || r.campaign_name || "",
        amount: parseNum(r.spend || r.cost || r.amount || 0),
        date: r.date || r.start_date || new Date(),
        impressions: parseNum(r.impressions || 0),
        clicks: parseNum(r.clicks || 0),
        conversions: parseNum(r.conversions || 0),
        revenue: parseNum(r.revenue || r.attributed_revenue || 0),
        externalId: r.id || "",
    };
};

const mapToActivity = (row, projectId, customerMap) => {
    const r = normalizeKeys(row);
    const email = r.email || r.customer_email || "";
    return {
        project: projectId,
        customer: customerMap[email] || null,
        type: mapActivityType(r.type || r.activity_type || "note"),
        subject: r.subject || r.title || r.activity || "",
        description: r.description || r.notes || r.body || "",
        date: r.date || r.activity_date || r.created_at || new Date(),
        outcome: r.outcome || r.result || "",
        externalId: r.id || "",
    };
};

// ── Helpers ─────────────────────────────────────────────────────────────────

const normalizeKeys = (row) => {
    const out = {};
    Object.keys(row).forEach((k) => {
        out[k.toLowerCase().replace(/[\s-]/g, "_")] = row[k];
    });
    return out;
};

const parseNum = (v) => {
    const n = parseFloat(v);
    return isNaN(n) ? 0 : n;
};

const toBool = (v) => {
    if (typeof v === "boolean") return v;
    return ["true", "yes", "1", "churned"].includes(String(v).toLowerCase());
};

const mapStatus = (v = "") => {
    const lower = v.toLowerCase();
    if (lower.includes("churn")) return "churned";
    if (lower.includes("active")) return "active";
    if (lower.includes("lead")) return "lead";
    if (lower.includes("prospect")) return "prospect";
    return "lead";
};

const mapStage = (v = "") => {
    const lower = v.toLowerCase().replace(/[\s-]/g, "_");
    const stageMap = {
        prospecting: "prospecting", qualified: "qualified",
        proposal: "proposal", negotiation: "negotiation",
        closed_won: "closed_won", won: "closed_won",
        closed_lost: "closed_lost", lost: "closed_lost",
    };
    return stageMap[lower] || "prospecting";
};

const mapPaymentStatus = (v = "") => {
    const lower = v.toLowerCase();
    if (lower === "paid" || lower === "success" || lower === "completed") return "paid";
    if (lower === "pending") return "pending";
    if (lower === "failed" || lower === "error") return "failed";
    if (lower === "refunded") return "refunded";
    return "paid";
};

const detectTransactionType = (r) => {
    const desc = (r.description || r.type || "").toLowerCase();
    if (desc.includes("subscription") || desc.includes("recurring")) return "subscription";
    if (desc.includes("refund")) return "refund";
    if (desc.includes("marketing") || desc.includes("ad")) return "marketing_spend";
    return "revenue";
};

const mapChannel = (v = "") => {
    const lower = v.toLowerCase();
    if (lower.includes("google")) return "google_ads";
    if (lower.includes("facebook") || lower.includes("meta")) return "facebook_ads";
    if (lower.includes("email")) return "email";
    if (lower.includes("seo") || lower.includes("organic")) return "seo";
    if (lower.includes("referral")) return "referral";
    return "other";
};

const mapActivityType = (v = "") => {
    const lower = v.toLowerCase();
    if (lower.includes("call")) return "call";
    if (lower.includes("email")) return "email";
    if (lower.includes("meeting")) return "meeting";
    if (lower.includes("demo")) return "demo";
    if (lower.includes("support") || lower.includes("ticket")) return "support_ticket";
    if (lower.includes("follow")) return "follow_up";
    return "note";
};

// ── Main Export ─────────────────────────────────────────────────────────────

export const categorizeToCRM = async (projectId, dataset) => {
    // We'll need to read the actual stored data — in production this would come from a temp store/db
    // For now we attach the data as a flag on the dataset entry during the upload flow
    const rawData = dataset._parsedData || [];
    if (!rawData.length) return { message: "No data to categorize", counts: {} };

    const columns = Object.keys(rawData[0] || {});
    const schema = detectSchema(columns);

    const summary = { schema, counts: {} };

    // Build customer email → _id map for FK resolution
    const existingCustomers = await Customer.find({ project: projectId }).select("email _id").lean();
    const customerMap = {};
    existingCustomers.forEach((c) => { if (c.email) customerMap[c.email.toLowerCase()] = c._id; });

    if (schema === "customer") {
        const docs = rawData.map((row) => mapToCustomer(row, projectId));
        const result = await Customer.insertMany(docs, { ordered: false });
        summary.counts.customers = result.length;
    } else if (schema === "deal") {
        const docs = rawData.map((row) => mapToDeal(row, projectId, customerMap));
        const result = await Deal.insertMany(docs, { ordered: false });
        summary.counts.deals = result.length;
    } else if (schema === "transaction") {
        const docs = rawData.map((row) => mapToTransaction(row, projectId, customerMap));
        const result = await Transaction.insertMany(docs, { ordered: false });
        summary.counts.transactions = result.length;
    } else if (schema === "marketing_spend") {
        const docs = rawData.map((row) => mapToMarketingSpend(row, projectId));
        const result = await MarketingSpend.insertMany(docs, { ordered: false });
        summary.counts.marketingSpend = result.length;
    } else if (schema === "activity") {
        const docs = rawData.map((row) => mapToActivity(row, projectId, customerMap));
        const result = await Activity.insertMany(docs, { ordered: false });
        summary.counts.activities = result.length;
    }

    return summary;
};
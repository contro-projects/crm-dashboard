import Template from "../models/template-model.js";

// ── 15 Industry Templates ─────────────────────────────────────────────────────

const TEMPLATES = [
    {
        name: "SaaS",
        industry: "saas",
        description: "Software-as-a-Service businesses with subscription revenue",
        kpis: [
            { key: "mrr", name: "Monthly Recurring Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "arr", name: "Annual Recurring Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "yearly" },
            { key: "churn_rate", name: "Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "nrr", name: "Net Revenue Retention", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "cac", name: "CAC", category: "marketing", aggregation: "rate", unit: "currency", timeframe: "monthly" },
            { key: "avg_ltv", name: "LTV", category: "retention", aggregation: "avg", unit: "currency", timeframe: "all_time" },
        ],
        objects: [
            { type: "customers", label: "Subscribers", isRequired: true },
            { type: "transactions", label: "Subscriptions", isRequired: true },
            { type: "churn", label: "Churned Accounts", isRequired: true },
            { type: "activities", label: "Support & Onboarding", isRequired: false },
        ],
        suggestedFields: [
            { name: "plan", label: "Subscription Plan", type: "enum", options: ["Free", "Starter", "Pro", "Enterprise"] },
            { name: "mrr", label: "MRR", type: "currency" },
            { name: "trial_started_at", label: "Trial Start", type: "datetime" },
            { name: "converted_at", label: "Converted At", type: "datetime" },
        ],
        defaultStages: ["Trial", "Onboarding", "Active", "At-Risk", "Churned"],
    },
    {
        name: "E-Commerce",
        industry: "ecommerce",
        description: "Online retail businesses with product sales",
        kpis: [
            { key: "total_revenue", name: "Total Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "aov", name: "Average Order Value", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
            { key: "repeat_purchase_rate", name: "Repeat Purchase Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "roas", name: "ROAS", category: "marketing", aggregation: "rate", unit: "number", timeframe: "monthly" },
            { key: "cart_abandonment", name: "Cart Abandonment Rate", category: "engagement", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Shoppers", isRequired: true },
            { type: "transactions", label: "Orders", isRequired: true },
            { type: "marketing_spend", label: "Ad Spend", isRequired: false },
        ],
        suggestedFields: [
            { name: "total_orders", label: "Total Orders", type: "integer" },
            { name: "last_order_date", label: "Last Order Date", type: "datetime" },
            { name: "preferred_category", label: "Preferred Category", type: "text" },
        ],
        defaultStages: ["Visitor", "First Purchase", "Repeat Customer", "VIP", "Lapsed"],
    },
    {
        name: "Healthcare",
        industry: "healthcare",
        description: "Healthcare providers, clinics, and health services",
        kpis: [
            { key: "patient_retention", name: "Patient Retention Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "appointments_booked", name: "Appointments Booked", category: "engagement", aggregation: "count", unit: "number", timeframe: "monthly" },
            { key: "revenue_per_patient", name: "Revenue per Patient", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Patients", isRequired: true },
            { type: "activities", label: "Appointments", isRequired: true },
            { type: "transactions", label: "Billing", isRequired: false },
        ],
        suggestedFields: [
            { name: "dob", label: "Date of Birth", type: "datetime" },
            { name: "insurance", label: "Insurance Provider", type: "text" },
            { name: "condition", label: "Primary Condition", type: "text" },
            { name: "doctor_assigned", label: "Assigned Doctor", type: "text" },
        ],
        defaultStages: ["New Patient", "Active", "Follow-Up Needed", "Inactive"],
    },
    {
        name: "Real Estate",
        industry: "real_estate",
        description: "Property sales, rentals, and real estate agencies",
        kpis: [
            { key: "total_revenue", name: "Commission Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "avg_deal_value", name: "Avg Deal Value", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
            { key: "win_rate", name: "Conversion Rate", category: "sales", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "avg_days_to_close", name: "Avg Days to Close", category: "sales", aggregation: "avg", unit: "days", timeframe: "monthly" },
        ],
        objects: [
            { type: "leads", label: "Property Inquiries", isRequired: true },
            { type: "deals", label: "Listings", isRequired: true },
            { type: "customers", label: "Buyers/Renters", isRequired: true },
            { type: "transactions", label: "Closings", isRequired: false },
        ],
        suggestedFields: [
            { name: "property_type", label: "Property Type", type: "enum", options: ["Residential", "Commercial", "Industrial", "Land"] },
            { name: "budget", label: "Budget", type: "currency" },
            { name: "location_preference", label: "Location Preference", type: "text" },
        ],
        defaultStages: ["Inquiry", "Viewing Scheduled", "Offer Made", "Under Contract", "Closed"],
    },
    {
        name: "IT Services",
        industry: "it_services",
        description: "IT consulting, managed services, and technology providers",
        kpis: [
            { key: "total_revenue", name: "Service Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "win_rate", name: "Proposal Win Rate", category: "sales", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "avg_response_time", name: "Avg Response Time", category: "engagement", aggregation: "avg", unit: "days", timeframe: "monthly" },
            { key: "churn_rate", name: "Client Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Clients", isRequired: true },
            { type: "deals", label: "Projects/Contracts", isRequired: true },
            { type: "activities", label: "Support Tickets", isRequired: false },
        ],
        suggestedFields: [
            { name: "contract_type", label: "Contract Type", type: "enum", options: ["Retainer", "Project", "Time & Material"] },
            { name: "sla_tier", label: "SLA Tier", type: "enum", options: ["Standard", "Priority", "Enterprise"] },
            { name: "tech_stack", label: "Tech Stack", type: "tags" },
        ],
        defaultStages: ["Lead", "Discovery", "Proposal", "Negotiation", "Active", "Churned"],
    },
    {
        name: "Agency",
        industry: "agency",
        description: "Creative, digital, and marketing agencies",
        kpis: [
            { key: "total_revenue", name: "Retainer Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "pipeline_value", name: "Pipeline Value", category: "sales", aggregation: "sum", unit: "currency", timeframe: "all_time" },
            { key: "win_rate", name: "Pitch Win Rate", category: "sales", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "churn_rate", name: "Client Churn", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Clients", isRequired: true },
            { type: "deals", label: "Pitches/Contracts", isRequired: true },
            { type: "activities", label: "Client Calls", isRequired: false },
        ],
        suggestedFields: [
            { name: "service_type", label: "Service Type", type: "tags" },
            { name: "monthly_retainer", label: "Monthly Retainer", type: "currency" },
            { name: "account_manager", label: "Account Manager", type: "text" },
        ],
        defaultStages: ["Prospect", "Pitch", "Proposal Sent", "Negotiating", "Active", "Paused", "Churned"],
    },
    {
        name: "Consulting",
        industry: "consulting",
        description: "Business consulting and advisory services",
        kpis: [
            { key: "total_revenue", name: "Consulting Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "avg_deal_value", name: "Avg Engagement Value", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
            { key: "win_rate", name: "Win Rate", category: "sales", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "total_activities", name: "Client Meetings", category: "engagement", aggregation: "count", unit: "number", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Clients", isRequired: true },
            { type: "deals", label: "Engagements", isRequired: true },
            { type: "activities", label: "Meetings & Calls", isRequired: false },
        ],
        suggestedFields: [
            { name: "engagement_type", label: "Engagement Type", type: "enum", options: ["Strategy", "Operations", "Finance", "HR", "Technology"] },
            { name: "team_size", label: "Team Size", type: "integer" },
            { name: "start_date", label: "Engagement Start", type: "datetime" },
        ],
        defaultStages: ["Lead", "Discovery", "Proposal", "Active", "Completed", "Renewal"],
    },
    {
        name: "Education",
        industry: "education",
        description: "Schools, online courses, tutoring, and training providers",
        kpis: [
            { key: "total_revenue", name: "Enrollment Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "churn_rate", name: "Dropout Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "total_activities", name: "Lessons Delivered", category: "engagement", aggregation: "count", unit: "number", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Students", isRequired: true },
            { type: "transactions", label: "Enrollments", isRequired: true },
            { type: "activities", label: "Sessions", isRequired: false },
        ],
        suggestedFields: [
            { name: "course", label: "Course / Program", type: "text" },
            { name: "enrollment_date", label: "Enrollment Date", type: "datetime" },
            { name: "completion_rate", label: "Completion Rate", type: "percentage" },
            { name: "grade", label: "Grade / Score", type: "float" },
        ],
        defaultStages: ["Inquiry", "Enrolled", "In Progress", "Completed", "Dropped"],
    },
    {
        name: "Logistics",
        industry: "logistics",
        description: "Supply chain, freight, and delivery companies",
        kpis: [
            { key: "total_revenue", name: "Shipment Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "avg_deal_value", name: "Avg Contract Value", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
            { key: "churn_rate", name: "Client Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Clients", isRequired: true },
            { type: "deals", label: "Contracts", isRequired: true },
            { type: "transactions", label: "Shipments", isRequired: false },
        ],
        suggestedFields: [
            { name: "shipment_volume", label: "Monthly Shipment Volume", type: "integer" },
            { name: "route", label: "Primary Route", type: "text" },
            { name: "on_time_rate", label: "On-Time Delivery Rate", type: "percentage" },
        ],
        defaultStages: ["Prospect", "Quotation", "Active", "At-Risk", "Churned"],
    },
    {
        name: "FinTech",
        industry: "fintech",
        description: "Financial technology, payments, and digital banking",
        kpis: [
            { key: "total_revenue", name: "Transaction Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "churn_rate", name: "User Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "avg_ltv", name: "User LTV", category: "retention", aggregation: "avg", unit: "currency", timeframe: "all_time" },
            { key: "cac", name: "CAC", category: "marketing", aggregation: "rate", unit: "currency", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Users", isRequired: true },
            { type: "transactions", label: "Transactions", isRequired: true },
            { type: "marketing_spend", label: "Growth Spend", isRequired: false },
        ],
        suggestedFields: [
            { name: "kyc_status", label: "KYC Status", type: "enum", options: ["Pending", "Verified", "Rejected"] },
            { name: "account_balance", label: "Account Balance", type: "currency" },
            { name: "risk_profile", label: "Risk Profile", type: "enum", options: ["Low", "Medium", "High"] },
        ],
        defaultStages: ["Registered", "KYC Pending", "Active", "Suspended", "Churned"],
    },
    {
        name: "Subscription Business",
        industry: "subscription",
        description: "Any subscription-based product or service",
        kpis: [
            { key: "mrr", name: "MRR", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "churn_rate", name: "Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "avg_ltv", name: "LTV", category: "retention", aggregation: "avg", unit: "currency", timeframe: "all_time" },
            { key: "cac", name: "CAC", category: "marketing", aggregation: "rate", unit: "currency", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Subscribers", isRequired: true },
            { type: "transactions", label: "Payments", isRequired: true },
            { type: "churn", label: "Cancellations", isRequired: false },
        ],
        suggestedFields: [
            { name: "plan", label: "Plan", type: "text" },
            { name: "billing_cycle", label: "Billing Cycle", type: "enum", options: ["Monthly", "Annual"] },
            { name: "renewal_date", label: "Next Renewal Date", type: "datetime" },
        ],
        defaultStages: ["Trial", "Active", "Past Due", "Paused", "Cancelled"],
    },
    {
        name: "Local Retail",
        industry: "local_retail",
        description: "Local brick-and-mortar retail shops",
        kpis: [
            { key: "total_revenue", name: "Sales Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "aov", name: "Avg Transaction Value", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
            { key: "repeat_purchase_rate", name: "Repeat Customer Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Customers", isRequired: true },
            { type: "transactions", label: "Sales", isRequired: true },
        ],
        suggestedFields: [
            { name: "loyalty_points", label: "Loyalty Points", type: "integer" },
            { name: "preferred_category", label: "Preferred Category", type: "text" },
            { name: "store_location", label: "Store Location", type: "text" },
        ],
        defaultStages: ["First Visit", "Occasional", "Loyal", "VIP", "Lapsed"],
    },
    {
        name: "Marketing Agency",
        industry: "marketing_agency",
        description: "Digital marketing agencies and performance marketing",
        kpis: [
            { key: "total_revenue", name: "Agency Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "roas", name: "Client ROAS", category: "marketing", aggregation: "rate", unit: "number", timeframe: "monthly" },
            { key: "churn_rate", name: "Client Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "pipeline_value", name: "New Business Pipeline", category: "sales", aggregation: "sum", unit: "currency", timeframe: "all_time" },
        ],
        objects: [
            { type: "customers", label: "Clients", isRequired: true },
            { type: "marketing_spend", label: "Media Spend (Client)", isRequired: true },
            { type: "deals", label: "New Business", isRequired: false },
        ],
        suggestedFields: [
            { name: "ad_budget", label: "Monthly Ad Budget", type: "currency" },
            { name: "channels", label: "Active Channels", type: "tags" },
            { name: "reporting_cadence", label: "Reporting Cadence", type: "enum", options: ["Weekly", "Bi-weekly", "Monthly"] },
        ],
        defaultStages: ["Prospect", "Pitch", "Onboarding", "Active", "Paused", "Churned"],
    },
    {
        name: "Coaching",
        industry: "coaching",
        description: "Life, business, and executive coaching services",
        kpis: [
            { key: "total_revenue", name: "Coaching Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "total_activities", name: "Sessions Delivered", category: "engagement", aggregation: "count", unit: "number", timeframe: "monthly" },
            { key: "churn_rate", name: "Client Dropout Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Clients", isRequired: true },
            { type: "activities", label: "Sessions", isRequired: true },
            { type: "transactions", label: "Payments", isRequired: false },
        ],
        suggestedFields: [
            { name: "coaching_goal", label: "Primary Goal", type: "text" },
            { name: "program", label: "Program", type: "text" },
            { name: "session_frequency", label: "Session Frequency", type: "enum", options: ["Weekly", "Bi-weekly", "Monthly"] },
            { name: "progress_score", label: "Progress Score", type: "integer" },
        ],
        defaultStages: ["Discovery", "Enrolled", "Active", "Completed", "Alumni", "Dropped"],
    },
    {
        name: "Manufacturing",
        industry: "manufacturing",
        description: "B2B manufacturing and industrial suppliers",
        kpis: [
            { key: "total_revenue", name: "Sales Revenue", category: "sales", aggregation: "sum", unit: "currency", timeframe: "monthly" },
            { key: "avg_deal_value", name: "Avg Order Value", category: "sales", aggregation: "avg", unit: "currency", timeframe: "monthly" },
            { key: "win_rate", name: "Quote Win Rate", category: "sales", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
            { key: "churn_rate", name: "Client Churn Rate", category: "retention", aggregation: "rate", unit: "percentage", timeframe: "monthly" },
        ],
        objects: [
            { type: "customers", label: "Clients / Distributors", isRequired: true },
            { type: "deals", label: "Quotes", isRequired: true },
            { type: "transactions", label: "Purchase Orders", isRequired: false },
        ],
        suggestedFields: [
            { name: "product_line", label: "Product Line", type: "text" },
            { name: "order_frequency", label: "Order Frequency", type: "enum", options: ["One-time", "Monthly", "Quarterly"] },
            { name: "credit_terms", label: "Credit Terms", type: "text" },
        ],
        defaultStages: ["Inquiry", "Quotation", "Negotiation", "Purchase Order", "Active", "Churned"],
    },
];

export const seedTemplates = async () => {
    const count = await Template.countDocuments({ isBuiltIn: true });
    if (count >= TEMPLATES.length) {
        console.log("Templates already seeded");
        return;
    }

    await Template.deleteMany({ isBuiltIn: true });
    await Template.insertMany(TEMPLATES.map((t) => ({ ...t, isBuiltIn: true })));
    console.log(`Seeded ${TEMPLATES.length} industry templates`);
};

export const getTemplateById = async (templateId) => {
    if (!templateId) return null;
    return Template.findById(templateId).lean();
};

export const getAllTemplates = async () => {
    return Template.find({}).lean();
};
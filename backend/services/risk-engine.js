// ── Rule-Based Risk Scoring Engine ───────────────────────────────────────────
// Deterministic. No AI required. Based on CRM best practices.

const WEIGHTS = {
    NO_ACTIVITY_30_DAYS: 30,        // no activity for > 30 days
    PAYMENT_OVERDUE: 35,            // payment overdue (no payment > 30 days)
    STUCK_DEAL: 20,                 // open deal stuck > 20 days
    CHURN_RECORDED: 50,             // churn event explicitly logged
    LOW_ENGAGEMENT: 10,             // < 2 activities total
    DECLINING_REVENUE: 15,          // current rev < historical avg
    SUPPORT_HEAVY: 10,              // many support tickets
};

export const computeRiskScore = (customer) => {
    let score = 0;
    const reasons = [];

    const now = new Date();

    // ── Churn recorded ────────────────────────────────────────────────────
    if (customer.churnStatus) {
        score += WEIGHTS.CHURN_RECORDED;
        reasons.push("Churn event recorded");
    }

    // ── No activity > 30 days ─────────────────────────────────────────────
    const daysSinceActivity = customer.daysSinceLastActivity || 0;
    if (daysSinceActivity > 30) {
        score += WEIGHTS.NO_ACTIVITY_30_DAYS;
        reasons.push(`No activity for ${daysSinceActivity} days`);
    } else if (daysSinceActivity > 14) {
        score += Math.round(WEIGHTS.NO_ACTIVITY_30_DAYS * 0.5);
        reasons.push(`No activity for ${daysSinceActivity} days (moderate)`);
    }

    // ── Payment overdue (no payment > 30 days) ────────────────────────────
    const daysSincePayment = customer.daysSinceLastPayment || 0;
    if (daysSincePayment > 30 && customer.totalRevenue > 0) {
        score += WEIGHTS.PAYMENT_OVERDUE;
        reasons.push(`Payment overdue — ${daysSincePayment} days since last payment`);
    } else if (daysSincePayment > 14 && customer.totalRevenue > 0) {
        score += Math.round(WEIGHTS.PAYMENT_OVERDUE * 0.4);
        reasons.push(`Payment delayed — ${daysSincePayment} days since last payment`);
    }

    // ── Open deal stuck > 20 days ─────────────────────────────────────────
    const stuckDeals = customer.stuckDeals || 0;
    if (stuckDeals > 0) {
        score += WEIGHTS.STUCK_DEAL * Math.min(stuckDeals, 2); // cap at 2 deals weight
        reasons.push(`${stuckDeals} deal(s) stuck in same stage > 20 days`);
    }

    // ── Low engagement ────────────────────────────────────────────────────
    if (customer.totalActivities < 2) {
        score += WEIGHTS.LOW_ENGAGEMENT;
        reasons.push("Very low engagement — fewer than 2 activities recorded");
    }

    // ── High support ticket volume ────────────────────────────────────────
    if (customer.supportTickets > 5) {
        score += WEIGHTS.SUPPORT_HEAVY;
        reasons.push(`High support volume — ${customer.supportTickets} tickets`);
    }

    // ── Normalize score to 0–100 ──────────────────────────────────────────
    const maxPossible = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
    const normalizedScore = Math.min(100, Math.round((score / maxPossible) * 100));

    // ── Determine risk level ──────────────────────────────────────────────
    let level;
    if (normalizedScore >= 60) level = "high";
    else if (normalizedScore >= 30) level = "medium";
    else level = "low";

    return { level, score: normalizedScore, reasons };
};

// Batch compute risk for multiple customers (used during data import)
export const batchComputeRisk = (customers) => {
    return customers.map((c) => {
        const { level, score, reasons } = computeRiskScore(c);
        return { ...c, riskLevel: level, riskScore: score, riskReasons: reasons };
    });
};
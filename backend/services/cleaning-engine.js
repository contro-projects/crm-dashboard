// ── Step 2: Rule-Based Data Cleaning Engine ────────────────────────────────
// All actions are logged for audit trail

const KNOWN_STAGE_VALUES = [
    "lead", "prospect", "qualified", "proposal", "negotiation",
    "closed_won", "closed_lost", "active", "inactive", "churned",
];

const STAGE_NORMALIZATIONS = {
    "won": "closed_won",
    "closed won": "closed_won",
    "lost": "closed_lost",
    "closed lost": "closed_lost",
    "new": "lead",
    "open": "lead",
    "in progress": "negotiation",
    "pending": "prospect",
};

// Remove currency symbols and formatting
const parseCurrency = (value) => {
    if (typeof value !== "string") return value;
    return value.replace(/[$€£¥,\s]/g, "").trim();
};

// Normalize date to ISO format
const parseDate = (value) => {
    if (!value || value.toString().trim() === "") return value;
    const d = new Date(value);
    if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
    return value;
};

// Detect likely date columns
const isLikelyDateColumn = (colName) => {
    const keywords = ["date", "time", "at", "on", "created", "updated", "since", "joined"];
    return keywords.some((k) => colName.toLowerCase().includes(k));
};

// Detect likely currency columns
const isLikelyCurrencyColumn = (colName) => {
    const keywords = ["amount", "revenue", "price", "value", "spend", "cost", "payment", "ltv", "mrr", "arr"];
    return keywords.some((k) => colName.toLowerCase().includes(k));
};

// Detect likely stage/status column
const isLikelyStageColumn = (colName) => {
    const keywords = ["stage", "status", "state", "phase"];
    return keywords.some((k) => colName.toLowerCase().includes(k));
};

export const runCleaningPipeline = (data) => {
    if (!data || data.length === 0) return { cleanedData: [], cleaningLog: [] };

    const log = [];
    let cleaned = data.map((row) => ({ ...row })); // deep copy

    const columns = Object.keys(cleaned[0] || {});

    // ── Rule 1: Trim whitespace from all string values ────────────────────
    let trimCount = 0;
    cleaned = cleaned.map((row) => {
        const newRow = {};
        columns.forEach((col) => {
            if (typeof row[col] === "string" && row[col] !== row[col].trim()) {
                newRow[col] = row[col].trim();
                trimCount++;
            } else {
                newRow[col] = row[col];
            }
        });
        return newRow;
    });
    if (trimCount > 0) log.push({ action: "trim_whitespace", count: trimCount, field: "all" });

    // ── Rule 2: Normalize date fields ─────────────────────────────────────
    columns.filter(isLikelyDateColumn).forEach((col) => {
        let fixCount = 0;
        cleaned = cleaned.map((row) => {
            if (row[col] && row[col].toString().trim() !== "") {
                const parsed = parseDate(row[col]);
                if (parsed !== row[col]) fixCount++;
                return { ...row, [col]: parsed };
            }
            return row;
        });
        if (fixCount > 0) log.push({ action: "normalize_date", count: fixCount, field: col });
    });

    // ── Rule 3: Strip currency symbols ───────────────────────────────────
    columns.filter(isLikelyCurrencyColumn).forEach((col) => {
        let fixCount = 0;
        cleaned = cleaned.map((row) => {
            if (typeof row[col] === "string" && /[$€£¥,]/.test(row[col])) {
                fixCount++;
                return { ...row, [col]: parseCurrency(row[col]) };
            }
            return row;
        });
        if (fixCount > 0) log.push({ action: "remove_currency_symbols", count: fixCount, field: col });
    });

    // ── Rule 4: Normalize stage/status values ─────────────────────────────
    columns.filter(isLikelyStageColumn).forEach((col) => {
        let fixCount = 0;
        cleaned = cleaned.map((row) => {
            if (!row[col]) return row;
            const lower = row[col].toString().toLowerCase().trim();
            const normalized = STAGE_NORMALIZATIONS[lower];
            if (normalized) {
                fixCount++;
                return { ...row, [col]: normalized };
            }
            return row;
        });
        if (fixCount > 0) log.push({ action: "normalize_stage_values", count: fixCount, field: col });
    });

    // ── Rule 5: Deduplicate by email ──────────────────────────────────────
    const emailCol = columns.find((c) => c.toLowerCase().includes("email"));
    if (emailCol) {
        const seen = new Set();
        const before = cleaned.length;
        cleaned = cleaned.filter((row) => {
            const email = row[emailCol]?.toString().toLowerCase().trim();
            if (!email) return true;
            if (seen.has(email)) return false;
            seen.add(email);
            return true;
        });
        const dupes = before - cleaned.length;
        if (dupes > 0) log.push({ action: "deduplicate_by_email", count: dupes, field: emailCol });
    }

    // ── Rule 6: Validate numeric fields ───────────────────────────────────
    columns.filter(isLikelyCurrencyColumn).forEach((col) => {
        let fixCount = 0;
        cleaned = cleaned.map((row) => {
            if (row[col] !== undefined && row[col] !== null && row[col] !== "") {
                const num = parseFloat(row[col]);
                if (!isNaN(num)) {
                    if (row[col] !== num) fixCount++;
                    return { ...row, [col]: num };
                }
            }
            return row;
        });
        if (fixCount > 0) log.push({ action: "coerce_numeric", count: fixCount, field: col });
    });

    // ── Rule 7: Detect incorrect data types (flag but don't modify) ───────
    const idCol = columns.find((c) => c.toLowerCase() === "id" || c.toLowerCase().endsWith("_id"));
    if (idCol) {
        const invalidIds = cleaned.filter((row) => row[idCol] === undefined || row[idCol] === "").length;
        if (invalidIds > 0) log.push({ action: "flag_missing_id", count: invalidIds, field: idCol });
    }

    // ── Rule 8: Normalize percentage fields ───────────────────────────────
    const pctCols = columns.filter((c) => c.toLowerCase().includes("rate") || c.toLowerCase().includes("percent"));
    pctCols.forEach((col) => {
        let fixCount = 0;
        cleaned = cleaned.map((row) => {
            if (typeof row[col] === "string" && row[col].endsWith("%")) {
                fixCount++;
                return { ...row, [col]: parseFloat(row[col]) };
            }
            return row;
        });
        if (fixCount > 0) log.push({ action: "normalize_percentage", count: fixCount, field: col });
    });

    return { cleanedData: cleaned, cleaningLog: log };
};
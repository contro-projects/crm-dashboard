import fs from "fs";
import { parse } from "csv-parse/sync";

export const parseCSV = async (filePath) => {
    const content = fs.readFileSync(filePath, "utf-8");

    const records = parse(content, {
        columns: true,          // use first row as headers
        skip_empty_lines: true,
        trim: true,
        relax_quotes: true,
        relax_column_count: true,
    });

    return records;
};

// Detect column data types from a sample of rows
export const inferColumnTypes = (data, sampleSize = 100) => {
    if (!data || data.length === 0) return {};
    const sample = data.slice(0, sampleSize);
    const columns = Object.keys(sample[0]);
    const typeMap = {};

    columns.forEach((col) => {
        const values = sample.map((row) => row[col]).filter((v) => v !== null && v !== undefined && v !== "");

        if (values.length === 0) {
            typeMap[col] = "unknown";
            return;
        }

        const isDate = values.every((v) => !isNaN(Date.parse(v)));
        const isNumber = values.every((v) => !isNaN(parseFloat(v.toString().replace(/[$,]/g, ""))));
        const isEmail = values.every((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
        const isPercentage = values.every((v) => v.toString().endsWith("%"));

        if (isEmail) typeMap[col] = "email";
        else if (isPercentage) typeMap[col] = "percentage";
        else if (isDate) typeMap[col] = "datetime";
        else if (isNumber) typeMap[col] = "float";
        else typeMap[col] = "text";
    });

    return typeMap;
};
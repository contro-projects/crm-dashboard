import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";

import { ENV } from "./lib/env.js";
import { connectDB } from "./lib/db.js";
import { seedTemplates } from "./services/template-service.js";

import authRoutes from "./routes/auth-route.js";
import projectRoutes from "./routes/project-route.js";
import customerRoutes from "./routes/customer-route.js";
import analyticsRoutes from "./routes/analytics-route.js";
import uploadRoutes from "./routes/upload-route.js";
import kpiRoutes from "./routes/kpi-route.js";
import templateRoutes from "./routes/template-route.js";
import adminRoutes from "./routes/admin-route.js";
import aiRoutes from "./routes/ai-route.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());

// ── Auth ──────────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);

// ── Admin (platform-level, admin role required) ────────────────────────────────
app.use("/api/admin", adminRoutes);

// ── Templates (global, any authenticated user) ─────────────────────────────────
app.use("/api/templates", templateRoutes);

// ── Projects (top-level CRUD) ─────────────────────────────────────────────────
app.use("/api/projects", projectRoutes);

// ── Project-scoped nested routes  /api/projects/:projectId/... ────────────────
app.use("/api/projects/:projectId/customers", customerRoutes);
app.use("/api/projects/:projectId/analytics", analyticsRoutes);
app.use("/api/projects/:projectId/upload", uploadRoutes);
app.use("/api/projects/:projectId/kpis", kpiRoutes);
app.use("/api/projects/:projectId/ai", aiRoutes);

// ── Production static serving ─────────────────────────────────────────────────
if (process.env.NODE_ENV === "production") {
    app.use(express.static(path.join(__dirname, "/frontend/dist")));
    app.get("*", (req, res) => {
        res.sendFile(path.resolve(__dirname, "frontend", "dist", "index.html"));
    });
}

app.listen(ENV.PORT, async () => {
    console.log("CRM Dashboard running on http://localhost:" + ENV.PORT);
    await connectDB();
    await seedTemplates(); // auto-seeds 15 industry templates on first boot
});
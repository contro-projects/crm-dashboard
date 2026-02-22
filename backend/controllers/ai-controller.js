import { queryNaturalLanguage, detectAnomalies, generateBusinessRecommendations } from "../services/ai-service.js";
import Customer from "../models/customer-model.js";
import { redis } from "../lib/redis.js";

const AI_CHAT_TTL = 60 * 60; // 1 hour session
const MAX_HISTORY_TURNS = 10;

const getAISession = async (sessionId) => {
    const data = await redis.get(`ai_session:${sessionId}`);
    return data ? JSON.parse(data) : [];
};

const saveAISession = async (sessionId, history) => {
    const trimmed = history.slice(-MAX_HISTORY_TURNS);
    await redis.set(`ai_session:${sessionId}`, JSON.stringify(trimmed), "EX", AI_CHAT_TTL);
};

// Natural language query over project data — SSE streamed
export const naturalLanguageQuery = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { message, sessionId } = req.body;

        if (!message || !sessionId) {
            return res.status(400).json({ message: "message and sessionId are required" });
        }

        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders();

        const sendSSE = (event, data) => {
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        };

        const history = await getAISession(sessionId);

        let streamedMessage = "";
        streamedMessage = await queryNaturalLanguage(
            message,
            projectId,
            history,
            (delta) => sendSSE("token", delta)
        );

        sendSSE("done", { message: streamedMessage });
        res.end();

        await saveAISession(sessionId, [
            ...history,
            { role: "user", content: message },
            { role: "assistant", content: streamedMessage },
        ]);
    } catch (error) {
        console.error("Error in naturalLanguageQuery:", error.message);
        if (!res.headersSent) {
            return res.status(500).json({ message: "Server error" });
        }
        res.write(`event: error\ndata: ${JSON.stringify({ message: "AI error" })}\n\n`);
        res.end();
    }
};

export const getAnomalies = async (req, res) => {
    try {
        const { projectId } = req.params;
        const anomalies = await detectAnomalies(projectId);
        res.json({ anomalies });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getBusinessRecommendations = async (req, res) => {
    try {
        const { projectId } = req.params;
        const recommendations = await generateBusinessRecommendations(projectId);
        res.json({ recommendations });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

export const getTemplateController = async (req, res) => {
    try {
        const Template = (await import("../models/template-model.js")).default;
        const templates = await Template.find({}).lean();
        res.json({ templates });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};
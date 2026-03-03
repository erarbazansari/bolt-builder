import "dotenv/config";
import express from "express";
import cors from "cors";

import { findTemplate, llmStream } from "./llm/gemini.js";

const PORT = process.env.PORT;
const app = express();
app.use(express.json());

// Enable cross-origin isolation for SharedArrayBuffer support
app.use((req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    next();
});

app.use(
    cors({
        credentials: true,
        origin: process.env.FRONTEND_URL,
    }),
);

app.get("/", (_, res) => {
    res.send("server is running...");
});

app.post("/template", async (req, res) => {
    const propmt = req.body.prompt;
    const template = await findTemplate(propmt);
    if (template != "next" && template != "node" && template != "react") {
        return res.status(403).json({
            message: "you can't access this",
        });
    }
    return res.json({
        template,
    });
});

app.get("/chat", async (req, res) => {
    const prompt = req.query.prompt as string;
    const template = req.query.template as string;
    
    if (!prompt || !template) {
        return res.status(400).json({ error: "Missing prompt or template" });
    }
    
    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL!);

    try {
        await llmStream(prompt, template, (message: string) => {
            res.write(`data: ${message}\n\n`);
        });
        res.write(`data: ${JSON.stringify({ type: 'complete', message: 'Build completed!' })}\n\n`);
        res.end();
    } catch (error) {
        console.error("Stream error:", error);
        res.write(`data: ${JSON.stringify({ type: 'error', message: 'Error during build' })}\n\n`);
        res.end();
    }
});

app.listen(PORT, () => console.log("backend is running on port:", PORT));

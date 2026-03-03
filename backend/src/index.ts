import "dotenv/config";
import express from "express";
import cors from "cors";

import { findTemplate, llm } from "./llm/gemini.js";

const PORT = process.env.PORT;
const app = express();
app.use(express.json());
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

app.post("/llm", async (req, res) => {
    const { prompt, template } = req.body;
    const response = await llm(prompt, template);
    return res.json({
        response,
    });
});

app.listen(PORT, () => console.log("backend is running on port:", PORT));

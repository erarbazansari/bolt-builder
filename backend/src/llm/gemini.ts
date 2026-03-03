import { GoogleGenAI } from "@google/genai";
import { getSystemPrompt } from "../prompts.js";
import { getBasePrompt } from "../utils/getBasePrompt.js";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY! || "",
});

interface Callback {
    (message: string): void;
}

export async function llmStream(
    userInput: string,
    templateName: string,
    callback: Callback,
) {
    const BASE_PROMPT = getBasePrompt(templateName);

    const contents: any[] = [];

    // Add design instructions for frontend frameworks
    if (templateName === "react" || templateName === "next") {
        contents.push({
            role: "user",
            parts: [
                {
                    text: "For all designs I ask you to make, have them be beautiful, not cookie cutter. Make webpages that are fully featured and worthy for production.\n\nBy default, this template supports JSX syntax with Tailwind CSS classes, React hooks, and Lucide React for icons. Do not install other packages for UI themes, icons, etc unless absolutely necessary or I request them.\n\nUse icons from lucide-react for logos.\n\nUse stock photos from unsplash where appropriate, only valid URLs you know exist. Do not download the images, only link to them in image tags.\n\n",
                },
            ],
        });
    }

    // Add project context
    contents.push(
        {
            role: "user",
            parts: [
                {
                    text: `Here is an artifact that contains all files of the project visible to you.\nConsider the contents of ALL files in the project.\n\n${BASE_PROMPT}\n\nHere is a list of files that exist on the file system but are not being shown to you:\n\n  - .gitignore\n  - package-lock.json\n  - .bolt/prompt`,
                },
            ],
        },
        {
            role: "user",
            parts: [{ text: userInput }],
        },
    );

    // Send step update
    callback(
        JSON.stringify({
            type: "step",
            status: "in_progress",
            title: "Analyzing prompt",
        }),
    );

    const response = await ai.models.generateContentStream({
        model: "gemini-3-flash-preview",
        contents: contents,
        config: {
            systemInstruction: getSystemPrompt(),
            temperature: 0.5,
        },
    });

    let fullResponse = "";
    const processedFiles = new Set<string>();

    // Mark analyzing as completed
    callback(
        JSON.stringify({
            type: "step",
            status: "completed",
            title: "Analyzing prompt",
        }),
    );

    // Send file creation step
    callback(
        JSON.stringify({
            type: "step",
            status: "in_progress",
            title: "Creating project structure",
        }),
    );

    // Extract and send base prompt files first
    const baseFilePatterns = [
        /<boltAction\s+type="file"\s+filePath="([^"]+)">(.+?)<\/boltAction>/gs,
        /<boltAction[^>]*type="file"[^>]*filePath="([^"]+)"[^>]*>(.+?)<\/boltAction>/gis,
        /<boltAction[^>]*filePath="([^"]*)"[^>]*>([\s\S]*?)<\/boltAction>/g,
    ];

    const basePromptStr = BASE_PROMPT || "";
    for (const pattern of baseFilePatterns) {
        let match;
        while ((match = pattern.exec(basePromptStr)) !== null) {
            const filePath = match[1];
            const fileContent = match[2];

            if (filePath && !processedFiles.has(filePath)) {
                processedFiles.add(filePath);
                let decodedContent = (fileContent || "").trim();

                callback(
                    JSON.stringify({
                        type: "file",
                        path: filePath,
                        content: decodedContent,
                    }),
                );
            }
        }
    }

    for await (const chunk of response) {
        const text = chunk.text;
        if (text) {
            fullResponse += text;

            // Send raw stream chunks for terminal output (first 200 chars)
            const displayText = text.substring(0, 200).replace(/\n/g, " ");
            if (displayText.trim()) {
                callback(
                    JSON.stringify({
                        type: "output",
                        data: displayText,
                    }),
                );
            }
        }
    }

    // First, unescape HTML if needed
    let processedResponse = fullResponse;
    if (fullResponse.includes("&lt;boltAction")) {
        processedResponse = fullResponse
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&amp;/g, "&");
    }

    // Parse all files from the complete response
    const pattern = /<boltAction[^>]*type="file"[^>]*filePath="([^"]+)"[^>]*>([\s\S]*?)<\/boltAction>/g;
    
    let match;
    while ((match = pattern.exec(processedResponse)) !== null) {
        const filePath = match[1];
        const fileContent = match[2];

        if (filePath && !processedFiles.has(filePath)) {
            processedFiles.add(filePath);
            callback(
                JSON.stringify({
                    type: "file",
                    path: filePath,
                    content: (fileContent || "").trim(),
                }),
            );
        }
    }

    // Send final steps
    callback(
        JSON.stringify({
            type: "step",
            status: "completed",
            title: "Creating project structure",
        }),
    );
    callback(
        JSON.stringify({
            type: "step",
            status: "completed",
            title: "Generating components",
        }),
    );
    callback(
        JSON.stringify({
            type: "step",
            status: "completed",
            title: "Installing dependencies",
        }),
    );
    callback(
        JSON.stringify({
            type: "step",
            status: "completed",
            title: "Building application",
        }),
    );
}

export async function findTemplate(prompt: string) {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: prompt,
        config: {
            systemInstruction:
                "You are an expert AI assistant and exceptional senior software developer. please analyse this user propmpt and return which template is going to be the best for the requirement. only return the single word either ('node' or 'react' or 'next') choose the best one of them return the framework name. do not return anything extra",
        },
    });
    return (response.text || "react").trim().toLowerCase();
}

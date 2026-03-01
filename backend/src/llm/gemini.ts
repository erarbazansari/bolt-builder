import { GoogleGenAI } from "@google/genai";
import { getSystemPrompt } from "../prompts.js";
import { getBasePrompt } from "../utils/getBasePrompt.js";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY! || "",
});

export async function llm(userInput: string, templateName: string) {
    const BASE_PROMPT = getBasePrompt(templateName);

    // for llm design_inst+base_prompt+user_prompt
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

    const response = await ai.models.generateContentStream({
        model: "gemini-3-flash-preview",
        contents: contents,
        config: {
            systemInstruction: getSystemPrompt(),
            temperature: 0.5,
        },
    });
    for await (const chunk of response) {
        console.log(chunk.text);
    }
    return "done!";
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
    return response.text;
}

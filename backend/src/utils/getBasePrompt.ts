import { nextBasePrompt } from "../basePrompt/next.js";
import { nodeBasePrompt } from "../basePrompt/node.js";
import { reactBasePrompt } from "../basePrompt/react.js";

export function getBasePrompt(framework: string) {
    switch (framework) {
        case "node":
            return nodeBasePrompt;
        case "react":
            return reactBasePrompt;
        case "next":
            return nextBasePrompt;
    }
}

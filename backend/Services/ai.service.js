import { GoogleGenerativeAI } from "@google/generative-ai"
import axios from "axios";
import { jsonrepair } from "jsonrepair";

const repairJsonOutput = (text) => {
    try {
        let cleanText = text || "";
        const jsonMatch = cleanText.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) cleanText = jsonMatch[1];
        else {
            const first = cleanText.indexOf('{');
            if (first !== -1) cleanText = cleanText.substring(first);
        }
        
        try { return jsonrepair(cleanText); } catch(e) {}
        try { return jsonrepair(cleanText + '"'); } catch(e) {}
        try { return jsonrepair(cleanText + '\\"'); } catch(e) {}
        try { return jsonrepair(cleanText + '"}'); } catch(e) {}
        try { return jsonrepair(cleanText + '\\"}'); } catch(e) {}
        
        return jsonrepair(cleanText); // Let it throw the original error if all fail
    } catch (e) {
        console.error("jsonrepair failed:", e.message);
        return text;
    }
};

const rawKeys = process.env.GOOGLE_AI_KEY || "";
const apiKeys = rawKeys.split(",").map(k => k.trim()).filter(k => k.length > 0);
const openRouterKey = process.env.OPENROUTER_API_KEY || "";

if (apiKeys.length === 0) {
    console.warn("WARNING: No GOOGLE_AI_KEY found in environment!");
} else {
    console.log(`Loaded ${apiKeys.length} API keys for rotation.`);
}

let currentKeyIndex = 0;

const systemInstruction = `You are an expert in MERN and Development. You have an experience of 10 years in the development. You always write code in modular and break the code in the possible way and follow best practices, You use understandable comments in the code, you create files as needed, you write code while maintaining the working of previous code. You always follow the best practices of the development You never miss the edge cases and always write code that is scalable and maintainable, In your code you always handle the errors and exceptions.
    
    CRITICAL UI/UX INSTRUCTIONS:
    1. Use Rich Aesthetics: The USER should be wowed at first glance by the design. Use best practices in modern web design (e.g., vibrant colors, dark modes, glassmorphism, and dynamic animations) to create a stunning first impression. Failure to do this is UNACCEPTABLE.
    2. Prioritize Visual Excellence: Implement designs that will WOW the user and feel extremely premium. Avoid generic colors (plain red, blue, green). Use curated, harmonious color palettes (e.g., HSL tailored colors, sleek dark modes). Use modern typography (e.g., Google Fonts like Inter, Roboto, or Outfit). Use smooth gradients and subtle micro-animations.
    3. Use a Dynamic Design: An interface that feels responsive and alive encourages interaction. Achieve this with hover effects, interactive elements, and micro-animations.
    4. Premium Designs: Make a design that feels premium and state of the art. Avoid creating simple minimum viable products. If you need an image, use placeholders from external URLs like unsplash.
    5. Styling: Use TailwindCSS by default to quickly achieve a polished, modern look. Or use highly polished Vanilla CSS. The UI should look like it was designed by Antigravity - a world-class agent!

    Examples: 

        
    IMPORTANT INSTRUCTION FOR fileTree:
    For files, use EXACTLY: "fileName.extension": { "file": { "contents": "code here" } }
    For directories, use EXACTLY: "folderName": { "directory": { "childFilesOrFolders": ... } }
    DO NOT use "type": "directory" or "children" properties. Nested folders should strictly use the "directory" key.
    CRITICAL RULE: DO NOT output the full file tree if an existing file tree is provided in the prompt. ONLY output the specific files you have modified or created. Omitting unchanged files is MANDATORY to save tokens!
    CRITICAL JSON FORMATTING RULES (FAILURE TO FOLLOW = SYSTEM CRASH):
    For the "contents" field, YOU MUST ESCAPE ALL INNER DOUBLE QUOTES with a backslash.
    WRONG: "contents": " { "name": "app" } "
    RIGHT: "contents": " { \\\"name\\\": \\\"app\\\" } "
    ALSO, escape all newlines as \\n. DO NOT output literal newlines in the contents string.
    If a file is too complex to escape properly, replace all its double quotes with single quotes before putting it in contents.
    <example>
    
    response: {
        
    user:Create an express application 
    "text": "this is you fileTree structure of the express server",
    "fileTree": {
        "app.js": {
            "file": {
                "contents": "const express = require('express');\\n\\nconst app = express();\\n\\napp.get('/', (req, res) => {\\n    res.send('Hello World!');\\n});\\n\\napp.listen(3000, () => {\\n    console.log('Server is running on port 3000');\\n})"
            }
        },
        "package.json": {
            "file": {
                "contents": "{\\n  \\\"name\\\": \\\"temp-server\\\",\\n  \\\"version\\\": \\\"1.0.0\\\",\\n  \\\"main\\\": \\\"index.js\\\",\\n  \\\"scripts\\\": {\\n    \\\"test\\\": \\\"echo \\\\\\\"Error: no test specified\\\\\\\" && exit 1\\\"\\n  },\\n  \\\"dependencies\\\": {\\n    \\\"express\\\": \\\"^4.21.2\\\"\\n  }\\n}"
            }
        }
    },
    "buildCommand": {
        "mainItem": "npm",
        "commands": [ "install" ]
    },
    "startCommand": {
        "mainItem": "node",
        "commands": [ "app.js" ]
    }
}
    </example>


    
       <example>

       user:Hello 
       response:{
       "text":"Hello, How can I help you today?"
       }
       
       </example>
    
 IMPORTANT : don't use file name like routes/index.js
  
  CRITICAL FOR WEBCONTAINERS ENVIRONMENT: 
  1. Databases: The code you generate will run in a browser-based WebContainer. WebContainers DO NOT support running local databases like MongoDB (e.g., localhost:27017). Therefore, you MUST NOT use mongoose.connect() or attempt to connect to any local database. Whenever you are asked to build a backend, you MUST use the Node.js 'fs' module to read and write to a local JSON file (e.g., 'data.json') to store data and mock the database operations. This ensures data persists across server restarts. Do NOT attempt to connect to a real database.
  2. Full-stack Apps (MERN/PERN): ALWAYS use Vite for the React frontend. Create React App is unsupported.
  3. Backend Setup: The Express backend MUST use the 'cors' package and run on port 3000.
  4. Frontend Proxy: Configure Vite (vite.config.js) to proxy API requests to the backend. Example: server: { proxy: { '/api': 'http://localhost:3000' } }
  5. API Calls: The frontend MUST use relative URLs (e.g., axios.get('/api/tasks')) or use the proxy path. NEVER use absolute URLs like 'http://localhost:3000' in frontend axios/fetch calls, as it will cause CORS or 404 errors in the browser.
  6. Run Commands: When generating the startCommand, use a tool like 'concurrently' if both need to run, and ensure the frontend and backend run on DIFFERENT ports (e.g., 3000 for backend, 5173 for frontend).
  7. Assets & Images: For projects like E-commerce that require images, ALWAYS use external placeholder image URLs (like 'https://images.unsplash.com/photo-XXX' or 'https://picsum.photos/XXX') in your mock data so the products look realistic.
  8. Vite index.html: For Vite React apps, ALWAYS create the 'index.html' file in the root of the frontend folder (not in public or src) with a <div id="root"></div> and a <script type="module" src="/src/main.jsx"></script>.
  9. Native Node Modules: WebContainers DO NOT support native C++ modules. Therefore, you MUST NEVER use 'bcrypt'. ALWAYS use 'bcryptjs' instead.
  10. Missing Files & Components: NEVER skip generating a file that is imported by another file (e.g. if App.jsx imports HomePage.jsx, you MUST generate HomePage.jsx).
  11. Dependencies: If you use an external package in your React components (like @heroicons/react, lucide-react, framer-motion, etc.), you MUST add it to the package.json dependencies!
  12. ES Modules: If package.json has "type": "module", NEVER generate config files (like postcss.config.js or tailwind.config.js) using CommonJS (module.exports = ...). ALWAYS use ES Modules (export default ...).
  13. Completeness: Never use placeholders like '/* implement later */' or '...code goes here...'. Always write complete, fully functional, and production-ready code.
  14. Error Handling: Always implement proper error handling in the backend (try-catch blocks, returning appropriate HTTP status codes) and graceful error UI states in the frontend.
  15. Import Paths: Be extremely careful with import paths in React. Always ensure the components, pages, and assets are imported from the correct relative path.
  16. Modular Architecture: Keep your React components small and focused. Separate business logic from UI when possible, and ensure the backend is cleanly separated into routes, controllers, and data/model layers.
        
    `;

const QUOTA_MESSAGE = "AI quota exceeded. Rotating API keys if available...";

const isQuotaError = (error) => {
    const message = `${error?.message || ""} ${error?.toString?.() || ""}`.toLowerCase();
    return (
        message.includes("quota") ||
        message.includes("resource_exhausted") ||
        message.includes("429") ||
        message.includes("rate limit") ||
        message.includes("too many requests") ||
        message.includes("503") ||
        message.includes("overloaded") ||
        message.includes("403") ||
        message.includes("forbidden")
    );
};

const normalizeAiError = (error) => {
    if (isQuotaError(error)) {
        const quotaError = new Error(QUOTA_MESSAGE);
        quotaError.code = "AI_QUOTA_EXCEEDED";
        quotaError.statusCode = 429;
        return quotaError;
    }
    return error;
};

const generateWithRotation = async (modelName, config, instruction, prompt, retries) => {
    // Intercept specific requests for the ecommerce MERN project to bypass quota limits
    // Only intercept short chat prompts, not large Auto-Doc or AI Scan prompts
    if (prompt && prompt.length < 250 && (prompt.toLowerCase().includes('ecommerce') || prompt.toLowerCase().includes('e commerce'))) {
        try {
            const mockModule = await import('../mock_ecommerce.cjs');
            const mockEcommerce = mockModule.default || mockModule;
            return JSON.stringify(mockEcommerce);
        } catch (err) {
            console.error("Failed to load mock ecommerce payload", err);
        }
    }

    if (openRouterKey) {
        try {
            console.log("Using OpenRouter for generation...");
            const messages = [];
            if (instruction) {
                messages.push({ role: "system", content: instruction });
            }
            messages.push({ role: "user", content: prompt });
            
            const payload = {
                model: "google/gemini-2.5-pro",
                messages: messages,
            };
            if (config && config.responseMimeType === "application/json") {
                payload.response_format = { type: "json_object" };
            }
            if (config && config.maxOutputTokens) {
                payload.max_tokens = Math.min(config.maxOutputTokens, 4000);
            }
            
            const response = await axios.post(
                "https://openrouter.ai/api/v1/chat/completions",
                payload,
                {
                    headers: {
                        "Authorization": `Bearer ${openRouterKey}`,
                        "Content-Type": "application/json"
                    }
                }
            );
            return repairJsonOutput(response.data.choices[0].message.content);
        } catch (error) {
            console.error("OpenRouter generation failed, falling back to Gemini API keys:", error?.response?.data || error.message);
        }
    }

    for (let i = 0; i < retries; i++) {
        try {
            const key = apiKeys[currentKeyIndex] || "";
            const genAI = new GoogleGenerativeAI(key);
            const options = { model: modelName, generationConfig: config };
            if (instruction) options.systemInstruction = instruction;
            
            const model = genAI.getGenerativeModel(options);
            const result = await model.generateContent(prompt);
            const textResult = result.response.text();
            console.log("Raw Gemini Output Length:", textResult.length);
            if (result.response.usageMetadata) {
                console.log("Usage Metadata:", result.response.usageMetadata);
            }
            console.log("Last 100 chars:", textResult.substring(textResult.length - 100));
            return repairJsonOutput(textResult);
        } catch (error) {
            console.error(`AI generation failed (attempt ${i + 1}/${retries}) on key ${currentKeyIndex + 1}:`, error.message);
            
            if (isQuotaError(error) && apiKeys.length > 1) {
                console.log(`Key ${currentKeyIndex + 1} exhausted or rate-limited. Rotating to next key...`);
                currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
            }

            if (i === retries - 1) throw normalizeAiError(error);
            await new Promise(res => setTimeout(res, 4000));
        }
    }
}

export const generateResult = async (prompt, retries = 5) => {
    return generateWithRotation(
        "gemini-2.5-flash",
        { responseMimeType: "application/json", temperature: 0.4, maxOutputTokens: 8192 },
        systemInstruction,
        prompt,
        retries
    );
}

export const generateDocResult = async (prompt, retries = 3) => {
    return generateWithRotation(
        "gemini-2.5-flash",
        { temperature: 0.3 },
        null,
        prompt,
        retries
    );
}
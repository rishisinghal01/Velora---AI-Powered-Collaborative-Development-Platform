import { GoogleGenerativeAI } from "@google/generative-ai"
import axios from "axios";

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
    
    Examples: 

        
    IMPORTANT INSTRUCTION FOR fileTree:
    For files, use EXACTLY: "fileName.extension": { "file": { "contents": "code here" } }
    For directories, use EXACTLY: "folderName": { "directory": { "childFilesOrFolders": ... } }
    DO NOT use "type": "directory" or "children" properties. Nested folders should strictly use the "directory" key.
    CRITICAL: The string value for "contents" MUST be completely escaped! It cannot contain actual literal newlines. Replace all newlines with '\\n'. It must be a single-line valid JSON string.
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
                model: "google/gemini-2.5-flash",
                messages: messages,
            };
            if (config && config.responseMimeType === "application/json") {
                payload.response_format = { type: "json_object" };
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
            return response.data.choices[0].message.content;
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
            return result.response.text();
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
        { responseMimeType: "application/json", temperature: 0.4 },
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
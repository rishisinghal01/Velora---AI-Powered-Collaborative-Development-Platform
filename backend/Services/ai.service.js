import { GoogleGenerativeAI } from "@google/generative-ai"


const rawKeys = process.env.GOOGLE_AI_KEY || "";
const apiKeys = rawKeys.split(",").map(k => k.trim()).filter(k => k.length > 0);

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
  
  CRITICAL FOR WEBCONTAINERS ENVIRONMENT: The code you generate will run in a browser-based WebContainer. WebContainers DO NOT support running local databases like MongoDB (e.g., localhost:27017). 
  Therefore, you MUST NOT use mongoose.connect() or attempt to connect to any local database.
  Whenever you are asked to build a backend (even if the user specifically asks for a "MERN" stack project), you MUST use an IN-MEMORY ARRAY to store data and mock the database operations. Do NOT attempt to connect to a real database.
        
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
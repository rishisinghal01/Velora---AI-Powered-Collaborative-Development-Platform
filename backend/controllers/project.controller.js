import projectService from '../Services/project.service.js';
import { validationResult } from 'express-validator';
import userModel from '../models/user.model.js';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { generateResult, generateDocResult } from '../Services/ai.service.js';
import { executeSandboxedCode } from '../Services/execution.service.js';
import { getProblemByTitle } from '../Services/problems.service.js';
import redisClient from '../Services/redis.service.js';
import FormData from 'form-data';
import axios from 'axios';
import fsSync from 'fs';

const aiErrorResponse = (res, err, fallbackMessage) => {
    const status = err?.statusCode || err?.status || 500;
    const message = err?.message || fallbackMessage;
    return res.status(status).json({ error: message });
};

const getAuthenticatedUserId = async (req) => {
    if (req.user?.id || req.user?._id) {
        return req.user.id || req.user._id;
    }
    const loggedInUser = await userModel.findOne({ email: req.user?.email });
    if (!loggedInUser) {
        const err = new Error("Authenticated user not found");
        err.statusCode = 401;
        throw err;
    }
    return loggedInUser._id;
};

export const createProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).send({ errors: errors.array() });
    }

    try {
        const { name } = req.body;
        const userId = await getAuthenticatedUserId(req);
        const newproject = await projectService.createProject({ name, userId });
        return res.status(200).json(newproject);
    } catch (err) {
        return res.status(err.statusCode || 400).send(err.message);
    }
};

export const getAllProject = async (req, res) => {
    try {
        const userId = await getAuthenticatedUserId(req);
        const alluserPorjects = await projectService.getAllProjectByUserId({ userId });
        return res.status(200).json({
            projects: alluserPorjects
        });
    } catch (err) {
        console.log(err.message);
        return res.status(err.statusCode || 400).json({ error: err.message });
    }
};

export const addUserToProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    try {
        const { projectId, users } = req.body;
        const userId = await getAuthenticatedUserId(req);
        const project = await projectService.addUserToProject({
            projectId,
            users,
            userId
        });
        return res.status(200).json({ project });
    } catch (err) {
        console.log(err.message);
        return res.status(err.statusCode || 400).json({ errors: err.message });
    }
};

export const getProjectByyId = async (req, res) => {
    const { projectId } = req.params;
    try {
        const userId = await getAuthenticatedUserId(req);
        const project = await projectService.getProjectById({ projectId, userId });
        return res.status(200).json({ project });
    } catch (err) {
        console.log(err);
        return res.status(err.statusCode || 400).json({ error: err.message });
    }
};

export const updateFileTree = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const { projectId, fileTree } = req.body;
        const userId = await getAuthenticatedUserId(req);
        const project = await projectService.updateFileTree({
            projectId,
            fileTree,
            userId
        });

        return res.status(200).json({ project });
    } catch (err) {
        console.log(err);
        return res.status(err.statusCode || 400).json({ error: err.message });
    }
};

export const removeUserFromProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    try {
        const { projectId, userIdToRemove } = req.body;
        const userId = await getAuthenticatedUserId(req);
        const project = await projectService.removeUserFromProject({
            projectId,
            userIdToRemove,
            userId
        });
        return res.status(200).json({ project });
    } catch (err) {
        console.log(err.message);
        return res.status(err.statusCode || 400).json({ error: err.message });
    }
};

export const sanitizeTreeKey = (key) => {
    if (
        typeof key !== 'string' ||
        key.length === 0 ||
        key === '.' ||
        key === '..' ||
        key.includes('/') ||
        key.includes('\\') ||
        key.includes('\0')
    ) {
        const err = new Error(`Invalid file or directory name: ${String(key)}`);
        err.statusCode = 400;
        throw err;
    }
    return key;
};

export const writeTreeToDisk = async (tree, currentPath, rootDir = currentPath) => {
    if (!tree || typeof tree !== 'object' || Array.isArray(tree)) {
        const err = new Error('Invalid fileTree structure');
        err.statusCode = 400;
        throw err;
    }

    const resolvedRoot = path.resolve(rootDir);

    for (const rawKey of Object.keys(tree)) {
        const safeKey = sanitizeTreeKey(rawKey);
        const item = tree[rawKey];
        if (!item || typeof item !== 'object') continue;

        const fullPath = path.resolve(currentPath, safeKey);
        if (!fullPath.startsWith(resolvedRoot + path.sep)) {
            const err = new Error(`Path traversal detected for key: ${rawKey}`);
            err.statusCode = 400;
            throw err;
        }

        if (item.file) {
            await fs.writeFile(fullPath, typeof item.file.contents === 'string' ? item.file.contents : "");
        } else if (item.directory) {
            await fs.mkdir(fullPath, { recursive: true });
            await writeTreeToDisk(item.directory, fullPath, resolvedRoot);
        }
    }
};

export const executeCode = async (req, res) => {
    try {
        const { language, code, input, isPractice, problemTitle } = req.body;

        if (isPractice) {
            const problem = getProblemByTitle(problemTitle);
            if (!problem) {
                return res.status(400).json({ error: "Unknown practice problem" });
            }

            const testCaseIndex = problem.testCases.findIndex((tc) => tc.input === input);
            if (testCaseIndex === -1) {
                return res.status(400).json({ error: "Invalid test case for problem" });
            }

            const canonicalTestCase = problem.testCases[testCaseIndex];
            const prompt = `You are a C++ evaluation engine analyzing a solution for the problem "${problem.title}".
Here is the user's C++ code (a class Solution without a main function):
\`\`\`cpp
${code}
\`\`\`
The input test case is:
${canonicalTestCase.input}
The expected output is:
${canonicalTestCase.expected}

Determine if the code logic correctly produces the expected output. Also consider typical edge cases and compilation syntax.
Respond strictly in this JSON format:
{
  "output": "The exact stdout or return value that this code would produce for the given input",
  "error": "Any compilation errors or runtime errors (leave empty if none)",
  "passed": true/false
}
Do not include markdown blocks around the JSON. Return only the JSON object.`;

            let aiResponse;
            try {
                aiResponse = await generateResult(prompt);
            } catch (err) {
                return aiErrorResponse(
                    res,
                    err,
                    "Practice AI evaluation failed. Please try again."
                );
            }

            try {
                const cleanJson = aiResponse.replace(/^```json\s*/, "").replace(/\s*```$/, "");
                const parsed = JSON.parse(cleanJson);
                const passed = Boolean(parsed.passed) && !parsed.error;

                if (passed) {
                    const userId = await getAuthenticatedUserId(req);
                    const proofKey = `practice:passed:${userId}:${problem.title}`;
                    await redisClient.sadd(proofKey, String(testCaseIndex));
                    await redisClient.expire(proofKey, 900);
                }

                return res.status(200).json({
                    output: typeof parsed.output === "string" ? parsed.output : String(parsed.output ?? ""),
                    stderr: parsed.error || "",
                    passed
                });
            } catch {
                return res.status(200).json({
                    output: "",
                    stderr: "AI Engine failed to parse the result: " + aiResponse,
                    passed: false
                });
            }
        }

        const result = await executeSandboxedCode({ language, code, input });
        return res.status(200).json(result);
    } catch (err) {
        console.error(err);
        return res.status(err.statusCode || 500).json({ error: err.message });
    }
};

export const deleteProject = async (req, res) => {
    try {
        const { projectId } = req.params;
        const loggedInUser = await userModel.findOne({ email: req.user.email });
        
        await projectService.deleteProject({
            projectId,
            userId: loggedInUser._id
        });
        
        res.status(200).json({ message: "Project deleted successfully" });
    } catch (err) {
        console.log(err.message);
        res.status(400).json({ error: err.message });
    }
}

export const getAiFix = async (req, res) => {
    try {
        const { prompt } = req.body;
        const result = await generateResult(prompt);
        res.status(200).json({ message: result });
    } catch (err) {
        console.error(err);
        return aiErrorResponse(res, err, "Failed to get AI fix");
    }
}

export const getAiScan = async (req, res) => {
    try {
        const { code, filename } = req.body;
        if (!code) {
            return res.status(400).json({ error: "Code is required for scanning." });
        }

        const prompt = `
You are a Senior Security Engineer and Code Reviewer. Analyze the following code snippet from the file "${filename || 'unknown'}".
Provide a brief markdown report covering:
1. **Security Vulnerabilities**: Identify any security risks (e.g. XSS, injection, path traversal) and how to fix them. If none, state "No critical vulnerabilities found".
2. **Big-O Complexity**: Analyze the Time and Space complexity of the core logic.
3. **Best Practices**: 1-2 bullet points on how to improve the code quality.

Code:
\`\`\`
${code}
\`\`\`

Return ONLY the markdown report.
`;
        const result = await generateDocResult(prompt);
        res.status(200).json({ report: result });
    } catch (err) {
        console.error(err);
        return aiErrorResponse(res, err, "Failed to scan code");
    }
}

export const getAutoDoc = async (req, res) => {
    try {
        const { fileTree } = req.body;
        if (!fileTree) {
            return res.status(400).json({ error: "fileTree is required for Auto-Doc." });
        }

        const prompt = `
You are a Senior Technical Writer and Developer. I will provide a JSON representation of my project's file tree.
Your task is to generate a comprehensive, professional \`README.md\` for this project.
Include:
1. A catchy project title and description based on inferred context from the files.
2. An overview of the project structure.
3. Setup and Installation instructions.
4. Available Scripts (if package.json is found).
5. Technology Stack used.

File Tree:
\`\`\`json
${JSON.stringify(fileTree, null, 2)}
\`\`\`

Return ONLY the raw Markdown content. Do not wrap it in \`\`\`markdown or \`\`\`.
`;
        let result = await generateDocResult(prompt);
        // Strip markdown blocks if Gemini accidentally includes them
        result = result.replace(/^```[a-z]*\s*/i, "").replace(/\s*```$/i, "");
        res.status(200).json({ readme: result });
    } catch (err) {
        console.error(err);
        return aiErrorResponse(res, err, "Failed to generate Auto-Doc");
    }
}

export const deployToIPFS = async (req, res) => {
    const tempDir = path.join(os.tmpdir(), `deploy-${Date.now()}-${Math.floor(Math.random() * 10000)}`);
    try {
        const { fileTree } = req.body;
        if (!fileTree) return res.status(400).json({ error: "fileTree is required" });
        if (!process.env.PINATA_JWT) return res.status(500).json({ error: "PINATA_JWT is not configured in backend .env" });

        await fs.mkdir(tempDir, { recursive: true });
        await writeTreeToDisk(fileTree, tempDir, tempDir);

        const formData = new FormData();
        const appendFilesToFormData = async (currentPath, basePath) => {
            const items = await fs.readdir(currentPath, { withFileTypes: true });
            for (const item of items) {
                const fullPath = path.join(currentPath, item.name);
                const relativePath = path.relative(basePath, fullPath);
                const pinataPath = `project/${relativePath}`;

                if (item.isDirectory()) {
                    await appendFilesToFormData(fullPath, basePath);
                } else {
                    formData.append('file', fsSync.createReadStream(fullPath), {
                        filepath: pinataPath
                    });
                }
            }
        };

        await appendFilesToFormData(tempDir, tempDir);

        const response = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
            maxBodyLength: "Infinity",
            headers: {
                ...formData.getHeaders(),
                Authorization: `Bearer ${process.env.PINATA_JWT}`
            }
        });

        return res.status(200).json({
            cid: response.data.IpfsHash,
            url: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`
        });
    } catch (err) {
        console.error("IPFS Deploy Error:", err.response?.data || err.message);
        return res.status(err.statusCode || 500).json({ error: err.statusCode === 400 ? err.message : "Failed to deploy to IPFS" });
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
};
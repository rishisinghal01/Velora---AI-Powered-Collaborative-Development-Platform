import axios from "axios";

const DEFAULT_PISTON_URL = "https://emkc.org/api/v2/piston/execute";
const MAX_CODE_LENGTH = 50000;
const EXECUTION_TIMEOUT_MS = 10000;

const LANGUAGE_RUNTIME_MAP = {
  javascript: { language: "javascript", version: "18.15.0", filename: "main.js" },
  cpp: { language: "c++", version: "10.2.0", filename: "main.cpp" }
};

export const executeSandboxedCode = async ({ language, code, input = "" }) => {
  const runtime = LANGUAGE_RUNTIME_MAP[language];
  if (!runtime) {
    const err = new Error("Unsupported language");
    err.statusCode = 400;
    throw err;
  }

  if (typeof code !== "string" || !code.trim()) {
    const err = new Error("Code is required");
    err.statusCode = 400;
    throw err;
  }

  if (code.length > MAX_CODE_LENGTH) {
    const err = new Error("Code exceeds maximum allowed length");
    err.statusCode = 400;
    throw err;
  }

  if (process.env.CODE_EXECUTION_ENABLED === "false") {
    return {
      output: "",
      stderr: "",
      error: "Server-side code execution is disabled. Use the in-browser WebContainer for Node.js projects."
    };
  }

  const pistonUrl = process.env.PISTON_API_URL || DEFAULT_PISTON_URL;

  try {
    const response = await axios.post(
      pistonUrl,
      {
        language: runtime.language,
        version: runtime.version,
        files: [{ name: runtime.filename, content: code }],
        stdin: typeof input === "string" ? input : "",
        compile_timeout: EXECUTION_TIMEOUT_MS,
        run_timeout: EXECUTION_TIMEOUT_MS
      },
      { timeout: EXECUTION_TIMEOUT_MS + 2000 }
    );

    const compile = response.data?.compile || {};
    const run = response.data?.run || {};

    if (compile.code && compile.code !== 0) {
      return {
        output: compile.stdout || "",
        stderr: compile.stderr || compile.output || "Compilation failed",
        error: "Compilation failed"
      };
    }

    const stderr = run.stderr || "";
    const output = run.stdout || "";
    const error = run.code && run.code !== 0 ? `Process exited with code ${run.code}` : undefined;

    return { output, stderr, error };
  } catch (err) {
    const message = err.response?.data?.message || err.message || "Sandbox execution service unavailable";
    return {
      output: "",
      stderr: "",
      error: `Sandboxed execution failed: ${message}`
    };
  }
};

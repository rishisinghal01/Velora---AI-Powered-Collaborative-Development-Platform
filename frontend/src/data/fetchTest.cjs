const { LeetCode } = require("leetcode-query");
const leetcode = new LeetCode();

async function run() {
    try {
        const p = await leetcode.problem("longest-common-prefix");
        console.log("Title:", p.title);
        console.log("Difficulty:", p.difficulty);
        console.log("Content Length:", p.content ? p.content.length : 0);
        
        // Find C++ code snippet
        let cppCode = "";
        if (p.codeSnippets) {
            const cppSnippet = p.codeSnippets.find(s => s.langSlug === "cpp");
            if (cppSnippet) cppCode = cppSnippet.code;
        }
        console.log("Code snippet:", cppCode.substring(0, 50));
    } catch (e) {
        console.error("Error:", e.message);
    }
}
run();

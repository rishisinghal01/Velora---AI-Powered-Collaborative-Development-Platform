const { LeetCode } = require("leetcode-query");
const leetcode = new LeetCode();

async function run() {
    const p = await leetcode.problem("longest-common-prefix");
    console.log(p.content);
}
run();

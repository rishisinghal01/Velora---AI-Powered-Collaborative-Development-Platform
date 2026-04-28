const { LeetCode } = require("leetcode-query");
const leetcode = new LeetCode();

async function main() {
    const problem = await leetcode.problem("two-sum");
    console.log(problem.content.substring(0, 500));
}
main();

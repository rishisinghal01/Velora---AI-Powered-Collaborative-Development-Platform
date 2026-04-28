const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
let problems = JSON.parse(fs.readFileSync(path.join(dir, 'problems.json'), 'utf8'));

problems.forEach(p => {
    // Remove HTML tags from examples
    p.examples.forEach(ex => {
        if (ex.input) ex.input = ex.input.replace(/<[^>]+>/g, '').trim();
        if (ex.output) ex.output = ex.output.replace(/<[^>]+>/g, '').trim();
    });
    // Remove HTML tags from testcases
    p.testCases.forEach(tc => {
        if (tc.input) tc.input = tc.input.replace(/<[^>]+>/g, '').trim();
        if (tc.expected) tc.expected = tc.expected.replace(/<[^>]+>/g, '').trim();
    });
    
    // Remove the main block and includes from starter code
    if (p.starterCode && p.starterCode.cpp) {
        let code = p.starterCode.cpp;
        // Strip everything before 'class Solution'
        const classIndex = code.indexOf('class Solution');
        if (classIndex !== -1) {
            code = code.substring(classIndex);
        }
        // Strip the main block if it was appended
        const mainIndex = code.indexOf('int main()');
        if (mainIndex !== -1) {
            code = code.substring(0, mainIndex).trim();
        }
        p.starterCode.cpp = code;
    }
});

fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log("Fixed tags and stripped boilerplate!");

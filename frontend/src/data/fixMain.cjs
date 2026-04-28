const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
let problems = JSON.parse(fs.readFileSync(path.join(dir, 'problems.json'), 'utf8'));

problems.forEach(p => {
   if (p.starterCode && p.starterCode.cpp && !p.starterCode.cpp.includes('main()')) {
       // Add basic imports and main block
       let newCode = `#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\n#include <queue>\n#include <unordered_map>\nusing namespace std;\n\n` + p.starterCode.cpp;
       newCode += `\n\nint main() {\n    // TODO: Parse standard input, instantiate Solution, and print output to stdout\n    return 0;\n}`;
       p.starterCode.cpp = newCode;
   }
});

fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log("Fixed main() for all problems!");

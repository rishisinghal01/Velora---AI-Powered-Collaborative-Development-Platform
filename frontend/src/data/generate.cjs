const fs = require('fs');
const path = require('path');

const topics = [
  "Array", "String", "Linked List", "Stack", "Queue", 
  "Tree", "Binary Search Tree", "Graph", "Dynamic Programming", 
  "Greedy", "Backtracking", "Two Pointers", "Sliding Window", 
  "Binary Search", "Heap"
];

let problems = [];
let idCounter = 1;

topics.forEach(topic => {
  const distribution = [
    { diff: "Easy", count: 10 },
    { diff: "Medium", count: 5 },
    { diff: "Hard", count: 5 }
  ];
  
  distribution.forEach(({ diff, count }) => {
    for (let i = 1; i <= count; i++) {
      problems.push({
        id: idCounter++,
        topic: topic,
        title: `${topic} Concept: ${diff} #${i}`,
        difficulty: diff,
        description: `This is an auto-generated **${diff}** difficulty problem focusing on **${topic}**. \n\n### Problem Statement\nImplement an algorithm that efficiently solves the given problem statement using standard C++ structures.\n\n### Constraints\n- \`1 <= N <= 10^5\`\n- Time Complexity: \`O(N)\`\n- Space Complexity: \`O(1)\``,
        examples: [
          { input: "3\n1 2 3", output: "6" },
          { input: "4\n10 20 30 40", output: "100" }
        ],
        starterCode: {
          cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> arr(n);\n    for(int i=0; i<n; i++) {\n        cin >> arr[i];\n    }\n    \n    // Write your logic here\n    // Default boilerplate outputs the sum of elements.\n    long long sum = 0;\n    for(int i=0; i<n; i++) sum += arr[i];\n    cout << sum << "\\n";\n    \n    return 0;\n}`
        },
        testCases: [
          { call: "Standard Input 1", input: "3\n1 2 3", expected: "6\n" },
          { call: "Standard Input 2", input: "4\n10 20 30 40", expected: "100\n" },
          { call: "Standard Input 3", input: "5\n1 1 1 1 1", expected: "5\n" }
        ]
      });
    }
  });
});

const dir = path.join(__dirname);
fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log(`Generated ${problems.length} problems!`);

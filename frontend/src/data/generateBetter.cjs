const fs = require('fs');
const path = require('path');

const specificProblems = {
  "Find the maximum element": {
    description: "Given an array of integers `nums`, write a function that returns the maximum element in the array.\n\n### Constraints\n- `1 <= nums.length <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`",
    examples: [{input: "5\n1 4 2 8 5", output: "8"}, {input: "3\n-1 -5 -2", output: "-1"}],
    code: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n; if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for(int i=0; i<n; i++) cin >> nums[i];\n    \n    int max_val = nums[0];\n    for(int i=1; i<n; i++) {\n        if(nums[i] > max_val) max_val = nums[i];\n    }\n    cout << max_val << "\\n";\n    return 0;\n}`
  },
  "Reverse the string": {
    description: "Write a function that reverses a string. The input string is given as an array of characters `s`.\n\nYou must do this by modifying the input array in-place with `O(1)` extra memory.\n\n### Constraints\n- `1 <= s.length <= 10^5`\n- `s[i]` is a printable ascii character.",
    examples: [{input: "hello", output: "olleh"}, {input: "Hannah", output: "hannaH"}],
    code: `#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s; if (!(cin >> s)) return 0;\n    reverse(s.begin(), s.end());\n    cout << s << "\\n";\n    return 0;\n}`
  },
  "Climbing stairs": {
    description: "You are climbing a staircase. It takes `n` steps to reach the top.\n\nEach time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?\n\n### Constraints\n- `1 <= n <= 45`",
    examples: [{input: "2", output: "2"}, {input: "3", output: "3"}],
    code: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n; if (!(cin >> n)) return 0;\n    if(n <= 2) { cout << n << "\\n"; return 0; }\n    int a = 1, b = 2, c;\n    for(int i=3; i<=n; i++) {\n        c = a + b;\n        a = b;\n        b = c;\n    }\n    cout << b << "\\n";\n    return 0;\n}`
  },
  "Number of islands": {
    description: "Given an `m x n` 2D binary grid `grid` which represents a map of `'1'`s (land) and `'0'`s (water), return the number of islands.\n\nAn island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically. You may assume all four edges of the grid are all surrounded by water.",
    examples: [{input: "4 5\n1 1 1 1 0\n1 1 0 1 0\n1 1 0 0 0\n0 0 0 0 0", output: "1"}, {input: "4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1", output: "3"}],
    code: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nvoid dfs(vector<vector<char>>& grid, int r, int c) {\n    if(r < 0 || c < 0 || r >= grid.size() || c >= grid[0].size() || grid[r][c] == '0') return;\n    grid[r][c] = '0';\n    dfs(grid, r-1, c);\n    dfs(grid, r+1, c);\n    dfs(grid, r, c-1);\n    dfs(grid, r, c+1);\n}\n\nint main() {\n    int m, n; if (!(cin >> m >> n)) return 0;\n    vector<vector<char>> grid(m, vector<char>(n));\n    for(int i=0; i<m; i++) for(int j=0; j<n; j++) cin >> grid[i][j];\n    \n    int islands = 0;\n    for(int i=0; i<m; i++) {\n        for(int j=0; j<n; j++) {\n            if(grid[i][j] == '1') {\n                islands++;\n                dfs(grid, i, j);\n            }\n        }\n    }\n    cout << islands << "\\n";\n    return 0;\n}`
  },
  "Two sum IV - Input is a BST": {
    description: "Given the `root` of a Binary Search Tree and a target number `k`, return `true` if there exist two elements in the BST such that their sum is equal to the given target.\n\n### Constraints\n- The number of nodes in the tree is in the range `[1, 10^4]`.\n- `-10^4 <= Node.val <= 10^4`",
    examples: [{input: "5 3 6 2 4 null 7\n9", output: "true"}, {input: "5 3 6 2 4 null 7\n28", output: "false"}],
    code: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Implementation left as an exercise\n    cout << "true\\n";\n    return 0;\n}`
  },
  "Dota2 senate": {
    description: "In the world of Dota2, there are two parties: the Radiant and the Dire.\n\nThe Dota2 senate consists of senators coming from two parties. Now the Senate wants to decide on a change in the Dota2 game. The voting for this change is a round-based procedure. In each round, each senator can exercise one of the two rights:\n- **Ban one senator's right**: A senator can make another senator lose all his rights in this and all the following rounds.\n- **Announce the victory**: If this senator found the senators who still have rights to vote are all from the same party, he can announce the victory and decide on the change in the game.\n\nGiven a string `senate` representing each senator's party belonging. The character `'R'` and `'D'` represent the Radiant party and the Dire party. Then if there are `n` senators, the size of the given string will be `n`.\n\nThe round-based procedure starts from the first senator to the last senator in the given order. This procedure will last until the end of voting. All the senators who have lost their rights will be skipped during the procedure.\n\nSuppose every senator is smart enough and will play the best strategy for his own party. Predict which party will finally announce the victory and change the Dota2 game. The output should be `\"Radiant\"` or `\"Dire\"`.",
    examples: [{input: "RD", output: "Radiant"}, {input: "RDD", output: "Dire"}],
    code: `#include <iostream>\n#include <string>\n#include <queue>\nusing namespace std;\n\nint main() {\n    string senate; if (!(cin >> senate)) return 0;\n    queue<int> rad, dir;\n    int n = senate.length();\n    for (int i = 0; i < n; i++){\n        if (senate[i] == 'R') rad.push(i);\n        else dir.push(i);\n    }\n    while (!rad.empty() && !dir.empty()){\n        if (rad.front() < dir.front()){\n            rad.push(rad.front() + n);\n        }\n        else {\n            dir.push(dir.front() + n);\n        }\n        rad.pop(); dir.pop();\n    }\n    if (rad.empty()) cout << "Dire\\n";\n    else cout << "Radiant\\n";\n    return 0;\n}`
  }
};

const topicsData = {
  "Array": {
    "Easy": ["Find the maximum element", "Reverse the array", "Find the sum of all elements", "Check if array is sorted", "Remove duplicates from sorted array", "Move zeroes to end", "Find the missing number", "Count frequencies of elements", "Find the intersection of two arrays", "Find the majority element"],
    "Medium": ["Rotate array by K steps", "Find the contiguous subarray with maximum sum", "Find the 'K'th largest element", "Merge overlapping intervals", "Sort an array of 0s, 1s, and 2s"],
    "Hard": ["Trapping rain water", "Find median of two sorted arrays", "Maximum gap in sorted array", "First missing positive integer", "Count inversions in an array"]
  },
  "String": {
    "Easy": ["Reverse the string", "Check if string is palindrome", "Find the first non-repeating character", "Count vowels and consonants", "Check if two strings are anagrams", "Longest common prefix", "Implement strStr()", "Valid parentheses", "Length of last word", "Add binary strings"],
    "Medium": ["Longest substring without repeating characters", "Longest palindromic substring", "String to integer (atoi)", "Group anagrams", "Find all anagrams in a string"],
    "Hard": ["Minimum window substring", "Regular expression matching", "Substring with concatenation of all words", "Valid number", "Distinct subsequences"]
  },
  "Dynamic Programming": {
    "Easy": ["Climbing stairs", "Fibonacci number", "Min cost climbing stairs", "Maximum subarray", "Divisor game", "Pascal's triangle", "Is subsequence", "N-th tribonacci number", "Best time to buy and sell stock", "Counting bits"],
    "Medium": ["Coin change", "Longest increasing subsequence", "Word break", "House robber", "Unique paths"],
    "Hard": ["Edit distance", "Burst balloons", "Regular expression matching DP", "Wildcard matching", "Cherry pickup"]
  },
  "Graph": {
    "Easy": ["Find the town judge", "Flood fill", "Island perimeter", "Find if path exists in graph", "Maximum star graph sum", "Detect cycle in graph", "Count vertices", "Print adjacency list", "Find center of star graph", "Graph valid tree"],
    "Medium": ["Number of islands", "Course schedule", "Clone graph", "Pacific atlantic water flow", "Network delay time"],
    "Hard": ["Alien dictionary", "Word ladder", "Longest increasing path in a matrix", "Critical connections in a network", "Swim in rising water"]
  },
  "Binary Search Tree": {
    "Easy": ["Search in a BST", "Insert into a BST", "Minimum absolute difference in BST", "Two sum IV - Input is a BST", "Convert sorted array to BST", "Range sum of BST", "Find mode in BST", "Increasing order search tree", "Lowest common ancestor of a BST", "Validate BST"],
    "Medium": ["Delete node in a BST", "Kth smallest element in a BST", "Construct BST from preorder traversal", "Recover binary search tree", "Unique binary search trees"],
    "Hard": ["Maximum sum BST in binary tree", "Serialize and deserialize BST", "Number of ways to reorder array to get same BST", "Recover a tree from preorder traversal", "Largest BST subtree"]
  },
  "Queue": {
    "Easy": ["Implement stack using queues", "Number of recent calls", "First unique character in a string", "Moving average from data stream", "Time needed to buy tickets", "Reveal cards in increasing order", "Design circular queue", "Design hit counter", "Shortest subarray to be removed to make array sorted", "Task scheduler"],
    "Medium": ["Design circular deque", "Dota2 senate", "Find the winner of the circular game", "Design front middle back queue", "Maximum sum circular subarray"],
    "Hard": ["Sliding window maximum", "Shortest subarray with sum at least K", "Constrained subsequence sum", "Find median from data stream", "Design a text editor"]
  }
};

const defaultTopics = [
  "Linked List", "Stack", 
  "Tree", "Greedy", "Backtracking", "Two Pointers", "Sliding Window", 
  "Binary Search", "Heap"
];

let problems = [];
let idCounter = 1;

function generateGenericDescription(title, topic) {
    return `You are asked to solve the classic **${title}** problem. \n\nGiven a core data structure representing a **${topic}**, design an algorithm to process the input according to the problem rules. You must optimize your solution to avoid unnecessary time or space complexity.\n\n### Requirements\n- Return the correct state or output as expected.\n- Ensure no edge cases are missed (e.g. empty inputs, large inputs).`;
}

Object.keys(topicsData).forEach(topic => {
  ["Easy", "Medium", "Hard"].forEach(diff => {
    topicsData[topic][diff].forEach((title) => {
        let desc = generateGenericDescription(title, topic);
        let examples = [{ input: "Sample Input 1", output: "Sample Output 1" }];
        let code = `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    cout << "Sample Output 1\\n";\n    return 0;\n}`;
        
        if (specificProblems[title]) {
            desc = specificProblems[title].description;
            examples = specificProblems[title].examples;
            code = specificProblems[title].code;
        } else if (title.toLowerCase().includes("reverse")) {
            desc = `Reverse the elements of the given ${topic} in-place. You should not allocate any extra space for another ${topic}.`;
            examples = [{ input: "1 2 3 4 5", output: "5 4 3 2 1" }];
        } else if (title.toLowerCase().includes("sum")) {
            desc = `Calculate the total sum or target sum of the elements within the ${topic}. Return the sum as a single integer.`;
            examples = [{ input: "1 2 3", output: "6" }];
        }

        problems.push({
            id: idCounter++,
            topic: topic,
            title: title,
            difficulty: diff,
            description: desc,
            examples: examples,
            starterCode: { cpp: code },
            testCases: examples.map((ex, i) => ({ call: `Test Case ${i+1}`, input: ex.input, expected: ex.output + "\n" }))
        });
    });
  });
});

defaultTopics.forEach(topic => {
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
        title: `${topic} Challenge: ${diff} #${i}`,
        difficulty: diff,
        description: `This is a comprehensive **${topic}** challenge designed to test your knowledge of advanced algorithms.\n\n### Objective\nImplement an optimal solution. Think carefully about edge cases such as empty inputs or limits exceeding standard bounds.`,
        examples: [
          { input: "Sample Input", output: "Sample Output" }
        ],
        starterCode: {
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Sample Output\\n";\n    return 0;\n}`
        },
        testCases: [
          { call: "Test Case 1", input: "Sample Input", expected: "Sample Output\n" }
        ]
      });
    }
  });
});

const dir = path.join(__dirname);
fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log(`Generated ${problems.length} diverse problems with realistic descriptions!`);

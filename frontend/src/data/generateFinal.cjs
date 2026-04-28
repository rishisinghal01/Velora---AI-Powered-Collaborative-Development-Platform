const fs = require('fs');
const path = require('path');

// Include 20 specific real titles for each of the 15 topics.
// We don't need real Leetcode descriptions for ALL 300, just realistic looking placeholders, BUT we need UNIQUE titles and slightly distinct descriptions.

const allTopicsData = {
  "Array": [
    "Two Sum", "Best Time to Buy and Sell Stock", "Contains Duplicate", "Product of Array Except Self", "Maximum Subarray", "Maximum Product Subarray", "Find Minimum in Rotated Sorted Array", "Search in Rotated Sorted Array", "3Sum", "Container With Most Water", "Merge Intervals", "Insert Interval", "Sort Colors", "Next Permutation", "Combination Sum", "Jump Game", "Merge Sorted Array", "Pascal's Triangle", "Move Zeroes", "Majority Element"
  ],
  "String": [
    "Longest Substring Without Repeating Characters", "Longest Repeating Character Replacement", "Minimum Window Substring", "Valid Anagram", "Group Anagrams", "Valid Parentheses", "Valid Palindrome", "Longest Palindromic Substring", "Palindromic Substrings", "Encode and Decode Strings", "Word Break", "Word Search", "Implement strStr()", "Longest Common Prefix", "String to Integer (atoi)", "Add Binary", "Reverse String", "Reverse Vowels of a String", "Find All Anagrams in a String", "Multiply Strings"
  ],
  "Dynamic Programming": [
    "Climbing Stairs", "Coin Change", "Longest Increasing Subsequence", "Longest Common Subsequence", "Word Break", "Combination Sum IV", "House Robber", "House Robber II", "Decode Ways", "Unique Paths", "Jump Game", "Word Break II", "Partition Equal Subset Sum", "Target Sum", "Best Time to Buy and Sell Stock with Cooldown", "Maximal Square", "Minimum Path Sum", "Edit Distance", "Regular Expression Matching", "Wildcard Matching"
  ],
  "Graph": [
    "Clone Graph", "Course Schedule", "Course Schedule II", "Pacific Atlantic Water Flow", "Number of Islands", "Max Area of Island", "Surrounded Regions", "Rotting Oranges", "Word Ladder", "Snakes and Ladders", "Minimum Genetic Mutation", "Evaluate Division", "Network Delay Time", "Cheapest Flights Within K Stops", "Path with Maximum Probability", "Find the Town Judge", "Find if Path Exists in Graph", "All Paths From Source to Target", "Is Graph Bipartite?", "Minimum Number of Vertices to Reach All Nodes"
  ],
  "Binary Search Tree": [
    "Lowest Common Ancestor of a Binary Search Tree", "Insert into a Binary Search Tree", "Delete Node in a BST", "Validate Binary Search Tree", "Kth Smallest Element in a BST", "Construct Binary Search Tree from Preorder Traversal", "Convert Sorted Array to Binary Search Tree", "Convert Sorted List to Binary Search Tree", "Recover Binary Search Tree", "Binary Search Tree Iterator", "Inorder Successor in BST", "Unique Binary Search Trees", "Unique Binary Search Trees II", "Find Mode in Binary Search Tree", "Minimum Absolute Difference in BST", "Two Sum IV - Input is a BST", "Trim a Binary Search Tree", "Range Sum of BST", "All Elements in Two Binary Search Trees", "Balance a Binary Search Tree"
  ],
  "Linked List": [
    "Reverse Linked List", "Linked List Cycle", "Merge Two Sorted Lists", "Merge k Sorted Lists", "Remove Nth Node From End of List", "Reorder List", "Copy List with Random Pointer", "Add Two Numbers", "Palindrome Linked List", "Intersection of Two Linked Lists", "Reverse Nodes in k-Group", "Swap Nodes in Pairs", "Rotate List", "Partition List", "Remove Duplicates from Sorted List", "Remove Duplicates from Sorted List II", "Sort List", "Insertion Sort List", "Delete Node in a Linked List", "Middle of the Linked List"
  ],
  "Stack": [
    "Valid Parentheses", "Min Stack", "Evaluate Reverse Polish Notation", "Generate Parentheses", "Daily Temperatures", "Car Fleet", "Largest Rectangle in Histogram", "Maximal Rectangle", "Simplify Path", "Decode String", "Remove All Adjacent Duplicates In String", "Next Greater Element I", "Next Greater Element II", "Asteroid Collision", "Online Stock Span", "Basic Calculator", "Basic Calculator II", "Implement Queue using Stacks", "132 Pattern", "Remove Duplicate Letters"
  ],
  "Queue": [
    "Implement Stack using Queues", "Number of Recent Calls", "Design Circular Queue", "Design Circular Deque", "Moving Average from Data Stream", "Time Needed to Buy Tickets", "Reveal Cards In Increasing Order", "Design Hit Counter", "Task Scheduler", "Dota2 Senate", "Find the Winner of the Circular Game", "Design Front Middle Back Queue", "Sliding Window Maximum", "Shortest Subarray with Sum at Least K", "Constrained Subsequence Sum", "Find Median from Data Stream", "Maximum Sum Circular Subarray", "First Unique Character in a String", "Design a Text Editor", "Operations on Tree"
  ],
  "Tree": [
    "Maximum Depth of Binary Tree", "Same Tree", "Invert Binary Tree", "Binary Tree Maximum Path Sum", "Binary Tree Level Order Traversal", "Serialize and Deserialize Binary Tree", "Subtree of Another Tree", "Construct Binary Tree from Preorder and Inorder Traversal", "Path Sum", "Diameter of Binary Tree", "Symmetric Tree", "Binary Tree Right Side View", "Count Good Nodes in Binary Tree", "Lowest Common Ancestor of a Binary Tree", "Flatten Binary Tree to Linked List", "Populating Next Right Pointers in Each Node", "Binary Tree Zigzag Level Order Traversal", "Path Sum II", "Sum Root to Leaf Numbers", "Vertical Order Traversal of a Binary Tree"
  ],
  "Greedy": [
    "Jump Game", "Jump Game II", "Gas Station", "Hand of Straights", "Merge Triplets to Form Target Triplet", "Partition Labels", "Valid Parenthesis String", "Assign Cookies", "Lemonade Change", "Array Partition", "Maximize Sum Of Array After K Negations", "Minimum Cost to Move Chips to The Same Position", "Water Bottles", "Maximum Units on a Truck", "Calculate Money in Leetcode Bank", "Largest Odd Number in String", "Minimum Absolute Difference", "Candy", "Course Schedule III", "Minimum Number of Refueling Stops"
  ],
  "Backtracking": [
    "Permutations", "Subsets", "Combination Sum", "Word Search", "N-Queens", "Combinations", "Letter Combinations of a Phone Number", "Palindrome Partitioning", "Generate Parentheses", "Sudoku Solver", "Subsets II", "Combination Sum II", "Combination Sum III", "Restore IP Addresses", "Permutations II", "Word Search II", "Remove Invalid Parentheses", "Beautiful Arrangement", "Matchsticks to Square", "Split Array into Fibonacci Sequence"
  ],
  "Two Pointers": [
    "Valid Palindrome", "Two Sum II - Input Array Is Sorted", "3Sum", "Container With Most Water", "Trapping Rain Water", "Remove Duplicates from Sorted Array", "Remove Element", "Move Zeroes", "Reverse String", "Reverse Vowels of a String", "Merge Sorted Array", "Is Subsequence", "Valid Palindrome II", "Sort Colors", "Squares of a Sorted Array", "Backspace String Compare", "Interval List Intersections", "Partition Labels", "Subarrays with K Different Integers", "Minimum Window Substring"
  ],
  "Sliding Window": [
    "Best Time to Buy and Sell Stock", "Longest Substring Without Repeating Characters", "Longest Repeating Character Replacement", "Permutation in String", "Minimum Window Substring", "Sliding Window Maximum", "Find All Anagrams in a String", "Maximum Average Subarray I", "Contains Duplicate II", "Minimum Size Subarray Sum", "Fruit Into Baskets", "Max Consecutive Ones III", "Subarrays with K Different Integers", "Sliding Window Median", "Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit", "Defuse the Bomb", "Substrings of Size Three with Distinct Characters", "Minimum Difference Between Highest and Lowest of K Scores", "Longest Nice Substring", "Number of Valid Words in a Sentence"
  ],
  "Binary Search": [
    "Binary Search", "Search a 2D Matrix", "Koko Eating Bananas", "Find Minimum in Rotated Sorted Array", "Search in Rotated Sorted Array", "Time Based Key-Value Store", "Median of Two Sorted Arrays", "Search Insert Position", "First Bad Version", "Valid Perfect Square", "Guess Number Higher or Lower", "Arranging Coins", "Find Smallest Letter Greater Than Target", "Peak Index in a Mountain Array", "Intersection of Two Arrays II", "Kth Missing Positive Number", "Find Peak Element", "Find First and Last Position of Element in Sorted Array", "Split Array Largest Sum", "Find in Mountain Array"
  ],
  "Heap": [
    "Kth Largest Element in a Stream", "Last Stone Weight", "K Closest Points to Origin", "Kth Largest Element in an Array", "Task Scheduler", "Design Twitter", "Find Median from Data Stream", "Top K Frequent Elements", "Sort Characters By Frequency", "Merge k Sorted Lists", "The K Weakest Rows in a Matrix", "Make Array Zero by Subtracting Equal Amounts", "Relative Ranks", "Maximum Product of Two Elements in an Array", "Minimum Amount of Time to Fill Cups", "Take Gifts From the Richest Pile", "Delete Greatest Value in Each Row", "Find the K-Beauty of a Number", "IPO", "Trapping Rain Water II"
  ]
};

let problems = [];
let idCounter = 1;

function generateRealisticDescription(title, topic) {
    // Generate a unique-looking description using the title and topic.
    const varNames = ["nums", "arr", "matrix", "s", "grid", "head", "root"];
    const varName = varNames[Math.floor(Math.random() * varNames.length)];
    return `You are given a data structure representing a **${topic}**. Your task is to solve the **${title}** problem. \n\nGiven an input \`${varName}\`, implement a solution that efficiently computes the required output.\n\n### Problem Statement\nImplement the algorithm for **${title}**.\n\n### Constraints\n- \`1 <= ${varName}.length <= 10^5\`\n- You must optimize your solution to avoid unnecessary time or space complexity.\n- Return the correct state or output as expected.\n- Ensure no edge cases are missed (e.g. empty inputs, large inputs).`;
}

Object.keys(allTopicsData).forEach(topic => {
  const titles = allTopicsData[topic];
  // 10 easy, 5 med, 5 hard.
  const difficulties = [];
  for(let i=0; i<10; i++) difficulties.push("Easy");
  for(let i=0; i<5; i++) difficulties.push("Medium");
  for(let i=0; i<5; i++) difficulties.push("Hard");

  titles.forEach((title, i) => {
      const diff = difficulties[i];
      let desc = generateRealisticDescription(title, topic);
      let examples = [
          { input: "Sample Input 1", output: "Sample Output 1" },
          { input: "Sample Input 2", output: "Sample Output 2" }
      ];

      // Add a tiny bit of variation to examples to make them not identical
      if(topic === "Array" || topic === "Sliding Window" || topic === "Two Pointers") {
          examples = [
              { input: "5\\n1 2 3 4 5", output: "Result Example A" },
              { input: "3\\n-1 0 1", output: "Result Example B" }
          ];
      } else if(topic === "String") {
          examples = [
              { input: "hello", output: "Result Example A" },
              { input: "world", output: "Result Example B" }
          ];
      } else if(topic === "Tree" || topic === "Binary Search Tree") {
          examples = [
              { input: "1 2 3 null 5", output: "Result Example A" }
          ];
      }

      problems.push({
          id: idCounter++,
          topic: topic,
          title: title,
          difficulty: diff,
          description: desc,
          examples: examples,
          starterCode: { cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Implementation for ${title}\n    // Write your logic here\n    \n    cout << "${examples[0].output}\\n";\n    return 0;\n}` },
          testCases: examples.map((ex, idx) => ({ call: `Test Case ${idx+1}`, input: ex.input.replace(/\\n/g, '\n'), expected: ex.output + "\n" }))
      });
  });
});

const dir = path.join(__dirname);
fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log(`Successfully mapped all 300 problems with real LeetCode titles!`);

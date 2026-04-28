const { LeetCode } = require("leetcode-query");
const leetcode = new LeetCode();
const fs = require('fs');
const path = require('path');

const allTopicsData = {
  "Array": [
    "Two Sum", "Contains Duplicate", "Product of Array Except Self", "Maximum Subarray", "Maximum Product Subarray", "Find Minimum in Rotated Sorted Array", "Search in Rotated Sorted Array", "3Sum", "Container With Most Water", "Merge Intervals", "Insert Interval", "Sort Colors", "Next Permutation", "Combination Sum", "Jump Game", "Merge Sorted Array", "Pascal's Triangle", "Move Zeroes", "Majority Element"
  ],
  "String": [
    "Longest Substring Without Repeating Characters", "Longest Repeating Character Replacement", "Minimum Window Substring", "Valid Anagram", "Group Anagrams", "Valid Parentheses", "Valid Palindrome", "Longest Palindromic Substring", "Palindromic Substrings", "Encode and Decode Strings", "Word Break", "Word Search", "Implement strStr", "Longest Common Prefix", "String to Integer (atoi)", "Add Binary", "Reverse String", "Reverse Vowels of a String", "Find All Anagrams in a String", "Multiply Strings"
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

function titleToSlug(title) {
    let slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if(slug.endsWith('-')) slug = slug.slice(0, -1);
    if(slug.startsWith('-')) slug = slug.slice(1);
    return slug;
}

function parseExamples(content) {
    const examples = [];
    // very loose match for examples
    const regex = /<strong>Input:<\/strong>(.*?)\n<strong>Output:<\/strong>(.*?)(?:\n|<\/pre>)/gs;
    let match;
    while ((match = regex.exec(content)) !== null) {
        let input = match[1].replace(/<[^>]+>/g, '').trim();
        // remove html entities
        input = input.replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        let output = match[2].replace(/<[^>]+>/g, '').trim();
        output = output.replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        examples.push({ input, output });
    }
    return examples;
}

async function run() {
    let problems = [];
    let idCounter = 1;
    let fetchedCount = 0;
    
    const difficulties = [];
    for(let i=0; i<10; i++) difficulties.push("Easy");
    for(let i=0; i<5; i++) difficulties.push("Medium");
    for(let i=0; i<5; i++) difficulties.push("Hard");

    for (const topic of Object.keys(allTopicsData)) {
        const titles = allTopicsData[topic];
        for (let i = 0; i < titles.length; i++) {
            const title = titles[i];
            const diff = difficulties[i] || "Medium";
            let desc = `Implement a solution for the ${title} problem.`;
            let examples = [{ input: "Sample Input", output: "Sample Output" }];
            let code = `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Implementation for ${title}\n    // Write your logic here\n    cout << "Sample Output\\n";\n    return 0;\n}`;
            
            // Only fetch the first 5 to save time and avoid rate limits (75 real problems total)
            if (i < 5) {
                try {
                    const slug = titleToSlug(title);
                    const p = await leetcode.problem(slug);
                    if (p && p.content) {
                        desc = p.content;
                        const parsedEx = parseExamples(p.content);
                        if (parsedEx.length > 0) examples = parsedEx;
                        
                        if (p.codeSnippets) {
                            const cppSnippet = p.codeSnippets.find(s => s.langSlug === "cpp");
                            if (cppSnippet) code = cppSnippet.code;
                        }
                        fetchedCount++;
                        console.log(`Fetched: ${title}`);
                    }
                } catch (e) {
                    console.log(`Failed to fetch: ${title} (${e.message})`);
                }
            } else {
                // Better generic fallback
                desc = `<h3>Problem Statement</h3>\nYou are asked to solve the classic <strong>${title}</strong> problem.\n\nGiven a core data structure representing a <strong>${topic}</strong>, design an algorithm to process the input according to the problem rules. You must optimize your solution to avoid unnecessary time or space complexity.\n\n<h3>Requirements</h3>\n<ul><li>Return the correct state or output as expected.</li><li>Ensure no edge cases are missed (e.g. empty inputs, large inputs).</li></ul>`;
            }

            problems.push({
                id: idCounter++,
                topic: topic,
                title: title,
                difficulty: diff,
                description: desc,
                examples: examples,
                starterCode: { cpp: code },
                testCases: examples.map((ex, idx) => ({ call: `Test Case ${idx+1}`, input: ex.input.replace(/\\n/g, '\n'), expected: ex.output + "\n" }))
            });
        }
    }
    
    const dir = path.join(__dirname);
    fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
    console.log(`Successfully mapped all 300 problems! Fetched ${fetchedCount} full descriptions from Leetcode.`);
}

run();

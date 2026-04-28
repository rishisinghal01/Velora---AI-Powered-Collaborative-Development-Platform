const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
let problems = JSON.parse(fs.readFileSync(path.join(dir, 'problems.json'), 'utf8'));

// 1. Remove the 7 questions that failed to fetch (they have the generic fallback text)
const initialCount = problems.length;
problems = problems.filter(p => !p.description.includes('<h3>Problem Statement</h3>'));
const removedCount = initialCount - problems.length;

// 2. Remove all markdown images and HTML images to prevent broken icons due to LeetCode's hotlink protection
problems.forEach(p => {
    // Remove markdown images: ![](url) or ![alt](url)
    p.description = p.description.replace(/!\[.*?\]\([^)]+\)/g, '');
    
    // Remove raw HTML images: <img ... />
    p.description = p.description.replace(/<img[^>]*>/gi, '');
});

fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log(`Cleaned up! Removed ${removedCount} generic problems. Stripped all hotlink-protected images.`);

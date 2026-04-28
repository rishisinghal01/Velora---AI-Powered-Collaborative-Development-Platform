const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
let problems = JSON.parse(fs.readFileSync(path.join(dir, 'problems.json'), 'utf8'));

problems.forEach(p => {
    let desc = p.description;
    
    // Some descriptions use different casings or no strong tags
    // Let's use a robust regex to find the first Example block and the Constraints block
    const exampleRegex = /<p[^>]*><strong[^>]*>Example 1:<\/strong><\/p>|<p[^>]*><strong>Example 1:<\/strong><\/p>|<p><strong>Example 1:<\/strong><\/p>|<strong>Example 1:<\/strong>/i;
    const constraintsRegex = /<p[^>]*><strong>Constraints:<\/strong><\/p>|<strong>Constraints:<\/strong>|<p><strong>Constraints:<\/strong><\/p>/i;
    
    const exMatch = desc.match(exampleRegex);
    const conMatch = desc.match(constraintsRegex);
    
    if (exMatch && conMatch && exMatch.index < conMatch.index) {
        const intro = desc.substring(0, exMatch.index);
        const constraints = desc.substring(conMatch.index);
        p.description = intro + constraints;
    }
});

fs.writeFileSync(path.join(dir, 'problems.json'), JSON.stringify(problems, null, 2));
console.log("Stripped inline examples from descriptions!");

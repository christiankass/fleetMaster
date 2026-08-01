const fs = require('fs');
const path = require('path');
const emojiRegex = require('emoji-regex');

const regex = emojiRegex();

function replaceEmojisInFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    // regex matches emojis, we can also match optional trailing space to clean up 
    // replacing just the emoji
    const newContent = content.replace(regex, '');
    if (newContent !== content) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log('Removed emojis from:', filePath);
    }
}

function walkDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            walkDir(fullPath);
        } else if (fullPath.endsWith('.js') || fullPath.endsWith('.jsx')) {
            replaceEmojisInFile(fullPath);
        }
    }
}

walkDir('src');

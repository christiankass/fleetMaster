const fs = require('fs');
const path = require('path');

const regex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{1F900}-\u{1F9FF}]|[\u{1FA70}-\u{1FAFF}]|[\u{2B50}]|[\u{23F0}-\u{23F3}]|[\u{1F512}-\u{1F513}]|[\u{1F464}-\u{1F465}]|[\u{1F4DD}]/gu;

const skipFiles = [
    'Header.js',
    'Settings.js',
    'UserManagement.js',
    'navigation.js'
];

function replaceEmojisInFile(filePath) {
    const fileName = path.basename(filePath);
    if (skipFiles.includes(fileName)) {
        return;
    }
    
    const content = fs.readFileSync(filePath, 'utf8');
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

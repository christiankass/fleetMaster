const fs = require('fs');
const path = require('path');

function searchTrim(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            searchTrim(fullPath);
        } else if (fullPath.endsWith('.js')) {
            const content = fs.readFileSync(fullPath, 'utf8');
            if (content.includes('trim')) {
                const lines = content.split('\n');
                lines.forEach((line, index) => {
                    if (line.includes('trim')) {
                        console.log(fullPath + ':' + (index + 1) + ': ' + line.trim());
                    }
                });
            }
        }
    }
}

searchTrim('frontend/src');

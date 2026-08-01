import os
import re

directory = 'frontend/src'

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Find and replace pattern: <Icon className="..." /> + 'Text'
            
            new_content = re.sub(
                r'(<[A-Za-z]+[^>]*?\/>)\s*\+\s*\'([^\']+)\'', 
                r'<>\1 \2</>', 
                content
            )
            
            # Also handle double quotes
            new_content = re.sub(
                r'(<[A-Za-z]+[^>]*?\/>)\s*\+\s*"([^"]+)"', 
                r'<>\1 \2</>', 
                new_content
            )

            if new_content != content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f"Fixed string concatenation bug in {filepath}")

print("Done fixing JSX string concatenation")

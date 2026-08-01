import os
import re

directory = 'frontend/src'

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            if 'bg-gradient' in content or 'from-' in content:
                # Store original
                original_content = content
                
                # Replace patterns
                content = re.sub(r'\bbg-gradient-to-[a-z]+\b', '', content)
                content = re.sub(r'\bfrom-([a-z]+-[0-9]+(?:/[0-9]+)?)\b', r'bg-\1', content)
                content = re.sub(r'\bto-[a-z]+-[0-9]+(?:/[0-9]+)?\b', '', content)
                content = re.sub(r'\bvia-[a-z]+-[0-9]+(?:/[0-9]+)?\b', '', content)
                
                content = re.sub(r'\bhover:from-([a-z]+-[0-9]+(?:/[0-9]+)?)\b', r'hover:bg-\1', content)
                content = re.sub(r'\bhover:to-[a-z]+-[0-9]+(?:/[0-9]+)?\b', '', content)
                content = re.sub(r'\bhover:via-[a-z]+-[0-9]+(?:/[0-9]+)?\b', '', content)
                
                content = re.sub(r'\bdark:from-([a-z]+-[0-9]+(?:/[0-9]+)?)\b', r'dark:bg-\1', content)
                content = re.sub(r'\bdark:to-[a-z]+-[0-9]+(?:/[0-9]+)?\b', '', content)
                content = re.sub(r'\bdark:via-[a-z]+-[0-9]+(?:/[0-9]+)?\b', '', content)
                
                # Clean up multiple spaces that might have been introduced
                content = re.sub(r' +', ' ', content)
                
                if content != original_content:
                    with open(filepath, 'w', encoding='utf-8') as f:
                        f.write(content)
                    print(f"Updated {filepath}")

print("Done")

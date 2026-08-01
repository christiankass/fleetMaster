import os
import re

directory = 'frontend/src'

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Store original
            original_content = content
            
            # Remove black/white/transparent gradients
            content = re.sub(r'\b(hover:|dark:)?from-(black|white|transparent)\b', r'\1bg-\2', content)
            content = re.sub(r'\b(hover:|dark:)?to-(black|white|transparent)\b', '', content)
            content = re.sub(r'\b(hover:|dark:)?via-(black|white|transparent)\b', '', content)
            
            # Clean up empty dark: hover: tags
            content = re.sub(r'\bdark:\s+', '', content)
            content = re.sub(r'\bhover:\s+', '', content)
            
            # Clean up double spaces
            content = re.sub(r' +', ' ', content)
            
            if content != original_content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(content)
                print(f"Cleaned {filepath}")

print("Done")

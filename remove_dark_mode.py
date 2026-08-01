import os
import re

directory = 'frontend/src'

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            original_content = content
            
            # Remove all dark: classes.
            # A dark class looks like 'dark:something' or 'dark:something-something'
            # We match \bdark:[^\s"']+
            content = re.sub(r'\bdark:[^\s"\']+', '', content)
            
            # Clean up multiple spaces
            content = re.sub(r' +', ' ', content)
            
            if content != original_content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(content)
                print(f"Removed dark mode from {filepath}")

print("Done")

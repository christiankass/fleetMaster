import os
import re

directory = 'frontend/src/components/sections'

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            original_content = content
            
            # Upgrade standard cards
            content = content.replace('bg-white rounded-lg shadow-md', 'bg-white rounded-2xl shadow-sm border border-slate-100')
            content = content.replace('bg-white rounded-lg shadow', 'bg-white rounded-2xl shadow-sm border border-slate-100')
            
            # Buttons
            content = content.replace('rounded-md', 'rounded-xl')
            
            if content != original_content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(content)
                print(f"Updated styling in {filepath}")

print("Done")

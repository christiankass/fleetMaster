import os
import re

directory = 'frontend/src'

replacements = {
    # Blue -> Slate
    r'bg-blue-50': 'bg-slate-50',
    r'bg-blue-100': 'bg-slate-100',
    r'bg-blue-200': 'bg-slate-200',
    r'bg-blue-500': 'bg-slate-900',
    r'bg-blue-600': 'bg-slate-900',
    r'bg-blue-700': 'bg-slate-800',
    r'text-blue-500': 'text-slate-900',
    r'text-blue-600': 'text-slate-900',
    r'text-blue-700': 'text-slate-800',
    r'text-blue-800': 'text-slate-900',
    r'border-blue-200': 'border-slate-200',
    r'border-blue-500': 'border-slate-900',
    r'ring-blue-500': 'ring-slate-900',

    # Purple -> Slate
    r'bg-purple-50': 'bg-slate-50',
    r'bg-purple-100': 'bg-slate-100',
    r'bg-purple-200': 'bg-slate-200',
    r'bg-purple-500': 'bg-slate-900',
    r'bg-purple-600': 'bg-slate-900',
    r'bg-purple-700': 'bg-slate-800',
    r'text-purple-500': 'text-slate-900',
    r'text-purple-600': 'text-slate-900',
    r'text-purple-700': 'text-slate-800',
    r'text-purple-800': 'text-slate-900',
    r'border-purple-200': 'border-slate-200',
    r'border-purple-500': 'border-slate-900',
    r'ring-purple-500': 'ring-slate-900',

    # Green -> Slate
    r'bg-green-50': 'bg-slate-50',
    r'bg-green-100': 'bg-slate-100',
    r'bg-green-200': 'bg-slate-200',
    r'bg-green-500': 'bg-slate-900',
    r'bg-green-600': 'bg-slate-900',
    r'bg-green-700': 'bg-slate-800',
    r'text-green-500': 'text-slate-600',
    r'text-green-600': 'text-slate-700',
    r'text-green-700': 'text-slate-800',
    r'text-green-800': 'text-slate-900',
    r'border-green-200': 'border-slate-200',
    r'border-green-500': 'border-slate-900',

    # Orange -> Slate
    r'bg-orange-50': 'bg-slate-50',
    r'bg-orange-100': 'bg-slate-100',
    r'bg-orange-200': 'bg-slate-200',
    r'bg-orange-500': 'bg-slate-900',
    r'bg-orange-600': 'bg-slate-900',
    r'bg-orange-700': 'bg-slate-800',
    r'text-orange-500': 'text-slate-600',
    r'text-orange-600': 'text-slate-700',
    r'text-orange-700': 'text-slate-800',
    r'text-orange-800': 'text-slate-900',
    r'border-orange-200': 'border-slate-200',
    r'border-orange-500': 'border-slate-900',
    
    # Indigo -> Slate
    r'bg-indigo-50': 'bg-slate-50',
    r'bg-indigo-100': 'bg-slate-100',
    r'bg-indigo-200': 'bg-slate-200',
    r'bg-indigo-500': 'bg-slate-900',
    r'bg-indigo-600': 'bg-slate-900',
    r'bg-indigo-700': 'bg-slate-800',
    r'text-indigo-500': 'text-slate-600',
    r'text-indigo-600': 'text-slate-700',
    r'text-indigo-700': 'text-slate-800',
    r'text-indigo-800': 'text-slate-900',
    r'border-indigo-200': 'border-slate-200',
    r'border-indigo-500': 'border-slate-900',

    # Yellow -> Slate
    r'bg-yellow-50': 'bg-slate-50',
    r'bg-yellow-100': 'bg-slate-100',
    r'bg-yellow-200': 'bg-slate-200',
    r'bg-yellow-500': 'bg-slate-900',
    r'bg-yellow-600': 'bg-slate-900',
    r'text-yellow-500': 'text-slate-600',
    r'text-yellow-600': 'text-slate-700',
    r'text-yellow-700': 'text-slate-800',
    r'text-yellow-800': 'text-slate-900',
}

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            original_content = content
            
            for pattern, replacement in replacements.items():
                content = re.sub(pattern, replacement, content)
            
            if content != original_content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(content)
                print(f"Removed colors in {filepath}")

print("Done removing colors")

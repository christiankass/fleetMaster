import re

filepath = 'frontend/src/components/Login.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Change main background
content = content.replace('className="min-h-screen bg-purple-600 flex', 'className="min-h-screen bg-slate-50 flex')

# Change heading color
content = content.replace('text-3xl font-extrabold text-white', 'text-3xl font-extrabold text-slate-900')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated Login page colors")

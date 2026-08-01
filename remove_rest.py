import re

filepath = 'frontend/src/components/Settings.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace from {/* Instructions rapides */} up to the )} before </div> ); };
content = re.sub(
    r'\s*\{\/\*\s*Instructions rapides\s*\*\/\}.*?\)\}',
    '',
    content,
    flags=re.DOTALL
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
print("Removed remaining Instructions rapides")

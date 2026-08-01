import os

filepath = 'frontend/src/components/layout/Header.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Search for the button to remove it
# We know the button starts with <button\n onClick={() => toggleTheme()}
button_start = content.find('<button\n onClick={() => toggleTheme()}')
if button_start != -1:
    button_end = content.find('</button>', button_start) + len('</button>')
    content = content[:button_start] + content[button_end:]

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed toggle button from Header.js")

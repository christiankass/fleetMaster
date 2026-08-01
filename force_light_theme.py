import os

filepath = 'frontend/src/contexts/ThemeContext.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Force isDark to false and remove toggle effect
content = content.replace("const [isDark, setIsDark] = useState(() => {", "const [isDark, setIsDark] = useState(false);\n /*")
content = content.replace("return false;\n });", "*/")
content = content.replace("if (isDark) {", "if (false) {")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Forced light theme in ThemeContext.js")

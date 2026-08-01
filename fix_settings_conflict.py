import os

filepath = 'frontend/src/components/Settings.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace import
content = content.replace("import { BookOpen, User, Settings, Package", "import { BookOpen, User, Settings as SettingsIcon, Package")

# Replace usages
content = content.replace("<Settings ", "<SettingsIcon ")
content = content.replace("<Settings>", "<SettingsIcon>")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed Settings conflict")

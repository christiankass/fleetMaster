import os

filepath = 'frontend/src/components/modals/CategoriesListModal.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add early return
if 'if (!isOpen) return null;' not in content:
    content = content.replace('{\n  return (\n    <ModalWrapper', '{\n  if (!isOpen) return null;\n  return (\n    <ModalWrapper')

# Fix undefined.trim() just in case
content = content.replace('!newCategory.trim()', '!(newCategory || "").trim()')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

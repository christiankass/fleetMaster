import os
import re

# 1. Delete files
files_to_delete = [
    'frontend/src/components/sections/PaymentsSection.js',
    'frontend/src/components/modals/PaiementModal.js',
    'frontend/src/components/modals/PaiementDetailsModal.js'
]
for f in files_to_delete:
    if os.path.exists(f):
        os.remove(f)
        print(f"Deleted {f}")

# 2. Update App.js
app_js = 'frontend/src/App.js'
with open(app_js, 'r', encoding='utf-8') as f:
    content = f.read()
content = re.sub(r'PaymentsSection,\n?\s*', '', content)
content = re.sub(r'PaiementModal,\n?\s*', '', content)
content = re.sub(r'PaiementDetailsModal,\n?\s*', '', content)
content = re.sub(r'case \'payments\': return <PaymentsSection \/>;\n?\s*', '', content)
content = re.sub(r'<PaiementModal \/>\n?\s*', '', content)
content = re.sub(r'<PaiementDetailsModal \/>\n?\s*', '', content)
with open(app_js, 'w', encoding='utf-8') as f:
    f.write(content)

# 3. Update Sidebar.js
sidebar_js = 'frontend/src/components/layout/Sidebar.js'
with open(sidebar_js, 'r', encoding='utf-8') as f:
    content = f.read()
# Remove the Payments menu item (looks like an object in an array or JSX)
content = re.sub(r'\{ id: \'payments\', icon: <.*?/>, label: \'Paiements\' \},?\n?\s*', '', content, flags=re.DOTALL)
with open(sidebar_js, 'w', encoding='utf-8') as f:
    f.write(content)

# 4. Update Header.js
header_js = 'frontend/src/components/layout/Header.js'
with open(header_js, 'r', encoding='utf-8') as f:
    content = f.read()
content = re.sub(r'activeSection === \'payments\' \? \'Paiements\' :\n?\s*', '', content)
with open(header_js, 'w', encoding='utf-8') as f:
    f.write(content)

# 5. Update sections/index.js & modals/index.js
sect_idx = 'frontend/src/components/sections/index.js'
if os.path.exists(sect_idx):
    with open(sect_idx, 'r', encoding='utf-8') as f:
        content = f.read()
    content = re.sub(r'export \{ default as PaymentsSection \} from \'./PaymentsSection\';\n?', '', content)
    with open(sect_idx, 'w', encoding='utf-8') as f:
        f.write(content)

mod_idx = 'frontend/src/components/modals/index.js'
if os.path.exists(mod_idx):
    with open(mod_idx, 'r', encoding='utf-8') as f:
        content = f.read()
    content = re.sub(r'export \{ default as PaiementModal \} from \'./PaiementModal\';\n?', '', content)
    content = re.sub(r'export \{ default as PaiementDetailsModal \} from \'./PaiementDetailsModal\';\n?', '', content)
    with open(mod_idx, 'w', encoding='utf-8') as f:
        f.write(content)

print("Removed Payments")

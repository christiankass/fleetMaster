import re

# 1. Update Dashboard.js
dashboard_js = 'frontend/src/components/sections/Dashboard.js'
with open(dashboard_js, 'r', encoding='utf-8') as f:
    content = f.read()

content = re.sub(r'\s*tauxChange,', '', content)
content = re.sub(
    r'\s*\{\/\*\s*Taux de change\s*\*\/\}.*?\{\s*t\(\'dashboard\.exchangeRate\'\)\s*\}.*?FC\s*</p>\s*</div>\s*</div>\s*</div>',
    '',
    content,
    flags=re.DOTALL
)

with open(dashboard_js, 'w', encoding='utf-8') as f:
    f.write(content)

# 2. Update Settings.js (remove any lingering 'Enregistrer les paiements')
settings_js = 'frontend/src/components/Settings.js'
with open(settings_js, 'r', encoding='utf-8') as f:
    content = f.read()
# Let's just blindly remove it if it exists inside ROLES_CONFIG
content = re.sub(r'\'Enregistrer les paiements\',?\n?\s*', '', content)
with open(settings_js, 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed Taux de change and leftover Payments")

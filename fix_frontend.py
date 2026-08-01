import os

def replace_in_file(filepath, old, new):
    if not os.path.exists(filepath): return
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    if old in content:
        content = content.replace(old, new)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
            print(f"Fixed {filepath}")

base = 'frontend/src/'

# useFactures.js
replace_in_file(base + 'hooks/useFactures.js', 'factureForm.items.filter', '(factureForm.items || []).filter')

# useDevis.js
replace_in_file(base + 'hooks/useDevis.js', 'devisForm.items.filter', '(devisForm.items || []).filter')

# useProformas.js
replace_in_file(base + 'hooks/useProformas.js', 'proformaForm.items.filter', '(proformaForm.items || []).filter')

# AppContext.js generateReportData null checks
app_context = base + 'contexts/AppContext.js'
with open(app_context, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('total_clients: clients.length,', 'total_clients: clients?.length || 0,')
content = content.replace('total_services: services.length,', 'total_services: services?.length || 0,')
content = content.replace('total_factures: factures.length,', 'total_factures: factures?.length || 0,')

# AppContext.js fetchBackendSubscriptionPlans array check
content = content.replace('if (plans && Array.isArray(plans))', 'if (plans && Array.isArray(plans))') # check if already exists
# Let's just blindly replace the plans.find since it might crash
content = content.replace('const matchedPlan = plans.find', 'const matchedPlan = (Array.isArray(plans) ? plans : []).find')

with open(app_context, 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed AppContext.js")

# ServicesSection.js service.categorie filter
services_section = base + 'components/sections/ServicesSection.js'
with open(services_section, 'r', encoding='utf-8') as f:
    content = f.read()
content = content.replace('service.categorie.toLowerCase()', '(service.categorie || "").toLowerCase()')
with open(services_section, 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed ServicesSection.js")


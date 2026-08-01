import re

# 1. Update useDataLoader.js
dataloader_js = 'frontend/src/hooks/useDataLoader.js'
with open(dataloader_js, 'r', encoding='utf-8') as f:
    content = f.read()

content = re.sub(r'\s*tauxChange: \{.*?\},', '', content)
content = re.sub(r'\s*paiements: \[.*?\],', '', content)
content = re.sub(r'\s*\{\s*key:\s*\'tauxChange\'.*?\},', '', content)
content = re.sub(r'\s*\{\s*key:\s*\'paiements\'.*?\},', '', content)

with open(dataloader_js, 'w', encoding='utf-8') as f:
    f.write(content)

# 2. Update AppContext.js
appctx_js = 'frontend/src/contexts/AppContext.js'
with open(appctx_js, 'r', encoding='utf-8') as f:
    content = f.read()

# state vars
content = re.sub(r'\s*const \[tauxChange, setTauxChange\] = useState\(.*?\);', '', content)
content = re.sub(r'\s*const \[paiements, setPaiements\] = useState\(.*?\);', '', content)

# updateData switch cases or updates if they exist
content = re.sub(r'\s*setTauxChange\(.*?\);', '', content)
content = re.sub(r'\s*setPaiements\(.*?\);', '', content)

# provider values
content = re.sub(r'\s*tauxChange, setTauxChange,', '', content)
content = re.sub(r'\s*paiements, setPaiements,', '', content)

with open(appctx_js, 'w', encoding='utf-8') as f:
    f.write(content)

print("Cleaned up AppContext and useDataLoader")

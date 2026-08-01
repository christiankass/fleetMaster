import re
import os

def fix_file(filepath, icon_tag, icon_import):
    if not os.path.exists(filepath):
        return
        
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Add import if missing
    if icon_import not in content:
        content = content.replace("import React", f"import React\n{icon_import}")

    # Replace empty span
    content = re.sub(
        r'<span className="text-white text-lg"></span>',
        icon_tag,
        content
    )
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Fixed {filepath}")

fix_file(
    'frontend/src/components/modals/MissionDetailsModal.js',
    '<Map className="w-5 h-5 text-white" />',
    "import { Map } from 'lucide-react';"
)

fix_file(
    'frontend/src/components/modals/ParametresModal.js',
    '<Settings className="w-5 h-5 text-white" />',
    "import { Settings } from 'lucide-react';"
)

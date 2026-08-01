import re

def fix_imports(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Fix the broken import
    content = content.replace("import React\nimport { Map } from 'lucide-react'; from 'react';", "import React from 'react';\nimport { Map } from 'lucide-react';")
    content = content.replace("import React\nimport { Settings } from 'lucide-react'; from 'react';", "import React from 'react';\nimport { Settings } from 'lucide-react';")
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

fix_imports('frontend/src/components/modals/MissionDetailsModal.js')
fix_imports('frontend/src/components/modals/ParametresModal.js')

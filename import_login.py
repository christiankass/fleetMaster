import os

filepath = 'frontend/src/components/Login.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

if 'import { Eye, EyeOff } from "lucide-react";' not in content and 'import { Eye, EyeOff } from \'lucide-react\';' not in content:
    content = content.replace("import React, { useState } from 'react';", "import React, { useState } from 'react';\nimport { Eye, EyeOff } from 'lucide-react';")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Imported Eye and EyeOff")

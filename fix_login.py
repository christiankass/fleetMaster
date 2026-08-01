import os

filepath = 'frontend/src/components/Login.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

if 'import { Eye, EyeOff } from "lucide-react";' not in content:
    content = content.replace("import React, { useState } from 'react';", "import React, { useState } from 'react';\nimport { Eye, EyeOff } from 'lucide-react';")

content = content.replace("{showPassword ? '' : 'ï¸ '}", "{showPassword ? <EyeOff className=\"w-5 h-5\" /> : <Eye className=\"w-5 h-5\" />}")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed Login.js")

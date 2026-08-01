import re

filepath = 'frontend/src/components/sections/Dashboard.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add imports
imports_to_add = "import { Users, Package, FileText, DollarSign, FilePlus, Wrench, BarChart3 } from 'lucide-react';\n"
if 'lucide-react' not in content:
    content = content.replace("import { useLanguage } from '../../contexts/LanguageContext';", "import { useLanguage } from '../../contexts/LanguageContext';\n" + imports_to_add)

# Replace Stats cards empty spans
content = re.sub(
    r'<span className="text-white text-lg lg:text-xl font-bold"></span>',
    '<Users className="w-6 h-6 text-white" />',
    content,
    count=1
)
content = re.sub(
    r'<span className="text-white text-lg lg:text-xl font-bold">️</span>',
    '<Package className="w-6 h-6 text-white" />',
    content,
    count=1
)
content = re.sub(
    r'<span className="text-white text-lg lg:text-xl font-bold"></span>',
    '<FileText className="w-6 h-6 text-white" />',
    content,
    count=1
)
content = re.sub(
    r'<span className="text-white text-lg lg:text-xl font-bold"></span>',
    '<DollarSign className="w-6 h-6 text-white" />',
    content,
    count=1
)

# Replace Quick actions empty spans
content = re.sub(
    r'<span className="text-2xl"></span>\s*</div>\s*<div className="text-left">\s*<h4 className="font-bold text-base text-slate-800">Nouvelle Facture</h4>',
    '<FilePlus className="w-6 h-6 text-slate-600" />\n   </div>\n   <div className="text-left">\n   <h4 className="font-bold text-base text-slate-800">Nouvelle Facture</h4>',
    content,
    count=1
)
content = re.sub(
    r'<span className="text-2xl"></span>\s*</div>\s*<div className="text-left">\s*<h4 className="font-bold text-base text-slate-800">Nouveau Devis</h4>',
    '<FileText className="w-6 h-6 text-slate-600" />\n   </div>\n   <div className="text-left">\n   <h4 className="font-bold text-base text-slate-800">Nouveau Devis</h4>',
    content,
    count=1
)
content = re.sub(
    r'<span className="text-2xl"></span>\s*</div>\s*<div className="text-left">\s*<h4 className="font-bold text-base text-slate-800">Nouvel Outil</h4>',
    '<Wrench className="w-6 h-6 text-slate-600" />\n   </div>\n   <div className="text-left">\n   <h4 className="font-bold text-base text-slate-800">Nouvel Outil</h4>',
    content,
    count=1
)
content = re.sub(
    r'<span className="text-2xl"></span>\s*</div>\s*<div className="text-left">\s*<h4 className="font-bold text-base text-slate-800">Rapports</h4>',
    '<BarChart3 className="w-6 h-6 text-slate-600" />\n   </div>\n   <div className="text-left">\n   <h4 className="font-bold text-base text-slate-800">Rapports</h4>',
    content,
    count=1
)

# Also fix the empty spans for emojis on lines 114, 199, 272 (the headers)
content = re.sub(
    r'<span className="mr-2"></span>\s*Actions Rapides',
    '<span className="mr-2">⚡</span>\n Actions Rapides',
    content
)
content = re.sub(
    r'<span className="mr-2"></span>\s*Répartition des Revenus',
    '<span className="mr-2">📊</span>\n Répartition des Revenus',
    content
)
content = re.sub(
    r'<span className="mr-2"></span>\s*Mes Missions',
    '<span className="mr-2">🎯</span>\n Mes Missions',
    content
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Restored icons in Dashboard.js")

import re

filepath = 'frontend/src/components/Settings.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Remove the state variables for export
content = re.sub(
    r'\s*const \[exportingDb, setExportingDb\] = useState\(false\);\s*const \[exportingApp, setExportingApp\] = useState\(false\);\s*const \[generatingDocs, setGeneratingDocs\] = useState\(false\);',
    '',
    content
)

# Remove the export functions (from "const handleExportDatabase =" until before "if (loading) {")
content = re.sub(
    r'\s*// Fonctions d\'export.*?(?=if \(loading\))',
    '\n\n  ',
    content,
    flags=re.DOTALL
)

# Remove the tab button
content = re.sub(
    r'\s*<button\s*onClick=\{\(\) => setActiveTab\(\'export\'\)\}.*?Fichier externe\s*</button>',
    '',
    content,
    flags=re.DOTALL
)

# Remove the tab content block (from " {/* Onglet Fichier externe */} " until " {/* Instructions rapides */} ")
content = re.sub(
    r'\s*\{\/\*\s*Onglet Fichier externe\s*\*\/\}.*?(?=\{\/\*\s*Instructions rapides\s*\*\/\})',
    '\n\n  ',
    content,
    flags=re.DOTALL
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
print("Removed Fichier externe from Settings.js")

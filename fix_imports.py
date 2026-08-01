import os

files_to_fix = [
    'frontend/src/components/layout/Header.js',
    'frontend/src/components/Settings.js',
    'frontend/src/components/UserManagement.js'
]

for filepath in files_to_fix:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Extract the incorrect import statement if it's at the wrong place
    import_line = None
    lines = content.split('\n')
    clean_lines = []
    
    for line in lines:
        if line.startswith("import {") and "lucide-react" in line:
            import_line = line
        else:
            clean_lines.append(line)
            
    if import_line:
        # Check if the import is already at the top
        if not clean_lines[0].startswith("import {") or "lucide-react" not in clean_lines[0]:
            # Add it to the top, after the first React import if possible
            inserted = False
            for i, l in enumerate(clean_lines):
                if l.startswith("import") and "React" in l:
                    clean_lines.insert(i + 1, import_line)
                    inserted = True
                    break
            
            if not inserted:
                clean_lines.insert(0, import_line)
                
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write('\n'.join(clean_lines))
        print(f"Fixed imports for {filepath}")

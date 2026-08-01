with open('backend/server.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the get_outil function
start_idx = -1
end_idx = -1
for i, line in enumerate(lines):
    if line.startswith('@app.get("/api/outils/{outil_id}", response_model=Outil)'):
        start_idx = i
    if start_idx != -1 and i > start_idx + 5 and line.startswith('@app.put("/api/outils/{outil_id}", response_model=Outil)'):
        end_idx = i
        break

print(f"Found get_outil at {start_idx} to {end_idx}")

if start_idx != -1 and end_idx != -1:
    get_outil_lines = lines[start_idx:end_idx]
    
    # Remove from original position
    del lines[start_idx:end_idx]
    
    # Find where to insert it (before @app.get("/api/affectations/techniciens"))
    insert_idx = -1
    for i, line in enumerate(lines):
        if line.startswith('@app.get("/api/affectations/techniciens")'):
            insert_idx = i
            break
            
    if insert_idx != -1:
        # Insert it
        lines[insert_idx:insert_idx] = get_outil_lines
        
        with open('backend/server.py', 'w', encoding='utf-8') as f:
            f.writelines(lines)
        print("Moved successfully!")
    else:
        print("Could not find insert index.")

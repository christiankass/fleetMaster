import re

def modify_server():
    with open('backend/server.py', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Add Rappel class
    rappel_class = """
class Rappel(BaseModel):
    id: Optional[str] = None
    titre: str
    description: Optional[str] = None
    date_prevue: datetime
    statut: str = "en_attente"  # en_attente, termine
    client_id: Optional[str] = None
    client_nom: Optional[str] = None
    createur_id: Optional[str] = None
    date_creation: Optional[datetime] = None
"""
    # Insert after class Mission
    # Find the end of class Mission definition
    mission_match = re.search(r'class Mission\(BaseModel\):.*?technicien_id: Optional\[str\] = None\n', content, re.DOTALL)
    if mission_match and "class Rappel(BaseModel):" not in content:
        content = content[:mission_match.end()] + rappel_class + content[mission_match.end():]
    
    # 2. Add API Routes
    rappel_routes = """
# --- RAPPELS ROUTES ---

@app.get("/api/rappels", response_model=List[Rappel])
async def get_rappels(current_user: dict = Depends(get_current_user)):
    try:
        # For now, return all pending and completed rappels, or we can filter based on user if needed.
        # But for simplicity, we return all rappels as it's a small app.
        rappels_cursor = db["rappels"].find().sort("date_prevue", 1)
        rappels = await rappels_cursor.to_list(length=100)
        
        result = []
        for r in rappels:
            r["id"] = str(r["_id"])
            result.append(Rappel(**r))
            
        return result
    except Exception as e:
        print(f"Error getting rappels: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rappels", response_model=Rappel)
async def create_rappel(rappel: Rappel, current_user: dict = Depends(get_current_user)):
    try:
        rappel_dict = rappel.dict(exclude={"id"})
        rappel_dict["date_creation"] = datetime.now()
        rappel_dict["createur_id"] = current_user.get("id")
        
        result = await db["rappels"].insert_one(rappel_dict)
        rappel_dict["id"] = str(result.inserted_id)
        
        return Rappel(**rappel_dict)
    except Exception as e:
        print(f"Error creating rappel: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/rappels/{rappel_id}", response_model=Rappel)
async def update_rappel(rappel_id: str, rappel: Rappel, current_user: dict = Depends(get_current_user)):
    try:
        update_data = rappel.dict(exclude={"id", "date_creation", "createur_id"}, exclude_unset=True)
        
        result = await db["rappels"].update_one(
            {"_id": ObjectId(rappel_id)},
            {"": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Rappel non trouvÃ©")
            
        updated = await db["rappels"].find_one({"_id": ObjectId(rappel_id)})
        updated["id"] = str(updated["_id"])
        
        return Rappel(**updated)
    except Exception as e:
        print(f"Error updating rappel: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/rappels/{rappel_id}")
async def delete_rappel(rappel_id: str, current_user: dict = Depends(get_current_user)):
    try:
        result = await db["rappels"].delete_one({"_id": ObjectId(rappel_id)})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Rappel non trouvÃ©")
            
        return {"success": True, "message": "Rappel supprimÃ©"}
    except Exception as e:
        print(f"Error deleting rappel: {e}")
        raise HTTPException(status_code=500, detail=str(e))
"""
    # Insert before if __name__ == "__main__":
    if "@app.get(\"/api/rappels\"" not in content:
        content = content.replace('if __name__ == "__main__":', rappel_routes + '\nif __name__ == "__main__":')

    with open('backend/server.py', 'w', encoding='utf-8') as f:
        f.write(content)
        print("Successfully updated server.py with Rappel routes!")

modify_server()

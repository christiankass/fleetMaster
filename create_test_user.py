import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import uuid
from datetime import datetime

# Configuration
MONGO_URL = "mongodb://localhost:27017"
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_test_user():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client.billing_app
    
    # Supprimer l'utilisateur test s'il existe
    await db.users.delete_one({"email": "test@admin.com"})
    
    # Créer un nouvel utilisateur test
    user = {
        "id": str(uuid.uuid4()),
        "email": "test@admin.com",
        "nom": "Test",
        "prenom": "Admin",
        "role": "admin",
        "is_active": True,
        "hashed_password": pwd_context.hash("admin123"),
        "date_creation": datetime.now(),
        "derniere_connexion": None
    }
    
    await db.users.insert_one(user)
    print("✅ Utilisateur test créé: test@admin.com / admin123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_test_user())
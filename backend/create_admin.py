"""Crée ou réinitialise un compte administrateur.

Remplace l'ancienne route publique /api/debug/create-admin.

Usage : python create_admin.py <email> <mot_de_passe>
"""
import asyncio
import os
import sys
import uuid
from datetime import datetime

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def main(email: str, password: str):
    client = AsyncIOMotorClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    db = client[os.environ.get("DB_NAME", "billing_app")]
    hashed = pwd_context.hash(password)

    if await db.users.find_one({"email": email}):
        await db.users.update_one(
            {"email": email},
            {"$set": {"hashed_password": hashed, "role": "admin", "is_active": True}},
        )
        # Les sessions ouvertes avec l'ancien mot de passe ne doivent plus servir
        await db.sessions.update_many({"user_email": email}, {"$set": {"is_revoked": True}})
        print(f"✅ Administrateur mis à jour : {email} (sessions existantes fermées)")
    else:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": email,
            "nom": "Admin",
            "prenom": "FleetMaster",
            "role": "admin",
            "is_active": True,
            "hashed_password": hashed,
            "date_creation": datetime.now(),
            "derniere_connexion": None,
        })
        print(f"✅ Administrateur créé : {email}")
    client.close()


if __name__ == "__main__":
    if len(sys.argv) != 3 or len(sys.argv[2]) < 8:
        sys.exit("Usage : python create_admin.py <email> <mot_de_passe (8 caractères min.)>")
    asyncio.run(main(sys.argv[1], sys.argv[2]))

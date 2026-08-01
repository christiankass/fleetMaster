from pydantic import BaseModel, EmailStr
from typing import Optional, List

class Vehicule(BaseModel):
    marque: Optional[str] = None
    modele: Optional[str] = None
    numero_chassis: Optional[str] = None
    plaque: Optional[str] = None
    formule: str = "Basic"

class Client(BaseModel):
    id: Optional[str] = None
    nom: str
    postnom: Optional[str] = None
    prenom: Optional[str] = None
    email: EmailStr
    telephone: Optional[str] = None
    adresse: Optional[str] = None
    ville: Optional[str] = "Kinshasa"
    code_postal: Optional[str] = None
    pays: str = "RDC"
    devise_preferee: str = "USD"
    vehicules: Optional[List[Vehicule]] = []

try:
    c = Client(**{
        "nom": "Test",
        "email": "a@a.com",
        "vehicules": [{"marque": "", "modele": "", "immatriculation": "123", "annee": "2020", "formule": "Basic"}]
    })
    print("Success")
except Exception as e:
    print(e)

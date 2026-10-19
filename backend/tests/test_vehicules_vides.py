"""Les lignes « véhicule » laissées vides dans le formulaire client ne sont pas enregistrées."""
import asyncio

import pytest
from mongomock_motor import AsyncMongoMockClient

import server

ADMIN = {"email": "admin@x.y", "role": "admin"}
VIDE = {"marque": "", "modele": "", "plaque": "", "numero_chassis": "", "formule": "Basic"}
TOYOTA = {"marque": "Toyota", "modele": "Hilux", "plaque": "1234AB01", "formule": "Basic"}


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    return base


def test_creation_ignore_les_vehicules_vides(db):
    async def scenario():
        cree = await server.create_client(server.Client(nom="Kanda", vehicules=[VIDE, TOYOTA, VIDE]), ADMIN)
        enregistre = await db.clients.find_one({"id": cree.id})
        assert [v["marque"] for v in enregistre["vehicules"]] == ["Toyota"]
    asyncio.run(scenario())


def test_modification_garde_les_anciens_index(db):
    async def scenario():
        # Un ancien client a déjà une ligne vide (index 0) : on ne décale pas les véhicules existants
        await db.clients.insert_one({"id": "c1", "nom": "Kanda", "vehicules": [VIDE, TOYOTA]})
        await server.update_client("c1", server.Client(nom="Kanda", vehicules=[VIDE, TOYOTA, VIDE, VIDE]), ADMIN)
        enregistre = await db.clients.find_one({"id": "c1"})
        assert len(enregistre["vehicules"]) == 2
        assert enregistre["vehicules"][1]["marque"] == "Toyota"
    asyncio.run(scenario())

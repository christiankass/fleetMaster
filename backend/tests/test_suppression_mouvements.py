"""Suppression en masse des mouvements de stock (outils et équipements)."""
import asyncio

from bson import ObjectId
from fastapi import HTTPException
from mongomock_motor import AsyncMongoMockClient
import pytest

import server

ADMIN = {"id": "u1", "role": "admin"}


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    return base


def test_suppression_par_id_et_par_id_mongo(db):
    async def scenario():
        ancien = ObjectId()
        await db.mouvements_outils.insert_many([{"_id": ancien, "outil_id": "o1"}, {"id": "m2", "outil_id": "o1"}, {"id": "m3", "outil_id": "o1"}])
        await db.mouvements_equipements.insert_many([{"id": "e1"}, {"id": "e2"}])
        selection = server.SuppressionMouvements(outils=[str(ancien), "m2"], equipements=["e2", "inconnu"])
        resultat = await server.supprimer_mouvements_stock(selection, ADMIN)
        assert resultat["supprimes"] == 3
        assert [m["id"] async for m in db.mouvements_outils.find({})] == ["m3"]
        assert [m["id"] async for m in db.mouvements_equipements.find({})] == ["e1"]
    asyncio.run(scenario())


def test_selection_vide_refusee(db):
    with pytest.raises(HTTPException) as refus:
        asyncio.run(server.supprimer_mouvements_stock(server.SuppressionMouvements(), ADMIN))
    assert refus.value.status_code == 400

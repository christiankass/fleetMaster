"""Archivage d'un client : seulement quand son abonnement est expiré, et réactivation possible."""
import asyncio
from datetime import datetime, timedelta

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


def _abonnement(client_id, fin):
    return {"id": f"a-{client_id}", "client_id": client_id, "vehicle_index": 0, "plan_id": "p1", "plan_name": "Basic",
            "price_usd": 120.0, "start_date": fin - timedelta(days=365), "end_date": fin, "status": "active", "auto_renewal": True}


def test_archivage_refuse_si_abonnement_en_cours_puis_accepte_si_expire(db):
    async def scenario():
        maintenant = datetime.now()
        await db.clients.insert_many([{"id": "actif", "nom": "Actif"}, {"id": "expire", "nom": "Expiré"}])
        await db.vehicle_subscriptions.insert_many([
            _abonnement("actif", maintenant + timedelta(days=30)),
            _abonnement("expire", maintenant - timedelta(days=10)),
        ])
        with pytest.raises(HTTPException) as refus:
            await server.archiver_client("actif", ADMIN)
        assert refus.value.status_code == 400 and "en cours" in refus.value.detail

        await server.archiver_client("expire", ADMIN)
        archive = await db.clients.find_one({"id": "expire"})
        assert archive["archive"] is True and archive["date_archivage"]

        # La liste renvoie l'_id MongoDB comme id : on retrouve les clients par leur nom
        clients = {c.nom: c for c in await server.get_clients(ADMIN)}
        assert clients["Actif"].abonnement_actif is True and clients["Actif"].archive is False
        assert clients["Expiré"].abonnement_actif is False and clients["Expiré"].archive is True

        await server.desarchiver_client(clients["Expiré"].id, ADMIN)  # par l'_id de la liste
        assert (await db.clients.find_one({"id": "expire"}))["archive"] is False
    asyncio.run(scenario())


def test_client_archive_sans_proforma_de_renouvellement(db):
    async def scenario():
        await db.subscription_plans.insert_one({"id": "p1", "name": "Basic", "price_usd": 120.0, "price_fc": 336000.0, "billing_cycle": "annual"})
        await db.clients.insert_one({"id": "c1", "nom": "Archivé", "archive": True})
        maintenant = datetime(2026, 10, 20)
        await db.vehicle_subscriptions.insert_one(_abonnement("c1", datetime(2026, 10, 25)))
        assert await server.generer_proformas_renouvellement(maintenant) == []
    asyncio.run(scenario())


def test_modifier_un_client_ne_touche_pas_l_archivage():
    client = server.Client(nom="X", archive=True, abonnement_actif=False)
    donnees = client.model_dump(exclude={"id", "date_creation"} | server.CHAMPS_CLIENT_HORS_FORMULAIRE)
    assert "archive" not in donnees and "abonnement_actif" not in donnees


def test_corriger_abonnement_rend_le_client_archivable(db):
    async def scenario():
        maintenant = datetime.now()
        await db.clients.insert_one({"id": "c1", "nom": "Parti"})
        await db.vehicle_subscriptions.insert_one(_abonnement("c1", maintenant + timedelta(days=200)))
        with pytest.raises(HTTPException):
            await server.archiver_client("c1", ADMIN)
        # Date de fin passée pour un abonnement « en cours » : refusé
        with pytest.raises(HTTPException) as refus:
            await server.corriger_abonnement("a-c1", server.CorrectionAbonnement(status="active", end_date=maintenant - timedelta(days=1)), ADMIN)
        assert refus.value.status_code == 400
        await server.corriger_abonnement("a-c1", server.CorrectionAbonnement(status="expired"), ADMIN)
        assert (await db.vehicle_subscriptions.find_one({"id": "a-c1"}))["status"] == "expired"
        await server.archiver_client("c1", ADMIN)
        assert (await db.clients.find_one({"id": "c1"}))["archive"] is True
    asyncio.run(scenario())

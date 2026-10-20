"""Client déjà abonné avant FleetMaster : abonnement jusqu'à la date de réabonnement, sans proforma."""
import asyncio
from datetime import datetime

from mongomock_motor import AsyncMongoMockClient
import pytest

import server


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    return base


async def _preparer(db):
    await db.subscription_plans.insert_one({"id": "p1", "name": "Basic", "price_usd": 120.0, "price_fc": 336000.0, "billing_cycle": "annual"})
    await db.clients.insert_one({"id": "c1", "nom": "Lusaka Telecom", "vehicules": []})


def test_date_de_reabonnement_sans_facture(db):
    async def scenario():
        await _preparer(db)
        vehicules = [server.Vehicule(formule="Basic", date_reabonnement="2027-03-15"), server.Vehicule(marque="Toyota", modele="Hilux", formule="Basic")]
        subs, proforma_id = await server.creer_abonnements_et_proforma("c1", vehicules)
        assert len(subs) == 2
        ancien = next(s for s in subs if s["vehicle_index"] == 0)
        assert ancien["end_date"] == datetime(2027, 3, 15)
        assert ancien["start_date"] == datetime(2026, 3, 15)
        # Seul le véhicule nouvellement abonné est facturé
        proforma = await db.proformas.find_one({"id": proforma_id})
        assert len(proforma["lignes"]) == 1

        # Que des clients déjà abonnés : aucun proforma
        await db.clients.insert_one({"id": "c2", "nom": "Ancien"})
        subs2, proforma2 = await server.creer_abonnements_et_proforma("c2", [server.Vehicule(formule="Basic", date_reabonnement="2026-12-01")])
        assert len(subs2) == 1 and proforma2 is None
    asyncio.run(scenario())


def test_date_saisie_apres_coup_et_non_reappliquee(db):
    async def scenario():
        await _preparer(db)
        await server.creer_abonnements_et_proforma("c1", [{"formule": "Basic"}])
        v = [server.Vehicule(formule="Basic", date_reabonnement="2027-01-10")]
        await server.creer_abonnements_et_proforma("c1", v, [{"formule": "Basic"}])
        sub = await db.vehicle_subscriptions.find_one({"client_id": "c1", "status": "active"})
        assert sub["end_date"] == datetime(2027, 1, 10)
        # Date inchangée à un enregistrement suivant : l'abonnement n'est plus touché (ex. après un renouvellement)
        await db.vehicle_subscriptions.update_one({"_id": sub["_id"]}, {"$set": {"end_date": datetime(2028, 1, 10)}})
        await server.creer_abonnements_et_proforma("c1", v, [{"formule": "Basic", "date_reabonnement": datetime(2027, 1, 10)}])
        sub = await db.vehicle_subscriptions.find_one({"client_id": "c1", "status": "active"})
        assert sub["end_date"] == datetime(2028, 1, 10)
    asyncio.run(scenario())

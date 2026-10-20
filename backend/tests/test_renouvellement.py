"""Renouvellement automatique : proforma avant l'échéance, abonnement prolongé à la conversion en facture."""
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


def _abonnement(id_, fin, **extra):
    return {"id": id_, "client_id": "c1", "vehicle_index": 0, "plan_id": "p1", "plan_name": "Basic", "price_usd": 120.0,
            "start_date": datetime(2026, 1, 1), "end_date": fin, "status": "active", "auto_renewal": True, **extra}


def test_proforma_de_renouvellement_puis_prolongation(db):
    async def scenario():
        await db.subscription_plans.insert_one({"id": "p1", "name": "Basic", "price_usd": 120.0, "price_fc": 336000.0, "billing_cycle": "annual"})
        await db.clients.insert_one({"id": "c1", "nom": "Lusaka Telecom"})
        await db.vehicle_subscriptions.insert_many([
            _abonnement("a1", datetime(2026, 11, 1)),
            _abonnement("a2", datetime(2026, 10, 25)),
            _abonnement("a3", datetime(2027, 6, 1)),                       # trop loin
            _abonnement("a4", datetime(2026, 10, 30), auto_renewal=False),  # renouvellement désactivé
        ])
        maintenant = datetime(2026, 10, 20)
        ids = await server.generer_proformas_renouvellement(maintenant)
        assert len(ids) == 1
        proforma = await db.proformas.find_one({"id": ids[0]})
        assert len(proforma["lignes"]) == 2 and proforma["renouvellement"] is True
        assert "25/10/2026" in proforma["notes"]
        # Un second passage ne refait pas de proforma pour la même échéance
        assert await server.generer_proformas_renouvellement(maintenant) == []

        await server.convertir_proforma_facture(ids[0], {"role": "admin"})
        a1 = await db.vehicle_subscriptions.find_one({"id": "a1"})
        assert a1["start_date"] == datetime(2026, 11, 1)
        assert a1["end_date"] == datetime(2027, 11, 1)
        assert "proforma_renouvellement_id" not in a1
        a3 = await db.vehicle_subscriptions.find_one({"id": "a3"})
        assert a3["end_date"] == datetime(2027, 6, 1)
    asyncio.run(scenario())

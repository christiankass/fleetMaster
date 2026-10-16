"""Proforma d'abonnement -> facture -> paiement, et abonnements créés à la modification d'un client."""
import asyncio
from types import SimpleNamespace

import pytest
from mongomock_motor import AsyncMongoMockClient

import server


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    return base



async def _preparer(db):
    await db.subscription_plans.insert_one({"id": "p1", "name": "Basic", "price_usd": 10.0, "price_fc": 28000.0, "billing_cycle": "monthly"})
    await db.clients.insert_one({"id": "c1", "nom": "Ecobank", "vehicules": []})


def test_modifier_client_cree_abonnement_et_proforma_une_seule_fois(db):
    async def scenario():
        await _preparer(db)
        vehicules = [{"marque": "Toyota", "modele": "Hilux", "formule": "Basic"}, {"marque": "Nissan", "modele": "Patrol", "formule": ""}]
        subs, proforma_id = await server.creer_abonnements_et_proforma("c1", vehicules)
        assert len(subs) == 1 and proforma_id
        proforma = await db.proformas.find_one({"id": proforma_id})
        assert proforma["total_ttc_usd"] == pytest.approx(11.6)
        # Deuxième enregistrement : le véhicule est déjà abonné, rien de nouveau
        subs2, proforma2 = await server.creer_abonnements_et_proforma("c1", vehicules)
        assert subs2 == [] and proforma2 is None
        return proforma_id
    proforma_id = asyncio.run(scenario())
    assert proforma_id


def test_convertir_proforma_en_facture_une_seule_fois(db):
    async def scenario():
        await _preparer(db)
        _, proforma_id = await server.creer_abonnements_et_proforma("c1", [{"formule": "Basic"}])
        user = {"role": "admin"}
        res = await server.convertir_proforma_facture(proforma_id, user)
        facture = await db.factures.find_one({"id": res["facture_id"]})
        assert facture["total_ttc_usd"] == pytest.approx(11.6)
        assert facture["client_id"] == "c1"
        with pytest.raises(server.HTTPException) as e:
            await server.convertir_proforma_facture(proforma_id, user)
        assert e.value.status_code == 409
    asyncio.run(scenario())


def test_annuler_facture_refusee_si_deja_encaissee(db):
    async def scenario():
        await db.factures.insert_one({"id": "f1", "numero": "FACT-1", "statut": "partiellement_payee", "lignes": []})
        await db.paiements.insert_one({"id": "p1", "facture_id": "f1", "montant_usd": 10, "statut": "completed"})
        with pytest.raises(server.HTTPException) as e:
            await server.annuler_facture("f1", "test", {"email": "a@b.c"})
        assert e.value.status_code == 400
        await db.paiements.delete_many({})
        await server.annuler_facture("f1", "test", {"email": "a@b.c"})
        assert (await db.factures.find_one({"id": "f1"}))["statut"] == "annulee"
    asyncio.run(scenario())

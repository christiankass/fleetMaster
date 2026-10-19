"""Le taux de change se configure, survit au redémarrage et sert à tous les calculs USD <-> FC."""
import asyncio

import pytest
from mongomock_motor import AsyncMongoMockClient

import server

ADMIN = {"email": "admin@x.y", "role": "admin"}


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    monkeypatch.setattr(server, "TAUX_CHANGE", {"USD_TO_FC": 2800.0, "FC_TO_USD": 1 / 2800.0})
    return base


def test_nouveau_taux_enregistre_et_recharge_au_demarrage(db):
    async def scenario():
        await server.update_taux_change(server.TauxChangeMiseAJour(taux=2850), ADMIN)
        assert server.TAUX_CHANGE["USD_TO_FC"] == 2850
        # Redémarrage : le cache repart à 2800, puis se recharge depuis la base
        server._appliquer_taux(2800)
        assert await server.charger_taux_change() == 2850
        assert (await server.get_taux_change()).taux == 2850
        historique = await server.historique_taux_change(ADMIN)
        assert [h["taux"] for h in historique] == [2850]
        assert historique[0]["modifie_par"] == "admin@x.y"
    asyncio.run(scenario())


def test_taux_invalide_refuse(db):
    async def scenario():
        for mauvais in (0, -5, 0.5):
            with pytest.raises(server.HTTPException) as e:
                await server.update_taux_change(server.TauxChangeMiseAJour(taux=mauvais), ADMIN)
            assert e.value.status_code == 400
        assert server.TAUX_CHANGE["USD_TO_FC"] == 2800
    asyncio.run(scenario())


def test_prix_fc_automatiques_suivent_le_taux_mais_pas_les_prix_saisis(db):
    async def scenario():
        await db.services.insert_one({"id": "a", "nom": "Auto", "prix_usd": 10, "prix_fc": 28000})
        await db.services.insert_one({"id": "m", "nom": "Manuel", "prix_usd": 10, "prix_fc": 30000})
        await server.update_taux_change(server.TauxChangeMiseAJour(taux=2900), ADMIN)
        assert (await db.services.find_one({"id": "a"}))["prix_fc"] == 29000
        assert (await db.services.find_one({"id": "m"}))["prix_fc"] == 30000
    asyncio.run(scenario())


def test_paiement_fc_utilise_le_taux_de_la_facture(db):
    async def scenario():
        # Facture créée à 2800 : 100 USD = 280 000 FC
        await db.factures.insert_one({"id": "f1", "numero": "F-1", "devise": "FC", "statut": "envoyee",
                                      "total_ttc_usd": 100, "total_ttc_fc": 280000, "montant_paye_usd": 0})
        await server.update_taux_change(server.TauxChangeMiseAJour(taux=3000), ADMIN)
        await server.enregistrer_paiement(server.PaiementCreate(facture_id="f1", montant=280000, devise="FC"), ADMIN)
        facture = await db.factures.find_one({"id": "f1"})
        assert facture["montant_paye_usd"] == pytest.approx(100)
        assert facture["statut"] == "payee"
    asyncio.run(scenario())

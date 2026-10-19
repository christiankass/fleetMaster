"""Le technicien planifie ses installations, les reprogramme et enregistre des cartes SIM."""
import asyncio

import pytest
from mongomock_motor import AsyncMongoMockClient

import server

TECH = {"id": "t1", "email": "t1@x.y", "nom": "Kanda", "prenom": "David", "role": "technicien"}


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    return base


async def _techniciens(db):
    await db.users.insert_one(dict(TECH))
    await db.users.insert_one({"id": "t2", "email": "t2@x.y", "nom": "Nzeza", "role": "technicien"})


def _mission(**champs):
    return server.Mission(**{"titre": "Installation", "province": "Kinshasa", "pays": "RDC", "nombre_jours": 2, **champs})


def test_technicien_planifie_une_installation_pour_lui_meme(db):
    async def scenario():
        await _techniciens(db)
        mission = await server.create_mission(
            _mission(technicien_id="t2", statut="terminee", rapports_installation=[{"id": "x"}],
                     type_intervention="installation"), TECH)
        assert mission.technicien_id == "t1"
        assert mission.technicien_nom
        assert mission.type_intervention == "installation"
        assert mission.statut == "planifiee"
        assert mission.rapports_installation == []
    asyncio.run(scenario())


def test_manager_garde_le_technicien_choisi(db):
    async def scenario():
        await _techniciens(db)
        mission = await server.create_mission(_mission(technicien_id="t2"), {"id": "m1", "role": "manager"})
        assert mission.technicien_id == "t2"
        assert mission.type_intervention == "mission"
        inst = await server.create_mission(_mission(technicien_id="t2", type_intervention="installation"), {"id": "m1", "role": "manager"})
        assert inst.type_intervention == "installation"
    asyncio.run(scenario())


def test_technicien_reprogramme_sa_mission_sans_toucher_statut_ni_rapports(db):
    async def scenario():
        await _techniciens(db)
        await db.missions.insert_one({"id": "m1", "titre": "Avant", "province": "Kinshasa", "pays": "RDC", "nombre_jours": 1,
                                      "technicien_id": "t1", "statut": "en_cours", "rapports_installation": [{"id": "r1"}]})
        maj = await server.update_mission("m1", _mission(titre="Après", nombre_jours=3, technicien_id="t2",
                                                         statut="terminee", rapports_installation=[]), TECH)
        assert maj.titre == "Après" and maj.nombre_jours == 3
        assert maj.technicien_id == "t1" and maj.statut == "en_cours"
        assert maj.rapports_installation == [{"id": "r1"}]
    asyncio.run(scenario())


def test_technicien_ne_reprogramme_ni_mission_d_un_autre_ni_mission_cloturee(db):
    async def scenario():
        await db.missions.insert_one({"id": "a", "titre": "A", "province": "K", "pays": "RDC", "nombre_jours": 1, "technicien_id": "t2"})
        await db.missions.insert_one({"id": "b", "titre": "B", "province": "K", "pays": "RDC", "nombre_jours": 1,
                                      "technicien_id": "t1", "statut": "terminee"})
        with pytest.raises(server.HTTPException) as e:
            await server.update_mission("a", _mission(), TECH)
        assert e.value.status_code == 403
        with pytest.raises(server.HTTPException) as e:
            await server.update_mission("b", _mission(), TECH)
        assert e.value.status_code == 400
    asyncio.run(scenario())


def test_technicien_enregistre_une_sim_une_seule_fois(db):
    async def scenario():
        sim = await server.create_simcard(server.SimCard(numero=" +243810000000 ", operateur="Vodacom"), TECH)
        assert sim.numero == "+243810000000"
        assert sim.enregistre_par == "David Kanda"
        assert sim.statut == "Actif" and not sim.vehicule_affecte
        with pytest.raises(server.HTTPException) as e:
            await server.create_simcard(server.SimCard(numero="+243810000000", operateur="Airtel"), TECH)
        assert e.value.status_code == 400
    asyncio.run(scenario())


def test_routes_ouvertes_au_technicien():
    from tests.test_droits import verifier
    assert verifier(server.technicien_manager_admin(), "/api/missions", {"role": "technicien"}) is True
    assert verifier(server.technicien_manager_admin(), "/api/simcards", {"role": "technicien"}) is True
    assert verifier(server.technicien_manager_admin(), "/api/outils", {"role": "technicien"}) is True
    assert verifier(server.technicien_manager_admin(), "/api/equipements", {"role": "technicien"}) is True


def test_technicien_enregistre_un_chauffeur_une_seule_fois(db):
    async def scenario():
        chauff = await server.create_chauffeur(
            server.Chauffeur(nom="Mbuyi", prenom="Jean", numero_puce_demarrage=" 01A2B3C4 "), TECH)
        assert chauff.numero_puce_demarrage == "01A2B3C4"
        assert chauff.enregistre_par == "David Kanda"
        with pytest.raises(server.HTTPException) as e:
            await server.create_chauffeur(server.Chauffeur(nom="X", prenom="Y", numero_puce_demarrage="01A2B3C4"), TECH)
        assert e.value.status_code == 400
    asyncio.run(scenario())


def test_technicien_enregistre_un_outil(db):
    async def scenario():
        outil = await server.create_outil(server.OutilCreate(nom=" Pince à sertir ", quantite_stock=2), TECH)
        assert outil.nom == "Pince à sertir"
        assert outil.enregistre_par == "David Kanda"
        assert outil.quantite_disponible == 2
        with pytest.raises(server.HTTPException) as e:
            await server.create_outil(server.OutilCreate(nom="  "), TECH)
        assert e.value.status_code == 400
        # Le manager n'apparaît pas comme « enregistré par »
        assert (await server.create_outil(server.OutilCreate(nom="Multimètre"), {"email": "m@x.y", "role": "manager"})).enregistre_par is None
    asyncio.run(scenario())


def test_technicien_enregistre_un_equipement(db):
    async def scenario():
        eq = await server.create_equipement(server.Equipement(nom=" Traceur GPS ", quantite_stock=3), TECH)
        assert eq.nom == "Traceur GPS"
        assert eq.enregistre_par == "David Kanda"
        assert eq.quantite_disponible == 3 and eq.technicien_id is None
        with pytest.raises(server.HTTPException) as e:
            await server.create_equipement(server.Equipement(nom=" "), TECH)
        assert e.value.status_code == 400
        # Une modification par le manager garde « enregistré par »
        await server.update_equipement(eq.id, server.Equipement(nom="Traceur GPS 4G"), {"email": "m@x.y", "role": "manager"})
        assert (await db.equipements.find_one({"id": eq.id}))["enregistre_par"] == "David Kanda"
    asyncio.run(scenario())


def test_ancienne_mission_sans_type_reste_une_mission(db):
    async def scenario():
        await db.missions.insert_one({"id": "old", "titre": "Ancienne", "province": "K", "pays": "RDC", "nombre_jours": 1})
        missions = await server.get_missions({"id": "a", "role": "admin", "email": "a@x.y"})
        assert [m.type_intervention for m in missions] == ["mission"]
    asyncio.run(scenario())


def test_technicien_ne_change_pas_le_type_en_reprogrammant(db):
    async def scenario():
        await _techniciens(db)
        await db.missions.insert_one({"id": "m1", "titre": "A", "province": "K", "pays": "RDC", "nombre_jours": 1,
                                      "technicien_id": "t1", "type_intervention": "installation"})
        maj = await server.update_mission("m1", _mission(type_intervention="mission"), TECH)
        assert maj.type_intervention == "installation"
    asyncio.run(scenario())


def test_technicien_planifie_une_mission_et_la_cloture(db, monkeypatch):
    async def scenario():
        await _techniciens(db)
        mission = await server.create_mission(_mission(technicien_id="t2", date_debut="2026-01-05", date_fin="2026-01-06"), TECH)
        assert mission.type_intervention == "mission"
        assert mission.technicien_id == "t1" and mission.statut == "planifiee"
        maj = await server.enregistrer_rapport_mission(mission.id, server.RapportMissionFinal(rapport_mission="Audit fait"), TECH)
        assert maj.statut == "terminee" and maj.rapport_mission == "Audit fait"
    asyncio.run(scenario())


def test_technicien_affecte_outil_et_equipement(db):
    async def scenario():
        await _techniciens(db)
        outil = await server.create_outil(server.OutilCreate(nom="Pince", quantite_stock=3), TECH)
        aff = await server.affecter_outil(outil.id, server.AffectationOutilCreate(technicien_id="t2", quantite_affectee=2), TECH)
        assert aff.technicien_id == "t2" and aff.quantite_affectee == 2
        assert (await db.outils.find_one({"id": outil.id}))["quantite_disponible"] == 1
        eq = await server.create_equipement(server.Equipement(nom="Traceur", quantite_stock=2), TECH)
        # Le technicien voit le stock, même ce qui ne lui est pas affecté
        assert [e.nom for e in await server.get_equipements(TECH)] == ["Traceur"]
        await server.affecter_equipement(eq.id, server.AffectationEquipementCreate(technicien_id="t1", quantite=1), TECH)
        assert (await db.equipements.find_one({"id": eq.id}))["quantite_disponible"] == 1
    asyncio.run(scenario())


def test_routes_affectation_ouvertes_au_technicien():
    from tests.test_droits import verifier
    for chemin in ("/api/outils/x/affecter", "/api/equipements/x/affecter", "/api/techniciens"):
        assert verifier(server.technicien_manager_admin(), chemin, {"role": "technicien"}) is True

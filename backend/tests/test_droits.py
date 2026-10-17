import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

import server


def requete(chemin):
    return SimpleNamespace(url=SimpleNamespace(path=chemin))


def verifier(checker, chemin, user):
    """True si la route est ouverte à cette personne, False si elle est refusée."""
    try:
        checker(request=requete(chemin), current_user=user)
        return True
    except HTTPException as erreur:
        assert erreur.status_code == 403
        return False


def test_sans_droit_coche_le_role_decide():
    technicien = {"role": "technicien"}
    assert verifier(server.comptable_manager_admin(), "/api/paiements", technicien) is False
    assert verifier(server.technicien_manager_admin(), "/api/outils", technicien) is True


def test_droit_coche_ouvre_un_module_hors_role():
    technicien = {"role": "technicien", "permissions": {"paiements": True}}
    assert verifier(server.comptable_manager_admin(), "/api/paiements", technicien) is True
    assert verifier(server.comptable_manager_admin(), "/api/paiements/abc", technicien) is True
    # Seul le module coché est ouvert
    assert verifier(server.comptable_manager_admin(), "/api/transactions", technicien) is False


def test_droit_coche_n_ouvre_jamais_les_routes_reservees_admin():
    manager = {"role": "manager", "permissions": {"clients": True}}
    assert verifier(server.admin_only(), "/api/clients/abc", manager) is False
    assert verifier(server.admin_support(), "/api/clients/abc", manager) is False


@pytest.mark.parametrize("chemin,attendu", [
    ("/api/outils", False),
    ("/api/equipements/abc", False),
    ("/api/missions", True),
    # /api/techniciens sert aussi aux missions : il reste ouvert
    ("/api/techniciens", True),
])
def test_module_decoche_ferme_meme_si_le_role_l_a(monkeypatch, chemin, attendu):
    async def faux_utilisateur(_credentials):
        return {"email": "m@x.y", "role": "manager", "permissions": {"tools": False}}

    monkeypatch.setattr(server, "_utilisateur_du_jeton", faux_utilisateur)
    try:
        asyncio.run(server.get_current_user(requete(chemin), None))
        ouvert = True
    except HTTPException as erreur:
        assert erreur.status_code == 403
        ouvert = False
    assert ouvert is attendu


def test_admin_garde_tout(monkeypatch):
    async def faux_utilisateur(_credentials):
        return {"email": "a@x.y", "role": "admin", "permissions": {"tools": False}}

    monkeypatch.setattr(server, "_utilisateur_du_jeton", faux_utilisateur)
    assert asyncio.run(server.get_current_user(requete("/api/outils"), None))["role"] == "admin"


def test_nettoyer_permissions_garde_les_modules_connus():
    assert server.nettoyer_permissions({"tools": True, "caisse": False, "inconnu": True, "clients": "oui"}) == {
        "tools": True, "caisse": False}
    assert server.nettoyer_permissions(None) == {}


def requete_ecriture(chemin):
    return SimpleNamespace(url=SimpleNamespace(path=chemin), method="POST")


def ecrire(checker, chemin, user):
    try:
        checker(request=requete_ecriture(chemin), current_user=user)
        return True
    except HTTPException as erreur:
        assert erreur.status_code == 403
        return False


def test_acces_seul_ne_donne_pas_la_gestion():
    technicien = {"role": "technicien", "permissions": {"paiements": True}}
    assert verifier(server.comptable_manager_admin(), "/api/paiements", technicien) is True
    assert ecrire(server.comptable_manager_admin(), "/api/paiements", technicien) is False


def test_gestion_cochee_permet_d_enregistrer():
    # Les cartes SIM sont visibles par tous ; la gestion se coche à part
    technicien = {"role": "technicien", "permissions": {"simcards_gestion": True}}
    assert ecrire(server.manager_and_admin(), "/api/simcards", technicien) is True
    assert ecrire(server.manager_and_admin(), "/api/chauffeurs", technicien) is False
    # La suppression reste réservée à l'admin
    assert ecrire(server.check_permissions(["admin"]), "/api/simcards/abc", technicien) is False


def test_gestion_decochee_ferme_l_ecriture_pas_la_lecture(monkeypatch):
    async def faux_utilisateur(_credentials):
        return {"email": "m@x.y", "role": "manager", "permissions": {"simcards_gestion": False}}

    monkeypatch.setattr(server, "_utilisateur_du_jeton", faux_utilisateur)
    assert asyncio.run(server.get_current_user(requete("/api/simcards"), None))
    with pytest.raises(HTTPException):
        asyncio.run(server.get_current_user(requete_ecriture("/api/simcards"), None))


def test_nettoyer_permissions_garde_les_cases_gestion():
    assert server.nettoyer_permissions({"simcards_gestion": True, "inconnu_gestion": True}) == {"simcards_gestion": True}

import pytest

import server


def test_health(client):
    assert client.get("/health").json()["status"] == "healthy"


@pytest.mark.parametrize("method,url", [
    ("post", "/api/debug/create-admin"),
    ("get", "/api/debug/db-status"),
    ("post", "/api/services/abc/test-mouvement"),
])
def test_routes_de_debug_supprimees(client, method, url):
    assert getattr(client, method)(url).status_code in (404, 405)


@pytest.mark.parametrize("method,url", [
    ("get", "/api/categories"),
    ("post", "/api/categories"),
    ("put", "/api/categories/1"),
    ("delete", "/api/categories/1"),
    ("get", "/api/services/abc/mouvements"),
    ("put", "/api/factures/abc"),
    ("get", "/api/clients"),
    ("get", "/api/missions"),
    ("get", "/api/outils"),
])
def test_routes_protegees_sans_token(client, method, url):
    kwargs = {"json": {}} if method in ("post", "put") else {}
    assert getattr(client, method)(url, **kwargs).status_code in (401, 403)


def test_token_invalide_refuse(client):
    r = client.get("/api/clients", headers={"Authorization": "Bearer pas-un-vrai-token"})
    assert r.status_code == 401


def test_uploads_refuse_fichiers_caches(client):
    assert client.get("/api/uploads/.gitkeep").status_code == 404


def test_uploads_fichier_absent(client):
    assert client.get("/api/uploads/inexistant.png").status_code == 404


def test_token_aller_retour():
    token = server.create_access_token({"sub": "a@b.c"})
    assert server.decode_token(token)["sub"] == "a@b.c"
    assert server.decode_token(token + "x") is None


def test_technicien_est_un_utilisateur_authentifie():
    from types import SimpleNamespace
    checker = server.all_authenticated()
    user = {"email": "t@x.y", "role": "technicien"}
    requete = SimpleNamespace(url=SimpleNamespace(path="/api/stats"))
    assert checker(request=requete, current_user=user) == user


@pytest.mark.parametrize("mot,email,attendu", [
    ("123456", "a@b.org", True),
    (" Azerty ", "a@b.org", True),
    ("davidkanda", "davidkanda@exadgroup.org", True),
    ("Kinshasa-2026", "davidkanda@exadgroup.org", False),
])
def test_mot_de_passe_trop_simple(mot, email, attendu):
    assert server.mot_de_passe_trop_simple(mot, email) is attendu


def test_utilisateur_existant_sans_obligation_par_defaut():
    assert server.User(email="a@b.org", nom="A", prenom="B").doit_changer_mot_de_passe is False


@pytest.mark.parametrize("chemin,autorise", [
    ("/api/auth/me", True),
    ("/api/auth/change-password", True),
    ("/api/auth/logout", True),
    ("/api/clients", False),
    ("/api/missions", False),
])
def test_api_bloquee_tant_que_le_mot_de_passe_doit_changer(monkeypatch, chemin, autorise):
    import asyncio
    from types import SimpleNamespace
    from fastapi import HTTPException

    async def faux_utilisateur(_credentials):
        return {"email": "t@x.y", "role": "technicien", "doit_changer_mot_de_passe": True}

    monkeypatch.setattr(server, "_utilisateur_du_jeton", faux_utilisateur)
    requete = SimpleNamespace(url=SimpleNamespace(path=chemin))
    if autorise:
        assert asyncio.run(server.get_current_user(requete, None))["email"] == "t@x.y"
    else:
        with pytest.raises(HTTPException) as erreur:
            asyncio.run(server.get_current_user(requete, None))
        assert erreur.value.status_code == 403


@pytest.mark.parametrize("mission,attendu", [
    ({"date_fin": "2026-11-04T00:00:00"}, "2026-11-04"),
    ({"date_debut": "2026-10-16", "nombre_jours": 20}, "2026-11-04"),
    ({"date_debut": "2026-10-16", "nombre_jours": 1}, "2026-10-16"),
    ({"date_debut": "2026-10-16"}, "2026-10-16"),
    ({}, None),
])
def test_fin_prevue_mission(mission, attendu):
    fin = server.fin_prevue_mission(mission)
    assert (fin.isoformat() if fin else None) == attendu

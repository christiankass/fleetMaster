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
    checker = server.all_authenticated()
    user = {"email": "t@x.y", "role": "technicien"}
    assert checker(current_user=user) == user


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

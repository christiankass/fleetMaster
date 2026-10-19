"""Mot de passe oublié : lien par e-mail (usage unique) ou demande traitée par un administrateur."""
import asyncio
from datetime import datetime, timedelta
from types import SimpleNamespace

import pytest
from mongomock_motor import AsyncMongoMockClient

import server

ADMIN = {"email": "admin@x.y", "role": "admin"}


@pytest.fixture
def db(monkeypatch):
    base = AsyncMongoMockClient()["billing_app_test"]
    monkeypatch.setattr(server, "db", base)
    for cle in ("SMTP_HOST", "SMTP_FROM", "APP_URL"):
        monkeypatch.delenv(cle, raising=False)
    return base


def requete():
    return SimpleNamespace(headers={"origin": "https://fleetmaster.exemple.org"}, base_url="http://127.0.0.1:8105/")


async def _compte(db):
    await db.users.insert_one({"id": "u1", "email": "david@x.y", "nom": "Kanda", "prenom": "David", "role": "technicien",
                               "hashed_password": server.hash_password("ancien-mdp"), "is_active": True})
    await db.sessions.insert_one({"user_email": "david@x.y", "token": "t", "is_revoked": False})


def demander(email="david@x.y"):
    return server.reset_password_request(server.PasswordReset(email=email), requete())


def test_sans_serveur_e_mail_la_demande_va_a_l_admin(db):
    async def scenario():
        await _compte(db)
        rep = await demander()
        assert rep["mode"] == "admin"
        # Compte inconnu : même réponse, aucune demande créée
        assert (await demander("inconnu@x.y"))["message"] == rep["message"]
        demandes = await server.demandes_reinitialisation(ADMIN)
        assert [d["email"] for d in demandes] == ["david@x.y"]
        res = await server.traiter_demande_reinitialisation(demandes[0]["id"], ADMIN)
        user = await db.users.find_one({"email": "david@x.y"})
        assert server.verify_password(res["mot_de_passe_provisoire"], user["hashed_password"])
        assert user["doit_changer_mot_de_passe"] is True
        assert (await db.sessions.find_one({"token": "t"}))["is_revoked"] is True
        assert await server.demandes_reinitialisation(ADMIN) == []
    asyncio.run(scenario())


def test_lien_e_mail_a_usage_unique(db, monkeypatch):
    envoyes = []
    monkeypatch.setenv("SMTP_HOST", "mail.exemple.org")
    monkeypatch.setenv("SMTP_FROM", "noreply@exemple.org")
    monkeypatch.setattr(server, "_envoyer_email", lambda dest, sujet, texte: envoyes.append((dest, texte)))

    async def scenario():
        await _compte(db)
        assert (await demander())["mode"] == "email"
        assert envoyes[0][0] == "david@x.y"
        jeton = envoyes[0][1].split("reinitialisation=")[1].split()[0]
        assert "https://fleetmaster.exemple.org/?reinitialisation=" in envoyes[0][1]
        # Une seconde demande tout de suite n'envoie rien de plus
        await demander()
        assert len(envoyes) == 1
        with pytest.raises(server.HTTPException) as e:
            await server.reset_password_confirm(server.PasswordResetConfirm(token=jeton, new_password="123456"))
        assert e.value.status_code == 400
        await server.reset_password_confirm(server.PasswordResetConfirm(token=jeton, new_password="Nouveau-Mdp-9"))
        user = await db.users.find_one({"email": "david@x.y"})
        assert server.verify_password("Nouveau-Mdp-9", user["hashed_password"])
        assert user["doit_changer_mot_de_passe"] is False
        with pytest.raises(server.HTTPException):
            await server.reset_password_confirm(server.PasswordResetConfirm(token=jeton, new_password="Encore-Un-8"))
    asyncio.run(scenario())


def test_lien_expire_refuse(db):
    async def scenario():
        await db.reinitialisations_mdp.insert_one({"id": "d", "email": "david@x.y", "statut": "en_attente",
                                                   "jeton_hash": server._hacher_jeton("abc"),
                                                   "expire": datetime.now() - timedelta(minutes=1)})
        with pytest.raises(server.HTTPException) as e:
            await server.reset_password_confirm(server.PasswordResetConfirm(token="abc", new_password="Nouveau-Mdp-9"))
        assert e.value.status_code == 400
    asyncio.run(scenario())


def test_echec_d_envoi_transmet_la_demande_a_l_admin(db, monkeypatch):
    monkeypatch.setenv("SMTP_HOST", "mail.exemple.org")
    monkeypatch.setenv("SMTP_FROM", "noreply@exemple.org")

    def echec(*_):
        raise OSError("connexion refusée")
    monkeypatch.setattr(server, "_envoyer_email", echec)

    async def scenario():
        await _compte(db)
        await demander()
        demandes = await server.demandes_reinitialisation(ADMIN)
        assert demandes[0]["mode"] == "admin" and "refusée" in demandes[0]["erreur_envoi"]
    asyncio.run(scenario())


def test_demandes_reservees_a_l_admin(client):
    assert client.get("/api/auth/demandes-reinitialisation").status_code in (401, 403)

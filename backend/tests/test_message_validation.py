import server


def test_email_invalide_est_nomme():
    erreurs = [{"loc": ("body", "email"), "msg": "value is not a valid email address"}]
    assert "adresse email" in server.message_validation(erreurs)


def test_champ_manquant_est_nomme():
    erreurs = [{"loc": ("body", "password"), "msg": "Field required"}]
    assert server.message_validation(erreurs) == "Le mot de passe est manquant ou invalide."


def test_champ_inconnu_message_general():
    erreurs = [{"loc": ("query", "page"), "msg": "bad"}]
    assert server.message_validation(erreurs).startswith("Données invalides")


def test_reponse_422_en_francais(client):
    # route publique avec corps validé : la connexion
    r = client.post("/api/auth/login", json={"email": "ruth@exad", "password": "x"})
    assert r.status_code == 422
    assert "adresse email" in r.json()["detail"]

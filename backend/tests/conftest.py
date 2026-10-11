import os
import sys

import pytest
from fastapi.testclient import TestClient

# Aucune base MongoDB n'est nécessaire : ces tests ne couvrent que ce qui
# est rejeté avant tout accès à la base (authentification, routes supprimées).
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:1")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402


@pytest.fixture(scope="session")
def client():
    return TestClient(server.app)

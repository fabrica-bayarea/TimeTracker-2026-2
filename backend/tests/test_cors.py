import pytest
from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

from app.cors import (
    CORS_ENV_VAR,
    DEFAULT_DEV_ORIGINS,
    add_cors,
    parse_allowed_origins,
)

DASHBOARD = "https://dashboard.exemplo.com"


def _client(raw: str | None) -> TestClient:
    app = FastAPI()

    @app.get("/ping")
    def ping():
        return {"ok": True}

    add_cors(app, raw)

    return TestClient(app)


def _preflight(client, origin, headers="authorization,content-type"):
    return client.options(
        "/ping",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": headers,
        },
    )


# Leitura da lista de origens
@pytest.mark.parametrize("raw", [None, "", "   ", " , ,"])
def test_sem_valor_usa_apenas_o_desenvolvimento_local(raw):
    assert parse_allowed_origins(raw) == list(DEFAULT_DEV_ORIGINS)
    assert {"http://localhost:5173", "http://127.0.0.1:5173"} <= set(
        DEFAULT_DEV_ORIGINS
    )
    assert not any(o.startswith("https://") for o in DEFAULT_DEV_ORIGINS)


def test_lista_e_normalizada_e_sem_repeticoes():
    raw = (
        " https://Dashboard.Exemplo.com/ , http://localhost:5173,"
        "https://a.com:443, https://dashboard.exemplo.com ,"
    )

    assert parse_allowed_origins(raw) == [
        "https://dashboard.exemplo.com",
        "http://localhost:5173",
        "https://a.com",
    ]


@pytest.mark.parametrize("raw, expected", [
    ("https://a.com:8443", "https://a.com:8443"),
    ("http://a.com:80", "http://a.com"),
    ("http://[::1]:5173", "http://[::1]:5173"),
    ("HTTPS://A.COM", "https://a.com"),
])
def test_normalizacao_de_uma_origem(raw, expected):
    assert parse_allowed_origins(raw) == [expected]


@pytest.mark.parametrize("raw", [
    "*",
    "https://a.com,*",
    "https://*.exemplo.com",
])
def test_curinga_e_recusado_com_mensagem_clara(raw):
    with pytest.raises(ValueError, match="curinga") as error:
        parse_allowed_origins(raw)

    assert CORS_ENV_VAR in str(error.value)


@pytest.mark.parametrize("raw", [
    "dashboard.exemplo.com",
    "localhost:5173",
    "ftp://a.com",
    "https://",
    "https://a.com/app",
    "https://a.com?x=1",
    "https://a.com#x",
    "https://usuario@a.com",
    "https://a.com:abc",
])
def test_origem_mal_formada_e_recusada(raw):
    with pytest.raises(ValueError, match=CORS_ENV_VAR):
        parse_allowed_origins(raw)


def test_valor_invalido_na_lista_derruba_a_lista_inteira():
    with pytest.raises(ValueError):
        parse_allowed_origins("https://ok.com,nao-e-origem")


def test_add_cors_le_a_variavel_de_ambiente(monkeypatch):
    monkeypatch.setenv(CORS_ENV_VAR, DASHBOARD)

    app = FastAPI()

    assert add_cors(app) == [DASHBOARD]


def test_add_cors_com_variavel_invalida_falha_na_inicializacao(monkeypatch):
    monkeypatch.setenv(CORS_ENV_VAR, "*")

    with pytest.raises(ValueError, match="curinga"):
        add_cors(FastAPI())


# Comportamento do middleware
def test_preflight_com_authorization_da_origem_https_do_dashboard():
    response = _preflight(_client(DASHBOARD), DASHBOARD)

    assert response.status_code == status.HTTP_200_OK
    assert response.headers["access-control-allow-origin"] == DASHBOARD
    assert response.headers["access-control-allow-credentials"] == "true"
    assert "authorization" in response.headers[
        "access-control-allow-headers"
    ].lower()
    assert "GET" in response.headers["access-control-allow-methods"]


def test_requisicao_da_origem_permitida_recebe_os_cabecalhos_cors():
    response = _client(DASHBOARD).get("/ping", headers={"Origin": DASHBOARD})

    assert response.status_code == status.HTTP_200_OK
    assert response.headers["access-control-allow-origin"] == DASHBOARD
    assert response.headers["access-control-allow-credentials"] == "true"
    assert "origin" in response.headers["vary"].lower()


@pytest.mark.parametrize("origin", [
    "https://evil.example",
    "http://dashboard.exemplo.com",          # outro esquema
    "https://dashboard.exemplo.com:8443",    # outra porta
    "https://app.dashboard.exemplo.com",     # subdomínio
    "https://exemplo.com",
    "null",
], ids=["outro-site", "http", "porta", "subdominio", "dominio-pai", "null"])
def test_origem_nao_listada_e_recusada(origin):
    client = _client(DASHBOARD)

    pre = _preflight(client, origin)
    actual = client.get("/ping", headers={"Origin": origin})

    assert pre.status_code == status.HTTP_400_BAD_REQUEST
    assert "access-control-allow-origin" not in pre.headers
    # Sem `allow-origin` o navegador bloqueia a resposta
    assert "access-control-allow-origin" not in actual.headers


def test_nunca_responde_com_curinga():
    client = _client(f"{DASHBOARD},http://localhost:5173")

    for origin in (DASHBOARD, "http://localhost:5173", "https://evil.example"):
        for response in (
            _preflight(client, origin),
            client.get("/ping", headers={"Origin": origin}),
        ):
            assert response.headers.get("access-control-allow-origin") != "*"


def test_varias_origens_sao_aceitas():
    client = _client(f"{DASHBOARD}, https://outro.exemplo.com")

    for origin in (DASHBOARD, "https://outro.exemplo.com"):
        response = _preflight(client, origin)

        assert response.status_code == status.HTTP_200_OK
        assert response.headers["access-control-allow-origin"] == origin


@pytest.mark.parametrize("origin", [
    "http://localhost:5173", "http://127.0.0.1:5173",
    "http://localhost:4173", "http://127.0.0.1:4173",
])
def test_sem_configuracao_o_desenvolvimento_local_funciona(origin):
    response = _preflight(_client(""), origin)

    assert response.status_code == status.HTTP_200_OK
    assert response.headers["access-control-allow-origin"] == origin


def test_sem_configuracao_a_origem_https_publica_e_recusada():
    assert _preflight(_client(""), DASHBOARD).status_code == 400


def test_requisicao_sem_origin_nao_recebe_cabecalhos_cors():
    response = _client(DASHBOARD).get("/ping")

    assert response.status_code == status.HTTP_200_OK
    assert "access-control-allow-origin" not in response.headers


# A API real
def _configured_origins(app) -> list[str]:
    (cors,) = [m for m in app.user_middleware if m.cls is CORSMiddleware]

    return cors.kwargs["allow_origins"]


def test_a_api_real_usa_origens_explicitas_e_recusa_as_demais(client):
    from app.main import app

    origins = _configured_origins(app)

    assert origins and "*" not in origins

    allowed = client.options(
        "/auth/me",
        headers={
            "Origin": origins[0],
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization",
        },
    )
    blocked = client.options(
        "/auth/me",
        headers={
            "Origin": "https://evil.example",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization",
        },
    )

    assert allowed.status_code == status.HTTP_200_OK
    assert allowed.headers["access-control-allow-origin"] == origins[0]
    assert blocked.status_code == status.HTTP_400_BAD_REQUEST

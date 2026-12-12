import re
from pathlib import Path

import pytest
import yaml

from app.cors import parse_allowed_origins
from app.utils import resolve_business_timezone

ROOT = Path(__file__).resolve().parent.parent
COMPOSE = yaml.safe_load((ROOT / "docker-compose.yml").read_text())
SERVICES = COMPOSE["services"]
ENV_EXAMPLE = (ROOT / ".env.example").read_text()

VAR = re.compile(r"\$\{([A-Z_][A-Z0-9_]*)([^}]*)\}")


def _env_example() -> dict[str, str]:
    values = {}

    for line in ENV_EXAMPLE.splitlines():
        line = line.strip()

        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip()

    return values


def _interpolations(node) -> list[tuple[str, str]]:
    if isinstance(node, str):
        return VAR.findall(node)

    if isinstance(node, dict):
        return [x for v in node.values() for x in _interpolations(v)]

    if isinstance(node, list):
        return [x for v in node for x in _interpolations(v)]

    return []


def test_compose_tem_banco_api_e_seed():
    assert {"db", "api", "seed"} <= set(SERVICES)
    assert SERVICES["db"]["image"].startswith("postgres:")


def test_jwt_fixa_e_obrigatoria_na_api():
    value = SERVICES["api"]["environment"]["JWT_SECRET_KEY"]

    # `${VAR:?mensagem}`: o compose se recusa a subir sem a variável
    assert re.fullmatch(r"\$\{JWT_SECRET_KEY:\?[^}]+\}", value)


def test_api_recebe_a_lista_de_origens_cors():
    value = SERVICES["api"]["environment"]["CORS_ALLOWED_ORIGINS"]

    assert "${CORS_ALLOWED_ORIGINS" in value
    assert "*" not in value


def test_nenhum_segredo_fixo_no_compose():
    env = {**SERVICES["api"]["environment"], **SERVICES["db"]["environment"]}

    for key in ("JWT_SECRET_KEY", "POSTGRES_PASSWORD", "DATABASE_URL"):
        assert env[key].startswith("${"), key


def test_banco_nao_fica_exposto_na_rede():
    ports = SERVICES["db"]["ports"]

    assert ports and all(p.startswith("127.0.0.1:") for p in ports)


def test_banco_mantem_os_dados_no_volume_nomeado():
    db = SERVICES["db"]
    volume = db["volumes"][0]
    name, path = volume.split(":", 1)

    assert name in COMPOSE["volumes"]
    assert db["environment"]["PGDATA"] == path


def test_healthcheck_do_banco_usa_as_variaveis_do_container():
    command = " ".join(SERVICES["db"]["healthcheck"]["test"])

    assert "pg_isready" in command
    assert "$${POSTGRES_USER}" in command
    assert "$${POSTGRES_DB}" in command


def test_api_tem_healthcheck_em_get_raiz():
    test = SERVICES["api"]["healthcheck"]["test"]

    assert any("127.0.0.1:8000/" in part for part in test)
    assert SERVICES["api"]["healthcheck"]["start_period"]


def test_ordem_de_inicializacao_banco_api_seed():
    assert SERVICES["api"]["depends_on"]["db"]["condition"] == (
        "service_healthy"
    )
    assert SERVICES["seed"]["depends_on"]["api"]["condition"] == (
        "service_healthy"
    )


def test_seed_roda_uma_vez_e_nao_reinicia():
    assert SERVICES["seed"]["restart"] == "no"
    assert SERVICES["seed"]["command"] == "python seed.py"


def test_toda_variavel_do_compose_esta_no_env_example():
    documented = set(_env_example())
    used = {name for name, _ in _interpolations(COMPOSE)}

    assert used - documented == set()


def test_env_example_traz_cors_vazio_ou_valido():
    value = _env_example()["CORS_ALLOWED_ORIGINS"]

    # Vazio (desenvolvimento) ou uma lista que a API aceita; nunca curinga
    assert parse_allowed_origins(value)
    assert "*" not in value


def test_env_example_nao_traz_segredo_jwt():
    assert _env_example()["JWT_SECRET_KEY"] == ""


def test_fuso_de_negocio_chega_a_api_e_o_exemplo_e_valido():
    value = SERVICES["api"]["environment"]["BUSINESS_TIMEZONE"]

    assert "${BUSINESS_TIMEZONE" in value
    assert resolve_business_timezone(_env_example()["BUSINESS_TIMEZONE"]).key

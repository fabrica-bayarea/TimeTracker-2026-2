"""
Origens permitidas pelo CORS

A API responde com credenciais (`allow_credentials=True`), então a lista de
origens precisa ser explícita: com um curinga (`*`), qualquer site abriria a
API a partir do navegador do usuário. A lista vem de CORS_ALLOWED_ORIGINS
(origens separadas por vírgula); vazia, vale só o desenvolvimento local
"""

from os import getenv
from urllib.parse import urlsplit

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

CORS_ENV_VAR = "CORS_ALLOWED_ORIGINS"

# Servidor de desenvolvimento do Vite (5173) e `vite preview` (4173), que é
# também onde a suíte E2E do Dashboard roda
DEFAULT_DEV_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
)

_DEFAULT_PORTS = {"http": 80, "https": 443}


def _normalize_origin(value: str) -> str:
    """
    Origem no formato que o navegador envia no cabeçalho `Origin`:
    `esquema://host[:porta]`, em minúsculas, sem barra final e sem porta padrão
    """
    if "*" in value:
        raise ValueError(
            f"{CORS_ENV_VAR} não aceita curinga ({value!r}): a API usa "
            "credenciais. Liste cada origem, como https://dashboard.exemplo.com"
        )

    parts = urlsplit(value)

    if parts.scheme.lower() not in _DEFAULT_PORTS or not parts.hostname:
        raise ValueError(
            f"{CORS_ENV_VAR} inválida: {value!r}. Use esquema://host[:porta], "
            "como https://dashboard.exemplo.com"
        )

    if (
        parts.path not in ("", "/")
        or parts.query
        or parts.fragment
        or parts.username is not None
        or parts.password is not None
    ):
        raise ValueError(
            f"{CORS_ENV_VAR} inválida: {value!r}. Origem não tem caminho, "
            "parâmetros nem credenciais."
        )

    try:
        port = parts.port
    except ValueError:
        raise ValueError(
            f"{CORS_ENV_VAR} inválida: {value!r} (porta inválida)."
        ) from None

    scheme = parts.scheme.lower()
    host = parts.hostname
    host = f"[{host}]" if ":" in host else host

    if port is None or port == _DEFAULT_PORTS[scheme]:
        return f"{scheme}://{host}"

    return f"{scheme}://{host}:{port}"


def parse_allowed_origins(raw: str | None) -> list[str]:
    """
    Lista de origens de `raw` (separadas por vírgula), sem repetições; vazia
    ou ausente devolve as origens de desenvolvimento local. ValueError se
    houver curinga ou origem inválida
    """
    items = [item.strip() for item in (raw or "").split(",") if item.strip()]

    if not items:
        return list(DEFAULT_DEV_ORIGINS)

    origins: list[str] = []

    for item in items:
        origin = _normalize_origin(item)

        if origin not in origins:
            origins.append(origin)

    return origins


def add_cors(app: FastAPI, raw: str | None = None) -> list[str]:
    """
    Habilita o CORS no `app` com as origens de `raw` (padrão: a variável de
    ambiente CORS_ALLOWED_ORIGINS) e devolve a lista em uso. O preflight com
    `Authorization` é aceito para essas origens; as demais são recusadas
    """
    origins = parse_allowed_origins(getenv(CORS_ENV_VAR) if raw is None else raw)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    return origins

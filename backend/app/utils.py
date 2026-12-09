from datetime import date, datetime, time, timedelta, timezone
from secrets import randbelow
from pathlib import Path
from os import getenv

from dotenv import load_dotenv
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

ROOT_DIR = Path(__file__).resolve().parent.parent

load_dotenv(ROOT_DIR / ".env")

ASSOCIATION_CODE_LENGTH = 6


def generate_association_code() -> str:
    """
    Código numérico aleatório de 6 dígitos (com zeros à esquerda), usando
    uma fonte criptograficamente segura. A unicidade é garantida por quem
    grava (índice único em `managers.association_code`)
    """
    code: int = randbelow(10 ** ASSOCIATION_CODE_LENGTH)

    return f"{code:0{ASSOCIATION_CODE_LENGTH}d}"


DEFAULT_BUSINESS_TIMEZONE = "America/Sao_Paulo"

# Diferença de relógio aceita entre o Agente e o servidor: um horário de
# captura até este tanto no futuro ainda é aceito
MAX_CLOCK_SKEW_SECONDS = 300


def resolve_business_timezone(name: str | None) -> ZoneInfo:
    """Fuso IANA de `name` (padrão: America/Sao_Paulo); ValueError se inválido"""
    name = (name or "").strip() or DEFAULT_BUSINESS_TIMEZONE

    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError) as error:
        raise ValueError(
            f"BUSINESS_TIMEZONE inválido: {name!r}. "
            "Use um nome IANA, como America/Sao_Paulo."
        ) from error


# Fuso em que o Dashboard conta o "dia" (início/fim do expediente). Pode ser
# trocado com a variável de ambiente BUSINESS_TIMEZONE
DASHBOARD_TZ = resolve_business_timezone(getenv("BUSINESS_TIMEZONE"))
DASHBOARD_TIMEZONE = DASHBOARD_TZ.key


def local_day_bounds_utc(
        day: date,
        tz: ZoneInfo | None = None,
) -> tuple[datetime, datetime]:
    """
    Intervalo [início, fim) do dia civil de `day` no fuso do Dashboard (ou em
    `tz`), convertido para UTC (como os `captured_at` são gravados)
    """
    tz = tz or DASHBOARD_TZ
    start = datetime.combine(day, time.min, tzinfo=tz)
    end = datetime.combine(day + timedelta(days=1), time.min, tzinfo=tz)

    return start.astimezone(timezone.utc), end.astimezone(timezone.utc)


# Células que as planilhas interpretam como fórmula (CSV Formula Injection)
CSV_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value):
    """
    Neutraliza texto que começa como fórmula prefixando `'`, que o Excel e o
    Sheets exibem como texto literal. Valores não textuais (números) passam
    intactos
    """
    if isinstance(value, str) and value.startswith(CSV_FORMULA_PREFIXES):
        return "'" + value

    return value


DEFAULT_IDLE_SECONDS = 300
MAX_IDLE_SECONDS = int(getenv("MAX_IDLE_SECONDS", DEFAULT_IDLE_SECONDS))

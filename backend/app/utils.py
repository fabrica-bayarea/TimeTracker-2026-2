from datetime import date, datetime, time, timedelta, timezone
from secrets import randbelow
from pathlib import Path
from os import getenv

from dotenv import load_dotenv
from zoneinfo import ZoneInfo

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


# Fuso em que o Dashboard conta o "dia" (início/fim do expediente)
DASHBOARD_TIMEZONE = "America/Sao_Paulo"
DASHBOARD_TZ = ZoneInfo(DASHBOARD_TIMEZONE)


def local_day_bounds_utc(day: date) -> tuple[datetime, datetime]:
    """
    Intervalo [início, fim) do dia civil de `day` no fuso do Dashboard,
    convertido para UTC (como os `captured_at` são gravados)
    """
    start = datetime.combine(day, time.min, tzinfo=DASHBOARD_TZ)
    end = datetime.combine(day + timedelta(days=1), time.min,
                           tzinfo=DASHBOARD_TZ)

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

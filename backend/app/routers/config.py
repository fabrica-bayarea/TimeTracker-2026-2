from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from .. import schemas, crud, security
from ..database import get_db

router = APIRouter(
    prefix="/config",
    tags=["Configurações"],
    responses={
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Token ausente, inválido ou expirado."
        }
    },
)


@router.get(
    "/",
    response_model=schemas.SystemSettingsOut,
    summary="Consulta as configurações do sistema",
    description=(
        "O agente desktop e o painel web consultam este endpoint para saber o "
        "intervalo de captura e o tempo de inatividade configurados. Aceita "
        "token JWT de gestor ou token do Agente."
    ),
)
def read_settings(
    _principal=Depends(security.get_current_manager_or_agent),
    db: Session = Depends(get_db),
):
    return crud.get_settings(db)


@router.put(
    "/",
    response_model=schemas.SystemSettingsOut,
    summary="Atualiza as configurações do sistema",
    description=(
        "O gestor altera o intervalo de captura e o tempo de inatividade "
        "via painel web. Exige token JWT de gestor."
    ),
)
def update_settings(
    update: schemas.SystemSettingsUpdate,
    _manager=Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    return crud.update_settings(db, update)

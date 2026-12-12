from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas, security
from ..database import get_db

router = APIRouter(
    prefix="/agents",
    tags=["Agentes"],
    responses={
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Token de gestor ausente, inválido ou expirado."
        }
    },
)


@router.get(
    "/status",
    response_model=schemas.AgentStatusResponse,
    summary="Status de conectividade dos agentes por máquina",
    description=(
        "Retorna o último instante de recebimento no servidor (`received_at`) "
        "e o estado de conectividade (`online`, `offline`, `unknown`) por "
        "colaborador e máquina da equipe do gestor autenticado, separado de "
        "inatividade de uso (`is_idle`)."
    ),
)
def agents_status(
    username: Optional[str] = Query(
        None, description="Filtrar por colaborador"
    ),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    return crud.get_agents_status(db, username, manager_id=manager.id)

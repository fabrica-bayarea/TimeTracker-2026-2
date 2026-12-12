import csv
import io
import uuid
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from fpdf import FPDF
from fpdf.enums import XPos, YPos

from .. import schemas, crud, models, security
from ..database import get_db
from ..utils import sanitize_csv_cell

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
    responses={
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Token de gestor ausente, inválido ou expirado."
        }
    },
)


def _pdf_line(pdf: FPDF, style: str, size: int, height: int, text: str):
    """
    Uma linha de texto. As fontes padrão do PDF só têm Latin-1: o que não
    couber (ex.: nomes em outros alfabetos) vira `?` em vez de derrubar a
    exportação com erro 500
    """
    safe = text.encode("latin-1", "replace").decode("latin-1")

    pdf.set_font("Helvetica", style, size)
    pdf.cell(0, height, safe, new_x=XPos.LMARGIN, new_y=YPos.NEXT)


@router.get(
    "/summary",
    response_model=schemas.DailySummaryResponse,
    summary="Sumário diário de produtividade",
    description=(
        "Retorna o total de horas trabalhadas e a distribuição por categoria "
        "para uma data informada, filtrado opcionalmente por colaborador. "
        "Considera somente a equipe do gestor autenticado."
    ),
)
def daily_summary(
    target_date: date = Query(..., alias="date",
                              description="Data no formato AAAA-MM-DD"),
    username: Optional[str] = Query(None,
                                    description="Filtrar por colaborador"),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    return crud.get_daily_summary(
        db, target_date, username, manager_id=manager.id
    )


@router.get(
    "/tasks-summary",
    response_model=schemas.TaskSummaryResponse,
    summary="Tempo registrado por task",
    description=(
        "Para o dia civil informado (fuso `America/Sao_Paulo`), soma o tempo "
        "registrado em cada task e lista os colaboradores que o registraram. "
        "A atividade sem task aparece em uma linha com `task_id` nulo "
        "(\"Sem Task / Atividades Gerais\"), omitida quando se filtra por "
        "`task_id`. Considera somente colaboradores e tasks do gestor "
        "autenticado; um `username` ou `task_id` que não seja do gestor "
        "resulta em lista vazia. A ordem é alfabética (sem ranking)."
    ),
)
def tasks_summary(
    target_date: date = Query(..., alias="date",
                              description="Data no formato AAAA-MM-DD"),
    username: Optional[str] = Query(None,
                                    description="Filtrar por colaborador"),
    task_id: Optional[uuid.UUID] = Query(None,
                                         description="Filtrar por task"),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    return crud.get_tasks_summary(
        db, target_date, username, task_id, manager_id=manager.id
    )


@router.get(
    "/attendance",
    response_model=schemas.AttendanceResponse,
    summary="Primeiro e último registro do dia por colaborador",
    description=(
        "Para o dia civil informado (fuso `America/Sao_Paulo`), devolve o "
        "primeiro e o último `captured_at` de cada colaborador da equipe do "
        "gestor autenticado. Quem não tem registro no dia aparece com os "
        "dois campos nulos. Os horários vêm no fuso do Dashboard."
    ),
)
def attendance(
    target_date: date = Query(..., alias="date",
                              description="Data no formato AAAA-MM-DD"),
    username: Optional[str] = Query(None,
                                    description="Filtrar por colaborador"),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    return crud.get_attendance(
        db, target_date, username, manager_id=manager.id
    )


@router.get(
    "/tasks/{task_id}/productivity",
    response_model=schemas.TaskProductivityResponse,
    summary="Tempo registrado e produtivo de uma task",
    description=(
        "Para o dia civil informado (fuso `America/Sao_Paulo`), retorna o "
        "tempo total registrado na task e o tempo produtivo (atividades com "
        "`scope == \"in_scope\"` e `is_idle == False`). Exige que a task "
        "pertença ao gestor autenticado."
    ),
    responses={
        status.HTTP_404_NOT_FOUND: {
            "description": "Task não encontrada para o gestor autenticado."
        }
    },
)
def task_productivity(
    task_id: uuid.UUID,
    target_date: date = Query(..., alias="date",
                              description="Data no formato AAAA-MM-DD"),
    username: Optional[str] = Query(None,
                                    description="Filtrar por colaborador"),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    result = crud.get_task_productivity(
        db, task_id, target_date, username, manager_id=manager.id
    )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task não encontrada.",
        )
    return result


@router.get(
    "/tasks/{task_id}/timeline",
    response_model=schemas.TaskTimelineResponse,
    summary="Linha do tempo cronológica de uma task",
    description=(
        "Para o dia civil informado (fuso `America/Sao_Paulo`), retorna os "
        "eventos de atividade vinculados à task em ordem cronológica "
        "crescente. Exige que a task pertença ao gestor autenticado."
    ),
    responses={
        status.HTTP_404_NOT_FOUND: {
            "description": "Task não encontrada para o gestor autenticado."
        }
    },
)
def task_timeline(
    task_id: uuid.UUID,
    target_date: date = Query(..., alias="date",
                              description="Data no formato AAAA-MM-DD"),
    username: Optional[str] = Query(None,
                                    description="Filtrar por colaborador"),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    result = crud.get_task_timeline(
        db, task_id, target_date, username, manager_id=manager.id
    )
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task não encontrada.",
        )
    return result


@router.get(
    "/export/csv",
    summary="Exporta o sumário diário em CSV",
    description=(
        "Exportação de dados em formato CSV. Textos que começariam "
        "uma fórmula em planilhas (`=`, `+`, `-`, `@`, tab ou CR) saem "
        "prefixados com `'`."
    ),
)
def export_csv(
    target_date: date = Query(..., alias="date"),
    username: Optional[str] = Query(None),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    summary = crud.get_daily_summary(
        db, target_date, username, manager_id=manager.id
    )

    buffer = io.StringIO()
    writer = csv.writer(buffer)

    writer.writerow(["username", "category", "total_seconds"])

    for user in summary.users:
        for cat in user.by_category:
            writer.writerow([
                sanitize_csv_cell(user.username),
                sanitize_csv_cell(cat.category),
                cat.total_seconds,
            ])
    buffer.seek(0)

    filename = f"relatorio_{target_date.isoformat()}.csv"

    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get(
    "/export/pdf",
    summary="Exporta o sumário diário em PDF",
    description=(
        "Exportação de dados em formato PDF: resumo diário do tempo "
        "registrado por colaborador e categoria (o mesmo conteúdo do CSV)."
    ),
)
def export_pdf(
    target_date: date = Query(..., alias="date"),
    username: Optional[str] = Query(None),
    manager: models.Manager = Depends(security.get_current_manager),
    db: Session = Depends(get_db),
):
    summary = crud.get_daily_summary(
        db, target_date, username, manager_id=manager.id
    )

    pdf = FPDF()

    pdf.add_page()
    _pdf_line(pdf, "B", 14, 10,
              f"Resumo diario por colaborador e categoria - {summary.date}")
    _pdf_line(pdf, "", 10, 6,
              "Tempo registrado no dia (horas), por colaborador e categoria.")
    pdf.set_font("Helvetica", "", 11)

    if not summary.users:
        pdf.ln(4)
        _pdf_line(pdf, "", 11, 7, "Nenhum registro para o dia informado.")

    for user in summary.users:
        pdf.ln(4)
        total_h = user.total_seconds / 3600

        _pdf_line(pdf, "B", 12, 8,
                  f"{user.username} - total do dia: {total_h:.2f}h")

        for cat in user.by_category:
            cat_h = cat.total_seconds / 3600
            _pdf_line(pdf, "", 11, 7, f"   {cat.category}: {cat_h:.2f}h")

    pdf_bytes = bytes(pdf.output())
    filename = f"relatorio_{target_date.isoformat()}.pdf"

    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )

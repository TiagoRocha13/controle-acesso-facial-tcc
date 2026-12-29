from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Visitante


router = APIRouter(
    prefix="/visitantes",
    tags=["Visitantes"]
)


# =========================================================
# SCHEMAS
# =========================================================

class VisitanteBase(BaseModel):
    nome: str = Field(..., min_length=3, max_length=150)

    documento: str = Field(..., min_length=3, max_length=30)
    tipo_documento: str = Field(..., min_length=2, max_length=30)

    tipo_visitante: str = Field(..., min_length=3, max_length=60)

    responsavel_nome: str = Field(..., min_length=2, max_length=150)
    responsavel_tipo: str | None = None
    setor: str | None = None

    motivo_visita: str | None = None

    entrada_permitida_de: datetime
    entrada_permitida_ate: datetime
    saida_permitida_ate: datetime

    observacao: str | None = None


class DecisaoVisitanteRequest(BaseModel):
    usuario_nome: str | None = "Administrador Geral"
    senha: str | None = None
    observacao: str | None = None


class ExclusaoVisitanteRequest(BaseModel):
    usuario_nome: str | None = "Administrador Geral"
    senha: str | None = None


# =========================================================
# FUNÇÕES AUXILIARES
# =========================================================

def validar_janela_visitante(dados: VisitanteBase):
    if dados.entrada_permitida_ate < dados.entrada_permitida_de:
        raise HTTPException(
            status_code=400,
            detail="O limite de entrada deve ser maior ou igual ao início da entrada."
        )

    if dados.saida_permitida_ate < dados.entrada_permitida_de:
        raise HTTPException(
            status_code=400,
            detail="O limite de saída deve ser maior que o início da entrada."
        )


def atualizar_status_automatico(visitante: Visitante):
    agora = datetime.now()

    if not visitante.ativo:
        return visitante

    if visitante.status == "Autorizado":
        if visitante.entrada_real is None and agora > visitante.entrada_permitida_ate:
            visitante.status = "Expirado"

    if visitante.status == "Entrada registrada":
        if visitante.saida_real is None and agora > visitante.saida_permitida_ate:
            visitante.status = "Atrasado"

    return visitante


def visitante_para_dict(visitante: Visitante):
    return {
        "id": visitante.id,
        "nome": visitante.nome,

        "documento": visitante.documento,
        "tipo_documento": visitante.tipo_documento,

        "tipo_visitante": visitante.tipo_visitante,

        "responsavel_nome": visitante.responsavel_nome,
        "responsavel_tipo": visitante.responsavel_tipo,
        "setor": visitante.setor,

        "motivo_visita": visitante.motivo_visita,

        "entrada_permitida_de": visitante.entrada_permitida_de.isoformat()
        if visitante.entrada_permitida_de else None,

        "entrada_permitida_ate": visitante.entrada_permitida_ate.isoformat()
        if visitante.entrada_permitida_ate else None,

        "saida_permitida_ate": visitante.saida_permitida_ate.isoformat()
        if visitante.saida_permitida_ate else None,

        "entrada_real": visitante.entrada_real.isoformat()
        if visitante.entrada_real else None,

        "saida_real": visitante.saida_real.isoformat()
        if visitante.saida_real else None,

        "status": visitante.status,

        "autorizado_por": visitante.autorizado_por,
        "autorizado_em": visitante.autorizado_em.isoformat()
        if visitante.autorizado_em else None,

        "negado_por": visitante.negado_por,
        "negado_em": visitante.negado_em.isoformat()
        if visitante.negado_em else None,

        "motivo_negacao": visitante.motivo_negacao,

        "observacao": visitante.observacao,

        "ativo": visitante.ativo,

        "criado_em": visitante.criado_em.isoformat()
        if visitante.criado_em else None,

        "atualizado_em": visitante.atualizado_em.isoformat()
        if visitante.atualizado_em else None,
    }


def buscar_visitante_ativo(db: Session, visitante_id: int):
    visitante = (
        db.query(Visitante)
        .filter(Visitante.id == visitante_id)
        .filter(Visitante.ativo == True)
        .first()
    )

    if not visitante:
        raise HTTPException(
            status_code=404,
            detail="Visitante não encontrado."
        )

    return visitante


# =========================================================
# LISTAR VISITANTES
# =========================================================

@router.get("/")
def listar_visitantes(db: Session = Depends(get_db)):
    visitantes = (
        db.query(Visitante)
        .filter(Visitante.ativo == True)
        .order_by(Visitante.criado_em.desc())
        .all()
    )

    houve_alteracao = False

    for visitante in visitantes:
        status_anterior = visitante.status
        atualizar_status_automatico(visitante)

        if visitante.status != status_anterior:
            houve_alteracao = True

    if houve_alteracao:
        db.commit()

    return [visitante_para_dict(visitante) for visitante in visitantes]


# =========================================================
# OBTER VISITANTE
# =========================================================

@router.get("/{visitante_id}")
def obter_visitante(
    visitante_id: int,
    db: Session = Depends(get_db)
):
    visitante = buscar_visitante_ativo(db, visitante_id)

    status_anterior = visitante.status
    atualizar_status_automatico(visitante)

    if visitante.status != status_anterior:
        db.commit()
        db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# CRIAR VISITANTE
# =========================================================

@router.post("/")
def criar_visitante(
    dados: VisitanteBase,
    db: Session = Depends(get_db)
):
    validar_janela_visitante(dados)

    visitante = Visitante(
        nome=dados.nome.strip(),

        documento=dados.documento.strip(),
        tipo_documento=dados.tipo_documento.strip().upper(),

        tipo_visitante=dados.tipo_visitante.strip(),

        responsavel_nome=dados.responsavel_nome.strip(),
        responsavel_tipo=dados.responsavel_tipo.strip()
        if dados.responsavel_tipo else None,
        setor=dados.setor.strip() if dados.setor else None,

        motivo_visita=dados.motivo_visita.strip()
        if dados.motivo_visita else None,

        entrada_permitida_de=dados.entrada_permitida_de,
        entrada_permitida_ate=dados.entrada_permitida_ate,
        saida_permitida_ate=dados.saida_permitida_ate,

        status="Aguardando",

        observacao=dados.observacao.strip()
        if dados.observacao else None,

        ativo=True,
    )

    db.add(visitante)
    db.commit()
    db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# ATUALIZAR VISITANTE
# =========================================================

@router.put("/{visitante_id}")
def atualizar_visitante(
    visitante_id: int,
    dados: VisitanteBase,
    db: Session = Depends(get_db)
):
    validar_janela_visitante(dados)

    visitante = buscar_visitante_ativo(db, visitante_id)

    if visitante.status in ["Entrada registrada", "Saida registrada"]:
        raise HTTPException(
            status_code=400,
            detail="Não é possível editar um visitante que já teve entrada ou saída registrada."
        )

    visitante.nome = dados.nome.strip()

    visitante.documento = dados.documento.strip()
    visitante.tipo_documento = dados.tipo_documento.strip().upper()

    visitante.tipo_visitante = dados.tipo_visitante.strip()

    visitante.responsavel_nome = dados.responsavel_nome.strip()
    visitante.responsavel_tipo = (
        dados.responsavel_tipo.strip()
        if dados.responsavel_tipo else None
    )
    visitante.setor = dados.setor.strip() if dados.setor else None

    visitante.motivo_visita = (
        dados.motivo_visita.strip()
        if dados.motivo_visita else None
    )

    visitante.entrada_permitida_de = dados.entrada_permitida_de
    visitante.entrada_permitida_ate = dados.entrada_permitida_ate
    visitante.saida_permitida_ate = dados.saida_permitida_ate

    visitante.observacao = (
        dados.observacao.strip()
        if dados.observacao else None
    )

    visitante.atualizado_em = datetime.now()

    db.commit()
    db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# AUTORIZAR VISITANTE
# =========================================================

@router.patch("/{visitante_id}/autorizar")
def autorizar_visitante(
    visitante_id: int,
    dados: DecisaoVisitanteRequest,
    db: Session = Depends(get_db)
):
    visitante = buscar_visitante_ativo(db, visitante_id)

    if not dados.senha:
        raise HTTPException(
            status_code=400,
            detail="Informe a senha para confirmar a autorização."
        )

    if visitante.status in ["Entrada registrada", "Saida registrada"]:
        raise HTTPException(
            status_code=400,
            detail="Este visitante já possui movimentação registrada."
        )

    visitante.status = "Autorizado"
    visitante.autorizado_por = dados.usuario_nome or "Administrador Geral"
    visitante.autorizado_em = datetime.now()

    visitante.negado_por = None
    visitante.negado_em = None
    visitante.motivo_negacao = None

    visitante.observacao = dados.observacao or visitante.observacao
    visitante.atualizado_em = datetime.now()

    db.commit()
    db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# NEGAR VISITANTE
# =========================================================

@router.patch("/{visitante_id}/negar")
def negar_visitante(
    visitante_id: int,
    dados: DecisaoVisitanteRequest,
    db: Session = Depends(get_db)
):
    visitante = buscar_visitante_ativo(db, visitante_id)

    if not dados.senha:
        raise HTTPException(
            status_code=400,
            detail="Informe a senha para confirmar a recusa."
        )

    if not dados.observacao or not dados.observacao.strip():
        raise HTTPException(
            status_code=400,
            detail="Informe o motivo da recusa."
        )

    if visitante.status in ["Entrada registrada", "Saida registrada"]:
        raise HTTPException(
            status_code=400,
            detail="Este visitante já possui movimentação registrada."
        )

    visitante.status = "Negado"
    visitante.negado_por = dados.usuario_nome or "Administrador Geral"
    visitante.negado_em = datetime.now()
    visitante.motivo_negacao = dados.observacao.strip()

    visitante.autorizado_por = None
    visitante.autorizado_em = None

    visitante.atualizado_em = datetime.now()

    db.commit()
    db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# REGISTRAR ENTRADA
# =========================================================

@router.patch("/{visitante_id}/entrada")
def registrar_entrada_visitante(
    visitante_id: int,
    db: Session = Depends(get_db)
):
    visitante = buscar_visitante_ativo(db, visitante_id)
    agora = datetime.now()

    atualizar_status_automatico(visitante)

    if visitante.status != "Autorizado":
        raise HTTPException(
            status_code=400,
            detail="A entrada só pode ser registrada para visitante autorizado."
        )

    if agora < visitante.entrada_permitida_de:
        raise HTTPException(
            status_code=400,
            detail="A entrada ainda não está dentro do horário permitido."
        )

    if agora > visitante.entrada_permitida_ate:
        visitante.status = "Expirado"
        visitante.atualizado_em = agora
        db.commit()

        raise HTTPException(
            status_code=400,
            detail="O limite de entrada deste visitante já expirou."
        )

    visitante.entrada_real = agora
    visitante.status = "Entrada registrada"
    visitante.atualizado_em = agora

    db.commit()
    db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# REGISTRAR SAÍDA
# =========================================================

@router.patch("/{visitante_id}/saida")
def registrar_saida_visitante(
    visitante_id: int,
    db: Session = Depends(get_db)
):
    visitante = buscar_visitante_ativo(db, visitante_id)
    agora = datetime.now()

    if visitante.status not in ["Entrada registrada", "Atrasado"]:
        raise HTTPException(
            status_code=400,
            detail="A saída só pode ser registrada após a entrada."
        )

    visitante.saida_real = agora
    visitante.status = "Saida registrada"
    visitante.atualizado_em = agora

    db.commit()
    db.refresh(visitante)

    return visitante_para_dict(visitante)


# =========================================================
# EXCLUIR VISITANTE
# Exclusão lógica.
# =========================================================

@router.delete("/{visitante_id}")
def excluir_visitante(
    visitante_id: int,
    dados: ExclusaoVisitanteRequest,
    db: Session = Depends(get_db)
):
    visitante = buscar_visitante_ativo(db, visitante_id)

    if not dados.senha:
        raise HTTPException(
            status_code=400,
            detail="Informe a senha para confirmar a exclusão."
        )

    if visitante.status == "Entrada registrada":
        raise HTTPException(
            status_code=400,
            detail="Não é possível excluir visitante que está dentro da unidade."
        )

    visitante.ativo = False
    visitante.status = "Cancelado"
    visitante.atualizado_em = datetime.now()

    db.commit()

    return {
        "message": "Visitante removido com sucesso.",
        "id": visitante_id,
    }
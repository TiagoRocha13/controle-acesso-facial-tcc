from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Pessoa,
    LogAcesso,
    EmbeddingFacial,
    UsuarioSistema,
    Visitante,
)


router = APIRouter(
    prefix="/relatorios",
    tags=["Relatórios"]
)


def formatar_data_hora(valor):
    if not valor:
        return None

    return valor.isoformat()


@router.get("/resumo")
def obter_resumo_relatorios(db: Session = Depends(get_db)):
    data_inicio = datetime.now() - timedelta(days=1)

    acessos_liberados = (
        db.query(func.count(LogAcesso.id))
        .filter(LogAcesso.resultado == "Liberado")
        .filter(LogAcesso.criado_em >= data_inicio)
        .scalar()
    )

    acessos_negados = (
        db.query(func.count(LogAcesso.id))
        .filter(LogAcesso.resultado == "Negado")
        .filter(LogAcesso.criado_em >= data_inicio)
        .scalar()
    )

    erros_leitura = (
        db.query(func.count(LogAcesso.id))
        .filter(LogAcesso.resultado == "Erro")
        .filter(LogAcesso.criado_em >= data_inicio)
        .scalar()
    )

    nao_identificados = (
        db.query(func.count(LogAcesso.id))
        .filter(LogAcesso.pessoa_id.is_(None))
        .filter(LogAcesso.resultado == "Negado")
        .filter(LogAcesso.criado_em >= data_inicio)
        .scalar()
    )

    pessoas_cadastradas = (
        db.query(func.count(Pessoa.id))
        .filter(Pessoa.ativo == True)
        .scalar()
    )

    biometria_cadastrada = (
        db.query(func.count(Pessoa.id))
        .filter(Pessoa.ativo == True)
        .filter(Pessoa.biometria == "Cadastrada")
        .scalar()
    )

    embeddings_ativos = (
        db.query(func.count(EmbeddingFacial.id))
        .filter(EmbeddingFacial.ativo == True)
        .scalar()
    )

    visitantes_ativos = (
        db.query(func.count(Visitante.id))
        .filter(Visitante.ativo == True)
        .scalar()
    )

    usuarios_ativos = (
        db.query(func.count(UsuarioSistema.id))
        .filter(UsuarioSistema.ativo == True)
        .scalar()
    )

    registros_recentes = (
        db.query(LogAcesso)
        .filter(LogAcesso.criado_em >= data_inicio)
        .order_by(LogAcesso.criado_em.desc())
        .all()
    )

    registros = []

    for log in registros_recentes:
        registros.append({
            "id": log.id,
            "pessoa_id": log.pessoa_id,
            "nome": log.nome_detectado or "Pessoa não identificada",
            "tipo": log.tipo_vinculo or "-",
            "resultado": log.resultado or "-",
            "distancia": float(log.distancia) if log.distancia is not None else None,
            "dispositivo": log.dispositivo or "-",
            "observacao": log.observacao or "-",
            "data": log.criado_em.strftime("%d/%m/%Y") if log.criado_em else "-",
            "horario": log.criado_em.strftime("%H:%M:%S") if log.criado_em else "-",
            "criado_em": formatar_data_hora(log.criado_em),
        })

    return {
        "resumo": {
            "acessos_liberados": acessos_liberados or 0,
            "acessos_negados": acessos_negados or 0,
            "nao_identificados": nao_identificados or 0,
            "erros_leitura": erros_leitura or 0,
            "pessoas_cadastradas": pessoas_cadastradas or 0,
            "biometria_cadastrada": biometria_cadastrada or 0,
            "embeddings_ativos": embeddings_ativos or 0,
            "visitantes": visitantes_ativos or 0,
            "usuarios_sistema": usuarios_ativos or 0,
        },
        "registros": registros,
    }


@router.get("/usuarios-sistema")
def listar_usuarios_sistema_relatorio(db: Session = Depends(get_db)):
    usuarios = (
        db.query(UsuarioSistema)
        .order_by(UsuarioSistema.criado_em.desc())
        .all()
    )

    return {
        "usuarios": [
            {
                "id": usuario.id,
                "nome": usuario.nome,
                "email": usuario.email,
                "perfil_acesso": usuario.perfil_acesso,
                "nivel_acesso": usuario.nivel_acesso,
                "ativo": usuario.ativo,
                "primeiro_acesso": usuario.primeiro_acesso,
                "criado_em": formatar_data_hora(usuario.criado_em),
                "atualizado_em": formatar_data_hora(usuario.atualizado_em),
            }
            for usuario in usuarios
        ]
    }


@router.get("/pessoas-autorizadas")
def listar_pessoas_autorizadas_relatorio(db: Session = Depends(get_db)):
    pessoas = (
        db.query(Pessoa)
        .filter(Pessoa.ativo == True)
        .order_by(Pessoa.criado_em.desc())
        .all()
    )

    return {
        "pessoas": [
            {
                "id": pessoa.id,
                "tipo_vinculo": pessoa.tipo_vinculo,
                "vinculo_id": pessoa.vinculo_id,
                "nome": pessoa.nome,
                "ra": pessoa.ra,
                "cpf": pessoa.cpf,
                "unidade": pessoa.unidade,
                "acesso": pessoa.acesso,
                "biometria": pessoa.biometria,
                "ativo": pessoa.ativo,
                "criado_em": formatar_data_hora(pessoa.criado_em),
                "atualizado_em": formatar_data_hora(pessoa.atualizado_em),
            }
            for pessoa in pessoas
        ]
    }


@router.get("/visitantes")
def listar_visitantes_relatorio(db: Session = Depends(get_db)):
    visitantes = (
        db.query(Visitante)
        .filter(Visitante.ativo == True)
        .order_by(Visitante.criado_em.desc())
        .all()
    )

    return {
        "visitantes": [
            {
                "id": visitante.id,
                "nome": visitante.nome,
                "documento": visitante.documento,
                "tipo_documento": visitante.tipo_documento,
                "tipo_visitante": visitante.tipo_visitante,
                "responsavel_nome": visitante.responsavel_nome,
                "responsavel_tipo": visitante.responsavel_tipo,
                "setor": visitante.setor,
                "motivo_visita": visitante.motivo_visita,
                "entrada_permitida_de": formatar_data_hora(
                    visitante.entrada_permitida_de
                ),
                "entrada_permitida_ate": formatar_data_hora(
                    visitante.entrada_permitida_ate
                ),
                "saida_permitida_ate": formatar_data_hora(
                    visitante.saida_permitida_ate
                ),
                "entrada_real": formatar_data_hora(visitante.entrada_real),
                "saida_real": formatar_data_hora(visitante.saida_real),
                "status": visitante.status,
                "autorizado_por": visitante.autorizado_por,
                "autorizado_em": formatar_data_hora(visitante.autorizado_em),
                "negado_por": visitante.negado_por,
                "negado_em": formatar_data_hora(visitante.negado_em),
                "motivo_negacao": visitante.motivo_negacao,
                "observacao": visitante.observacao,
                "ativo": visitante.ativo,
                "criado_em": formatar_data_hora(visitante.criado_em),
                "atualizado_em": formatar_data_hora(visitante.atualizado_em),
            }
            for visitante in visitantes
        ]
    }
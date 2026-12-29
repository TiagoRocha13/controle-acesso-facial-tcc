from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Funcionario, Matriculado, Professor
from app.schemas import VinculoResponse

router = APIRouter(prefix="/vinculos", tags=["Vínculos institucionais"])


def somente_numeros(valor: str) -> str:
    return "".join(
        caractere for caractere in str(valor or "") if caractere.isdigit()
    )


def montar_resposta_aluno(aluno: Matriculado) -> VinculoResponse:
    return VinculoResponse(
        id=aluno.id,
        tipo="Aluno",
        nome=aluno.nome,
        ra=aluno.ra,
        cpf=aluno.cpf,
        curso=aluno.curso,
        periodo=aluno.periodo,
        area=None,
        setor=None,
        cargo=None,
        unidade=aluno.unidade,
        ativo=aluno.ativo,
    )


def montar_resposta_professor(professor: Professor) -> VinculoResponse:
    return VinculoResponse(
        id=professor.id,
        tipo="Professor",
        nome=professor.nome,
        ra=professor.ra,
        cpf=professor.cpf,
        curso=None,
        periodo=None,
        area=professor.area,
        setor=None,
        cargo=None,
        unidade=professor.unidade,
        ativo=professor.ativo,
    )


def montar_resposta_funcionario(funcionario: Funcionario) -> VinculoResponse:
    return VinculoResponse(
        id=funcionario.id,
        tipo="Funcionário",
        nome=funcionario.nome,
        ra=None,
        cpf=funcionario.cpf,
        curso=None,
        periodo=None,
        area=None,
        setor=funcionario.setor,
        cargo=funcionario.cargo,
        unidade=funcionario.unidade,
        ativo=funcionario.ativo,
    )


@router.get("/", response_model=list[VinculoResponse])
def buscar_vinculos(
    tipo: str = Query(...),
    busca: str = Query(...),
    db: Session = Depends(get_db),
):
    busca_limpa = busca.strip()

    if not busca_limpa:
        return []

    busca_numerica = somente_numeros(busca_limpa)
    busca_eh_numerica = busca_limpa.isdigit()

    termo_texto = f"{busca_limpa}%"
    termo_numero = f"{busca_numerica}%"

    if tipo == "Aluno":
        query = db.query(Matriculado).filter(Matriculado.ativo == True)

        if busca_eh_numerica:
            query = query.filter(
                or_(
                    Matriculado.ra.ilike(termo_numero),
                    Matriculado.cpf.ilike(termo_numero),
                )
            )
        else:
            query = query.filter(Matriculado.nome.ilike(termo_texto))

        alunos = query.order_by(Matriculado.nome.asc()).limit(20).all()
        return [montar_resposta_aluno(aluno) for aluno in alunos]

    if tipo == "Professor":
        query = db.query(Professor).filter(Professor.ativo == True)

        if busca_eh_numerica:
            query = query.filter(
                or_(
                    Professor.ra.ilike(termo_numero),
                    Professor.cpf.ilike(termo_numero),
                )
            )
        else:
            query = query.filter(Professor.nome.ilike(termo_texto))

        professores = query.order_by(Professor.nome.asc()).limit(20).all()
        return [montar_resposta_professor(professor) for professor in professores]

    if tipo == "Funcionário":
        query = db.query(Funcionario).filter(Funcionario.ativo == True)

        if busca_eh_numerica:
            query = query.filter(Funcionario.cpf.ilike(termo_numero))
        else:
            query = query.filter(Funcionario.nome.ilike(termo_texto))

        funcionarios = query.order_by(Funcionario.nome.asc()).limit(20).all()
        return [montar_resposta_funcionario(funcionario) for funcionario in funcionarios]

    return []
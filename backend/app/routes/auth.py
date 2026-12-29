from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import UsuarioSistema
from app.schemas import LoginRequest, RegistroRequest
from app.security import gerar_hash_senha, verificar_senha

router = APIRouter()


def obter_rota_por_nivel(nivel_acesso: int) -> str:
    if nivel_acesso == 1:
        return "/gerenciamento"

    if nivel_acesso == 2:
        return "/secretaria"

    if nivel_acesso == 3:
        return "/portaria"

    return "/gerenciamento"


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    email_normalizado = data.email.lower().strip()

    usuario = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.email == email_normalizado)
        .first()
    )

    if not usuario:
        raise HTTPException(
            status_code=404,
            detail="Usuário não encontrado"
        )

    if not usuario.ativo:
        raise HTTPException(
            status_code=403,
            detail="Usuário inativo"
        )

    if not usuario.senha_hash:
        raise HTTPException(
            status_code=401,
            detail="Senha ainda não definida"
        )

    senha_valida = verificar_senha(data.senha, usuario.senha_hash)

    if not senha_valida:
        raise HTTPException(
            status_code=401,
            detail="Senha inválida"
        )

    return {
        "message": "Login realizado com sucesso",
        "email": usuario.email,
        "nome": usuario.nome,
        "nivel_acesso": usuario.nivel_acesso,
        "perfil_acesso": usuario.perfil_acesso,
        "primeiro_acesso": usuario.primeiro_acesso,
        "rota_redirecionamento": obter_rota_por_nivel(usuario.nivel_acesso),
    }


@router.post("/registro")
def definir_senha_primeiro_acesso(
    data: RegistroRequest,
    db: Session = Depends(get_db)
):
    email_normalizado = data.email.lower().strip()

    usuario = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.email == email_normalizado)
        .first()
    )

    if not usuario:
        raise HTTPException(
            status_code=404,
            detail="Usuário não encontrado"
        )

    if not usuario.ativo:
        raise HTTPException(
            status_code=403,
            detail="Usuário inativo"
        )

    if not usuario.primeiro_acesso:
        raise HTTPException(
            status_code=400,
            detail="Este usuário já concluiu o primeiro acesso"
        )

    usuario.senha_hash = gerar_hash_senha(data.senha)
    usuario.senha_provisoria = None
    usuario.primeiro_acesso = False
    usuario.token_ativacao = None
    usuario.token_expiracao = None

    db.commit()
    db.refresh(usuario)

    return {
        "message": "Senha definida com sucesso",
        "email": usuario.email,
        "nome": usuario.nome,
        "nivel_acesso": usuario.nivel_acesso,
        "perfil_acesso": usuario.perfil_acesso,
        "primeiro_acesso": usuario.primeiro_acesso,
        "rota_redirecionamento": obter_rota_por_nivel(usuario.nivel_acesso),
    }
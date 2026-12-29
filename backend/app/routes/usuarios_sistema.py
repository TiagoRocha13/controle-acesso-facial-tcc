from datetime import datetime, timedelta
import secrets
import string

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import UsuarioSistema
from app.schemas import (
    UsuarioSistemaCreate,
    UsuarioSistemaUpdate,
    UsuarioSistemaResponse,
)
from app.security import gerar_hash_senha, verificar_senha


router = APIRouter(
    prefix="/usuarios-sistema",
    tags=["Usuários do Sistema"]
)


# =========================================================
# SENHA PROVISÓRIA
# =========================================================

def gerar_senha_provisoria(tamanho: int = 10) -> str:
    letras_maiusculas = string.ascii_uppercase
    letras_minusculas = string.ascii_lowercase
    numeros = string.digits
    especiais = "@#$%&*"

    senha = [
        secrets.choice(letras_maiusculas),
        secrets.choice(letras_minusculas),
        secrets.choice(numeros),
        secrets.choice(especiais),
    ]

    caracteres = letras_maiusculas + letras_minusculas + numeros + especiais

    while len(senha) < tamanho:
        senha.append(secrets.choice(caracteres))

    secrets.SystemRandom().shuffle(senha)

    return "CPS-" + "".join(senha)


# =========================================================
# VALIDAÇÃO DO ADMINISTRADOR
# =========================================================

def validar_senha_admin(
    email_admin: str | None,
    senha_admin: str | None,
    db: Session
) -> UsuarioSistema:
    if not email_admin or not senha_admin:
        raise HTTPException(
            status_code=401,
            detail="Informe a senha do administrador."
        )

    email_admin_normalizado = email_admin.lower().strip()

    admin = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.email == email_admin_normalizado)
        .filter(UsuarioSistema.ativo == True)
        .filter(UsuarioSistema.perfil_acesso == "ADMINISTRADOR_GERAL")
        .first()
    )

    if not admin:
        raise HTTPException(
            status_code=401,
            detail="Administrador não encontrado."
        )

    if not admin.senha_hash:
        raise HTTPException(
            status_code=401,
            detail="Administrador sem senha cadastrada."
        )

    senha_valida = verificar_senha(senha_admin, admin.senha_hash)

    if not senha_valida:
        raise HTTPException(
            status_code=401,
            detail="Senha do administrador incorreta."
        )

    return admin


# =========================================================
# LISTAR USUÁRIOS
# =========================================================

@router.get("/", response_model=list[UsuarioSistemaResponse])
def listar_usuarios_sistema(db: Session = Depends(get_db)):
    usuarios = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.ativo == True)
        .order_by(UsuarioSistema.id.desc())
        .all()
    )

    return usuarios


# =========================================================
# CRIAR USUÁRIO
# =========================================================

@router.post("/", response_model=UsuarioSistemaResponse, status_code=201)
def criar_usuario_sistema(
    dados: UsuarioSistemaCreate,
    db: Session = Depends(get_db)
):
    validar_senha_admin(
        email_admin=dados.email_admin,
        senha_admin=dados.senha_admin,
        db=db,
    )

    email_normalizado = dados.email.lower().strip()

    usuario_existente = (
        db.query(UsuarioSistema)
        .filter(
            UsuarioSistema.email == email_normalizado,
            UsuarioSistema.ativo == True
        )
        .first()
    )

    if usuario_existente:
        raise HTTPException(
            status_code=400,
            detail="Já existe um usuário ativo cadastrado com este e-mail"
        )

    senha_provisoria = gerar_senha_provisoria()

    token_ativacao = secrets.token_urlsafe(32)
    token_expiracao = datetime.now() + timedelta(hours=24)

    novo_usuario = UsuarioSistema(
        nome=dados.nome.strip(),
        email=email_normalizado,
        perfil_acesso=dados.perfil_acesso,
        nivel_acesso=dados.nivel_acesso,
        ativo=True,
        primeiro_acesso=True,
        senha_hash=gerar_hash_senha(senha_provisoria),
        senha_provisoria=senha_provisoria,
        token_ativacao=token_ativacao,
        token_expiracao=token_expiracao,
    )

    db.add(novo_usuario)
    db.commit()
    db.refresh(novo_usuario)

    return novo_usuario


# =========================================================
# ATUALIZAR / REMOVER USUÁRIO
# =========================================================

@router.put("/{usuario_id}", response_model=UsuarioSistemaResponse)
def atualizar_usuario_sistema(
    usuario_id: int,
    dados: UsuarioSistemaUpdate,
    db: Session = Depends(get_db)
):
    usuario = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.id == usuario_id)
        .first()
    )

    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    dados_atualizados = dados.model_dump(exclude_unset=True)

    removendo_usuario = dados_atualizados.get("ativo") is False

    if removendo_usuario:
        admin = validar_senha_admin(
            email_admin=dados_atualizados.get("email_admin"),
            senha_admin=dados_atualizados.get("senha_admin"),
            db=db,
        )

        if admin.id == usuario.id:
            raise HTTPException(
                status_code=400,
                detail="Você não pode remover o próprio usuário logado."
            )

    dados_atualizados.pop("senha_admin", None)
    dados_atualizados.pop("email_admin", None)
    dados_atualizados.pop("senha_provisoria", None)
    dados_atualizados.pop("senha_hash", None)

    if "nome" in dados_atualizados and dados_atualizados["nome"]:
        dados_atualizados["nome"] = dados_atualizados["nome"].strip()

    if "email" in dados_atualizados and dados_atualizados["email"]:
        email_normalizado = dados_atualizados["email"].lower().strip()

        email_existente = (
            db.query(UsuarioSistema)
            .filter(
                UsuarioSistema.email == email_normalizado,
                UsuarioSistema.id != usuario_id,
                UsuarioSistema.ativo == True
            )
            .first()
        )

        if email_existente:
            raise HTTPException(
                status_code=400,
                detail="Já existe outro usuário ativo com este e-mail"
            )

        dados_atualizados["email"] = email_normalizado

    campos_permitidos = {
        "nome",
        "email",
        "perfil_acesso",
        "nivel_acesso",
        "ativo",
    }

    for campo, valor in dados_atualizados.items():
        if campo in campos_permitidos:
            setattr(usuario, campo, valor)

    db.commit()
    db.refresh(usuario)

    return usuario


# =========================================================
# ALTERAR STATUS
# =========================================================

@router.patch("/{usuario_id}/status", response_model=UsuarioSistemaResponse)
def alterar_status_usuario_sistema(
    usuario_id: int,
    db: Session = Depends(get_db)
):
    usuario = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.id == usuario_id)
        .first()
    )

    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    usuario.ativo = not usuario.ativo

    db.commit()
    db.refresh(usuario)

    return usuario
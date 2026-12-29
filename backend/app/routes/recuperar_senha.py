from datetime import datetime, timedelta
import random

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Admin
from ..schemas import (
    RecuperarSenhaRequest,
    ValidarCodigoRequest,
    RedefinirSenhaRequest,
)

router = APIRouter()


def gerar_codigo():
    return str(random.randint(100000, 999999))


@router.post("/recuperar-senha")
def recuperar_senha(data: RecuperarSenhaRequest, db: Session = Depends(get_db)):
    email = data.email.strip().lower()

    admin = db.query(Admin).filter(Admin.email == email).first()

    if not admin:
        raise HTTPException(status_code=404, detail="Email não cadastrado")

    codigo = gerar_codigo()
    expiracao = datetime.now() + timedelta(minutes=10)

    admin.token_recuperacao = codigo
    admin.token_expiracao = expiracao

    db.commit()

    return {
        "message": "Código de recuperação gerado com sucesso",
        "email": admin.email,
        "codigo_teste": codigo
    }


@router.post("/validar-codigo-recuperacao")
def validar_codigo(data: ValidarCodigoRequest, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    codigo = data.codigo.strip()

    admin = db.query(Admin).filter(Admin.email == email).first()

    if not admin:
        raise HTTPException(status_code=404, detail="Email não cadastrado")

    if not admin.token_recuperacao or not admin.token_expiracao:
        raise HTTPException(status_code=400, detail="Nenhum código foi solicitado")

    if datetime.now() > admin.token_expiracao:
        raise HTTPException(status_code=400, detail="Código expirado")

    if admin.token_recuperacao != codigo:
        raise HTTPException(status_code=400, detail="Código inválido")

    return {
        "message": "Código validado com sucesso",
        "email": admin.email
    }


@router.post("/redefinir-senha")
def redefinir_senha(data: RedefinirSenhaRequest, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    codigo = data.codigo.strip()
    nova_senha = data.nova_senha.strip()

    admin = db.query(Admin).filter(Admin.email == email).first()

    if not admin:
        raise HTTPException(status_code=404, detail="Email não cadastrado")

    if not admin.token_recuperacao or not admin.token_expiracao:
        raise HTTPException(status_code=400, detail="Nenhum código foi solicitado")

    if datetime.now() > admin.token_expiracao:
        raise HTTPException(status_code=400, detail="Código expirado")

    if admin.token_recuperacao != codigo:
        raise HTTPException(status_code=400, detail="Código inválido")

    if len(nova_senha) < 6:
        raise HTTPException(
            status_code=400,
            detail="A nova senha deve conter pelo menos 6 caracteres"
        )

    admin.senha_hash = nova_senha
    admin.token_recuperacao = None
    admin.token_expiracao = None

    db.commit()

    return {
        "message": "Senha redefinida com sucesso"
    }
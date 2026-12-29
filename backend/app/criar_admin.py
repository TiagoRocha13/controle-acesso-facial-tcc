"""Cria o primeiro administrador de uma instalação local."""
from getpass import getpass

from .database import SessionLocal
from .models import UsuarioSistema
from .security import gerar_hash_senha


def main():
    with SessionLocal() as db:
        if db.query(UsuarioSistema).first() is not None:
            raise SystemExit("Já há usuários no banco. Use o painel administrativo.")
        email = input("E-mail do administrador: ").strip().lower()
        if not email_valido(email):
            raise SystemExit("E-mail inválido.")
        senha = getpass("Senha local (mínimo de 12 caracteres): ")
        if len(senha) < 12 or senha != getpass("Confirme a senha: "):
            raise SystemExit("Senha curta ou confirmação diferente.")
        db.add(UsuarioSistema(
            nome="Administrador local", email=email, ativo=True,
            nivel_acesso=1, perfil_acesso="ADMINISTRADOR_GERAL",
            primeiro_acesso=False, senha_hash=gerar_hash_senha(senha),
        ))
        db.commit()
        print("Administrador criado.")


def email_valido(email):
    local, _, dominio = email.partition("@")
    return local and "." in dominio and "@" not in dominio and " " not in email


if __name__ == "__main__":
    main()

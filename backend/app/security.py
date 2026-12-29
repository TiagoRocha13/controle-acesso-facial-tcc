import base64
import hashlib
import secrets


ITERACOES = 120_000


def gerar_hash_senha(senha: str) -> str:
    salt = secrets.token_bytes(16)

    hash_bytes = hashlib.pbkdf2_hmac(
        "sha256",
        senha.encode("utf-8"),
        salt,
        ITERACOES
    )

    salt_b64 = base64.urlsafe_b64encode(salt).decode("utf-8")
    hash_b64 = base64.urlsafe_b64encode(hash_bytes).decode("utf-8")

    return f"pbkdf2_sha256${ITERACOES}${salt_b64}${hash_b64}"


def verificar_senha(senha: str, senha_hash: str) -> bool:
    try:
        algoritmo, iteracoes, salt_b64, hash_b64 = senha_hash.split("$")

        if algoritmo != "pbkdf2_sha256":
            return False

        salt = base64.urlsafe_b64decode(salt_b64.encode("utf-8"))
        hash_salvo = base64.urlsafe_b64decode(hash_b64.encode("utf-8"))

        hash_digitado = hashlib.pbkdf2_hmac(
            "sha256",
            senha.encode("utf-8"),
            salt,
            int(iteracoes)
        )

        return secrets.compare_digest(hash_digitado, hash_salvo)

    except Exception:
        return False
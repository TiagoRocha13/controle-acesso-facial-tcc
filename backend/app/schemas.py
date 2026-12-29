from datetime import datetime
from typing import Optional

from pydantic import BaseModel


# =========================================================
# AUTENTICAÇÃO
# =========================================================

class LoginRequest(BaseModel):
    email: str
    senha: str


class RegistroRequest(BaseModel):
    email: str
    senha: str


class RecuperarSenhaRequest(BaseModel):
    email: str


class ValidarCodigoRequest(BaseModel):
    email: str
    codigo: str


class RedefinirSenhaRequest(BaseModel):
    email: str
    codigo: str
    nova_senha: str


# =========================================================
# VÍNCULOS INSTITUCIONAIS
# matriculados / professores / funcionarios
# =========================================================

class VinculoResponse(BaseModel):
    id: int
    tipo: str
    nome: str

    ra: Optional[str] = None
    cpf: Optional[str] = None

    curso: Optional[str] = None
    periodo: Optional[str] = None
    area: Optional[str] = None
    setor: Optional[str] = None
    cargo: Optional[str] = None

    unidade: str = "FATEC Carapicuíba"
    ativo: bool = True

    class Config:
        from_attributes = True


# =========================================================
# PESSOAS
# Registros biométricos do sistema.
# Criado a partir de matriculados / professores / funcionarios.
# =========================================================

class PessoaCreate(BaseModel):
    tipo_vinculo: str
    vinculo_id: int
    ativo: bool = True


class PessoaUpdate(BaseModel):
    acesso: Optional[str] = None
    biometria: Optional[str] = None
    ativo: Optional[bool] = None

    # Usado somente quando o admin for remover/desativar um registro.
    senha_admin: Optional[str] = None
    email_admin: Optional[str] = None


class PessoaResponse(BaseModel):
    id: int

    tipo_vinculo: str
    vinculo_id: int

    nome: str
    ra: Optional[str] = None
    cpf: Optional[str] = None

    unidade: str = "FATEC Carapicuíba"

    acesso: str = "Bloqueado"
    biometria: str = "Pendente"
    ativo: bool

    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    class Config:
        from_attributes = True


# =========================================================
# EMBEDDINGS FACIAIS
# =========================================================

class EmbeddingFacialCreate(BaseModel):
    pessoa_id: int
    modelo: str = "Facenet512"
    embedding: list[float]
    pose: Optional[str] = None
    origem_imagem: Optional[str] = None


class EmbeddingFacialResponse(BaseModel):
    id: int
    pessoa_id: int
    modelo: str
    embedding: list[float]
    pose: Optional[str] = None
    origem_imagem: Optional[str] = None
    ativo: bool
    criado_em: Optional[datetime] = None

    class Config:
        from_attributes = True


# =========================================================
# LOGS DE ACESSO
# =========================================================

class LogAcessoCreate(BaseModel):
    pessoa_id: Optional[int] = None
    nome_detectado: Optional[str] = None
    tipo_vinculo: Optional[str] = None
    resultado: str
    distancia: Optional[float] = None
    dispositivo: Optional[str] = None
    observacao: Optional[str] = None


class LogAcessoResponse(BaseModel):
    id: int
    pessoa_id: Optional[int] = None
    nome_detectado: Optional[str] = None
    tipo_vinculo: Optional[str] = None
    resultado: str
    distancia: Optional[float] = None
    dispositivo: Optional[str] = None
    observacao: Optional[str] = None
    criado_em: Optional[datetime] = None

    class Config:
        from_attributes = True


# =========================================================
# DISPOSITIVOS DE ACESSO
# =========================================================

class DispositivoAcessoCreate(BaseModel):
    nome: str
    localizacao: str
    token_hash: str
    ativo: bool = True


class DispositivoAcessoUpdate(BaseModel):
    nome: Optional[str] = None
    localizacao: Optional[str] = None
    token_hash: Optional[str] = None
    ativo: Optional[bool] = None


class DispositivoAcessoResponse(BaseModel):
    id: int
    nome: str
    localizacao: str
    token_hash: str
    ativo: bool
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    class Config:
        from_attributes = True


# =========================================================
# USUÁRIOS DO SISTEMA
# =========================================================

class UsuarioSistemaCreate(BaseModel):
    nome: str
    email: str
    perfil_acesso: str
    nivel_acesso: int
    senha_admin: str
    email_admin: Optional[str] = None


class UsuarioSistemaUpdate(BaseModel):
    nome: Optional[str] = None
    email: Optional[str] = None
    perfil_acesso: Optional[str] = None
    nivel_acesso: Optional[int] = None
    ativo: Optional[bool] = None
    senha_admin: Optional[str] = None
    email_admin: Optional[str] = None


class UsuarioSistemaResponse(BaseModel):
    id: int
    nome: str
    email: str
    perfil_acesso: str
    nivel_acesso: int
    ativo: bool
    primeiro_acesso: bool
    senha_provisoria: Optional[str] = None
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    class Config:
        from_attributes = True
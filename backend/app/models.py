from sqlalchemy import (
    Column,
    BigInteger,
    Text,
    Boolean,
    TIMESTAMP,
    String,
    ForeignKey,
    Numeric,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from .database import Base


# =========================================================
# ADMIN
# =========================================================

class Admin(Base):
    __tablename__ = "admins"

    id = Column(BigInteger, primary_key=True, index=True)

    email = Column(Text, unique=True, nullable=False)
    senha_hash = Column(Text, nullable=False)
    nome = Column(Text, nullable=True)

    ativo = Column(Boolean, nullable=False, default=True)
    is_admin = Column(Boolean, nullable=False, default=True)

    token_recuperacao = Column(Text, nullable=True)
    token_expiracao = Column(TIMESTAMP, nullable=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# ALUNOS MATRICULADOS
# =========================================================

class Matriculado(Base):
    __tablename__ = "matriculados"

    id = Column(BigInteger, primary_key=True, index=True)

    nome = Column(Text, nullable=False)
    ra = Column(String(13), unique=True, nullable=False)
    cpf = Column(String(14), unique=True, nullable=True)

    curso = Column(Text, nullable=True)
    periodo = Column(Text, nullable=True)
    unidade = Column(Text, nullable=False, default="FATEC Carapicuíba")

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# PROFESSORES
# =========================================================

class Professor(Base):
    __tablename__ = "professores"

    id = Column(BigInteger, primary_key=True, index=True)

    nome = Column(Text, nullable=False)
    ra = Column(String(13), unique=True, nullable=False)
    cpf = Column(String(14), unique=True, nullable=True)

    area = Column(Text, nullable=True)
    unidade = Column(Text, nullable=False, default="FATEC Carapicuíba")

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# FUNCIONÁRIOS
# =========================================================

class Funcionario(Base):
    __tablename__ = "funcionarios"

    id = Column(BigInteger, primary_key=True, index=True)

    nome = Column(Text, nullable=False)
    cpf = Column(String(14), unique=True, nullable=False)

    setor = Column(Text, nullable=True)
    cargo = Column(Text, nullable=True)
    unidade = Column(Text, nullable=False, default="FATEC Carapicuíba")

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# PESSOAS
# Registro principal da pessoa no sistema biométrico.
# Criado a partir de matriculados / professores / funcionários.
# =========================================================

class Pessoa(Base):
    __tablename__ = "pessoas"

    id = Column(BigInteger, primary_key=True, index=True)

    tipo_vinculo = Column(String(20), nullable=False)
    vinculo_id = Column(BigInteger, nullable=False)

    nome = Column(Text, nullable=False)
    ra = Column(String(13), nullable=True)
    cpf = Column(String(14), nullable=True)

    unidade = Column(Text, nullable=False, default="FATEC Carapicuíba")

    acesso = Column(String(20), nullable=False, default="Bloqueado")
    biometria = Column(String(20), nullable=False, default="Pendente")

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# EMBEDDINGS FACIAIS
# Tabela separada que guarda apenas o vetor facial.
#
# pessoas.id -> embeddings_faciais.pessoa_id
# Não salva a foto, apenas o embedding.
# =========================================================

class EmbeddingFacial(Base):
    __tablename__ = "embeddings_faciais"

    id = Column(BigInteger, primary_key=True, index=True)

    pessoa_id = Column(
        BigInteger,
        ForeignKey("pessoas.id", ondelete="CASCADE"),
        nullable=False
    )

    modelo = Column(String(50), nullable=False, default="Facenet512")
    embedding = Column(JSONB, nullable=False)

    pose = Column(String(30), nullable=True)
    origem_imagem = Column(String(100), nullable=True)

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())


# =========================================================
# LOGS DE ACESSO
# Vinculados à tabela pessoas.
# =========================================================

class LogAcesso(Base):
    __tablename__ = "logs_acesso"

    id = Column(BigInteger, primary_key=True, index=True)

    pessoa_id = Column(
        BigInteger,
        ForeignKey("pessoas.id", ondelete="SET NULL"),
        nullable=True
    )

    nome_detectado = Column(Text, nullable=True)
    tipo_vinculo = Column(String(20), nullable=True)

    resultado = Column(String(20), nullable=False)
    distancia = Column(Numeric(10, 6), nullable=True)

    dispositivo = Column(Text, nullable=True)
    observacao = Column(Text, nullable=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())


# =========================================================
# DISPOSITIVOS DE ACESSO
# =========================================================

class DispositivoAcesso(Base):
    __tablename__ = "dispositivos_acesso"

    id = Column(BigInteger, primary_key=True, index=True)

    nome = Column(Text, nullable=False)
    localizacao = Column(Text, nullable=False)
    token_hash = Column(Text, unique=True, nullable=False)

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# USUÁRIOS DO SISTEMA
# =========================================================

class UsuarioSistema(Base):
    __tablename__ = "usuarios_sistema"

    id = Column(BigInteger, primary_key=True, index=True)

    nome = Column(Text, nullable=False)
    email = Column(Text, unique=True, nullable=False)

    senha_hash = Column(Text, nullable=True)
    senha_provisoria = Column(Text, nullable=True)

    perfil_acesso = Column(Text, nullable=False)
    nivel_acesso = Column(BigInteger, nullable=False)

    ativo = Column(Boolean, nullable=False, default=True)
    primeiro_acesso = Column(Boolean, nullable=False, default=True)

    token_ativacao = Column(Text, nullable=True)
    token_expiracao = Column(TIMESTAMP, nullable=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )


# =========================================================
# VISITANTES
# Controle de visitantes temporários.
#
# Usa janela de permissão:
# entrada_permitida_de  -> início permitido para entrada
# entrada_permitida_ate -> limite para registrar entrada
# saida_permitida_ate   -> limite para registrar saída
# =========================================================

class Visitante(Base):
    __tablename__ = "visitantes"

    id = Column(BigInteger, primary_key=True, index=True)

    nome = Column(String(150), nullable=False)

    documento = Column(String(30), nullable=False)
    tipo_documento = Column(String(30), nullable=False)

    tipo_visitante = Column(String(60), nullable=False)

    responsavel_nome = Column(String(150), nullable=False)
    responsavel_tipo = Column(String(50), nullable=True)
    setor = Column(String(100), nullable=True)

    motivo_visita = Column(Text, nullable=True)

    entrada_permitida_de = Column(TIMESTAMP, nullable=False)
    entrada_permitida_ate = Column(TIMESTAMP, nullable=False)
    saida_permitida_ate = Column(TIMESTAMP, nullable=False)

    entrada_real = Column(TIMESTAMP, nullable=True)
    saida_real = Column(TIMESTAMP, nullable=True)

    status = Column(String(30), nullable=False, default="Aguardando")

    autorizado_por = Column(String(150), nullable=True)
    autorizado_em = Column(TIMESTAMP, nullable=True)

    negado_por = Column(String(150), nullable=True)
    negado_em = Column(TIMESTAMP, nullable=True)
    motivo_negacao = Column(Text, nullable=True)

    observacao = Column(Text, nullable=True)

    ativo = Column(Boolean, nullable=False, default=True)

    criado_em = Column(TIMESTAMP, server_default=func.now())
    atualizado_em = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )
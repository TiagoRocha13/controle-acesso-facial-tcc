import base64
import binascii
import os
import tempfile

import cv2
import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from deepface import DeepFace

from app.database import get_db
from app.models import (
    Funcionario,
    Matriculado,
    Pessoa,
    Professor,
    UsuarioSistema,
    EmbeddingFacial,
)
from app.schemas import PessoaCreate, PessoaUpdate, PessoaResponse
from app.security import verificar_senha


router = APIRouter(
    prefix="/pessoas",
    tags=["Pessoas"]
)


# =========================================================
# CONFIGURAÇÕES DA BIOMETRIA
# =========================================================

MODELO_FACE = "Facenet512"
DETECTORES_FACE = ["retinaface", "mtcnn", "opencv"]

REGRAS_QUALIDADE = {
    "largura_minima": 640,
    "altura_minima": 480,

    "rosto_minimo": 0.14,
    "rosto_maximo": 0.74,

    "deslocamento_maximo_x": 0.34,
    "deslocamento_maximo_y": 0.36,

    "brilho_minimo": 45,
    "brilho_maximo": 225,

    "contraste_minimo": 14,
    "nitidez_minima": 7,

    "percentual_escuro_maximo": 0.38,
    "percentual_claro_maximo": 0.32,
}

MENSAGENS_BIOMETRIA = {
    "APROVADA": "Imagem aprovada.",
    "BIOMETRIA_SALVA": "Biometria cadastrada.",
    "BASE64_INVALIDO": "Imagem inválida.",
    "IMAGEM_INVALIDA": "Imagem inválida.",
    "RESOLUCAO_BAIXA": "Câmera com baixa resolução.",
    "SEM_ROSTO": "Nenhum rosto encontrado.",
    "MULTIPLOS_ROSTOS": "Apenas uma pessoa na imagem.",
    "ROSTO_LONGE": "Aproxime-se da câmera.",
    "ROSTO_PERTO": "Afaste-se um pouco.",
    "ROSTO_FORA_CENTRO": "Centralize o rosto.",
    "IMAGEM_ESCURA": "Ambiente muito escuro.",
    "IMAGEM_CLARA": "Excesso de luz no rosto.",
    "POUCO_CONTRASTE": "Melhore a iluminação.",
    "SEM_NITIDEZ": "Imagem sem nitidez.",
    "EMBEDDING_INVALIDO": "Falha ao gerar biometria.",
    "ERRO_VALIDAR": "Erro ao validar imagem.",
    "ERRO_INTERNO": "Erro ao cadastrar biometria.",
}


# =========================================================
# SCHEMAS
# =========================================================

class BiometriaFacialRequest(BaseModel):
    imagem_base64: str
    atualizar_embedding: bool = True
    salvar_foto: bool = False


class ReleituraBiometriaRequest(BaseModel):
    email_usuario_atual: str
    senha_usuario_atual: str


# =========================================================
# BUSCA DO VÍNCULO INSTITUCIONAL
# =========================================================

def buscar_dados_vinculo(tipo_vinculo: str, vinculo_id: int, db: Session):
    if tipo_vinculo == "Aluno":
        vinculo = (
            db.query(Matriculado)
            .filter(Matriculado.id == vinculo_id)
            .filter(Matriculado.ativo == True)
            .first()
        )

        if not vinculo:
            raise HTTPException(status_code=404, detail="Aluno não encontrado.")

        return {
            "tipo_vinculo": "Aluno",
            "vinculo_id": vinculo.id,
            "nome": vinculo.nome,
            "ra": vinculo.ra,
            "cpf": vinculo.cpf,
            "unidade": vinculo.unidade,
        }

    if tipo_vinculo == "Professor":
        vinculo = (
            db.query(Professor)
            .filter(Professor.id == vinculo_id)
            .filter(Professor.ativo == True)
            .first()
        )

        if not vinculo:
            raise HTTPException(status_code=404, detail="Professor não encontrado.")

        return {
            "tipo_vinculo": "Professor",
            "vinculo_id": vinculo.id,
            "nome": vinculo.nome,
            "ra": vinculo.ra,
            "cpf": vinculo.cpf,
            "unidade": vinculo.unidade,
        }

    if tipo_vinculo == "Funcionário":
        vinculo = (
            db.query(Funcionario)
            .filter(Funcionario.id == vinculo_id)
            .filter(Funcionario.ativo == True)
            .first()
        )

        if not vinculo:
            raise HTTPException(status_code=404, detail="Funcionário não encontrado.")

        return {
            "tipo_vinculo": "Funcionário",
            "vinculo_id": vinculo.id,
            "nome": vinculo.nome,
            "ra": None,
            "cpf": vinculo.cpf,
            "unidade": vinculo.unidade,
        }

    raise HTTPException(status_code=400, detail="Tipo de vínculo inválido.")


# =========================================================
# VALIDAÇÃO DE SENHA
# =========================================================

def validar_senha_admin(email_admin: str | None, senha_admin: str | None, db: Session):
    if not email_admin or not senha_admin:
        raise HTTPException(
            status_code=401,
            detail="Informe a senha do administrador."
        )

    usuario = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.email == email_admin)
        .filter(UsuarioSistema.ativo == True)
        .filter(UsuarioSistema.perfil_acesso == "ADMINISTRADOR_GERAL")
        .first()
    )

    if not usuario:
        raise HTTPException(
            status_code=401,
            detail="Administrador não encontrado."
        )

    if not usuario.senha_hash:
        raise HTTPException(
            status_code=401,
            detail="Administrador sem senha cadastrada."
        )

    senha_valida = verificar_senha(senha_admin, usuario.senha_hash)

    if not senha_valida:
        raise HTTPException(
            status_code=401,
            detail="Senha do administrador incorreta."
        )


def validar_senha_usuario_atual(
    email_usuario: str | None,
    senha_usuario: str | None,
    db: Session
):
    if not email_usuario or not senha_usuario:
        raise HTTPException(
            status_code=401,
            detail="Informe a senha do usuário atual."
        )

    usuario = (
        db.query(UsuarioSistema)
        .filter(UsuarioSistema.email == email_usuario)
        .filter(UsuarioSistema.ativo == True)
        .first()
    )

    if not usuario:
        raise HTTPException(
            status_code=401,
            detail="Usuário atual não encontrado."
        )

    if not usuario.senha_hash:
        raise HTTPException(
            status_code=401,
            detail="Usuário atual sem senha cadastrada."
        )

    senha_valida = verificar_senha(senha_usuario, usuario.senha_hash)

    if not senha_valida:
        raise HTTPException(
            status_code=401,
            detail="Senha do usuário atual incorreta."
        )


# =========================================================
# FUNÇÕES DA BIOMETRIA FACIAL
# =========================================================

def extrair_base64_limpo(imagem_base64: str) -> str:
    if not imagem_base64 or not isinstance(imagem_base64, str):
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["BASE64_INVALIDO"]
        )

    if "," in imagem_base64:
        imagem_base64 = imagem_base64.split(",", 1)[1]

    return imagem_base64.strip()


def converter_base64_para_bytes(imagem_base64: str) -> bytes:
    try:
        imagem_base64 = extrair_base64_limpo(imagem_base64)
        return base64.b64decode(imagem_base64, validate=True)

    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["BASE64_INVALIDO"]
        )


def salvar_imagem_temporaria(imagem_base64: str) -> str:
    try:
        imagem_bytes = converter_base64_para_bytes(imagem_base64)

        arquivo_temporario = tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".jpg"
        )

        arquivo_temporario.write(imagem_bytes)
        arquivo_temporario.close()

        return arquivo_temporario.name

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_INVALIDA"]
        )


def carregar_imagem_opencv(caminho_imagem: str):
    imagem = cv2.imread(caminho_imagem)

    if imagem is None:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_INVALIDA"]
        )

    return imagem


def normalizar_vetor(vetor):
    norma = sum(float(x) * float(x) for x in vetor) ** 0.5

    if norma == 0:
        return [float(x) for x in vetor]

    return [float(x) / norma for x in vetor]


def limitar_valor(valor: int, minimo: int, maximo: int) -> int:
    return max(minimo, min(valor, maximo))


def detectar_faces_deepface(caminho_imagem: str):
    ultimo_erro = None

    for detector in DETECTORES_FACE:
        try:
            print(f"[VALIDAÇÃO FACE] Tentando detector: {detector}", flush=True)

            faces = DeepFace.extract_faces(
                img_path=caminho_imagem,
                detector_backend=detector,
                enforce_detection=True,
                align=True,
            )

            if not faces:
                ultimo_erro = "sem_faces"
                continue

            print(
                f"[VALIDAÇÃO FACE] Detector {detector} encontrou {len(faces)} face(s).",
                flush=True
            )

            return detector, faces

        except Exception as erro:
            ultimo_erro = erro
            print(f"[VALIDAÇÃO FACE] {detector} falhou: {repr(erro)}", flush=True)
            continue

    print(
        f"[VALIDAÇÃO FACE] Nenhum detector aprovou. Último erro: {repr(ultimo_erro)}",
        flush=True
    )

    raise HTTPException(
        status_code=400,
        detail=MENSAGENS_BIOMETRIA["SEM_ROSTO"]
    )


def obter_area_facial(face: dict) -> dict:
    area = face.get("facial_area") or {}

    x = int(area.get("x", 0))
    y = int(area.get("y", 0))
    w = int(area.get("w", 0))
    h = int(area.get("h", 0))

    if w <= 0 or h <= 0:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["SEM_ROSTO"]
        )

    return {
        "x": x,
        "y": y,
        "w": w,
        "h": h,
    }


def validar_quantidade_faces(faces: list):
    if not faces:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["SEM_ROSTO"]
        )

    if len(faces) > 1:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["MULTIPLOS_ROSTOS"]
        )


def validar_resolucao(imagem):
    altura, largura = imagem.shape[:2]

    if (
        largura < REGRAS_QUALIDADE["largura_minima"]
        or altura < REGRAS_QUALIDADE["altura_minima"]
    ):
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["RESOLUCAO_BAIXA"]
        )

    return largura, altura


def validar_posicao_rosto(largura: int, altura: int, area: dict):
    x = area["x"]
    y = area["y"]
    w = area["w"]
    h = area["h"]

    proporcao_rosto = w / largura

    centro_rosto_x = x + w / 2
    centro_rosto_y = y + h / 2

    deslocamento_x = abs(centro_rosto_x - largura / 2) / largura
    deslocamento_y = abs(centro_rosto_y - altura / 2) / altura

    if proporcao_rosto < REGRAS_QUALIDADE["rosto_minimo"]:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["ROSTO_LONGE"]
        )

    if proporcao_rosto > REGRAS_QUALIDADE["rosto_maximo"]:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["ROSTO_PERTO"]
        )

    if (
        deslocamento_x > REGRAS_QUALIDADE["deslocamento_maximo_x"]
        or deslocamento_y > REGRAS_QUALIDADE["deslocamento_maximo_y"]
    ):
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["ROSTO_FORA_CENTRO"]
        )

    return {
        "proporcao_rosto": round(proporcao_rosto, 4),
        "deslocamento_x": round(deslocamento_x, 4),
        "deslocamento_y": round(deslocamento_y, 4),
    }


def recortar_area_rosto(imagem, area: dict):
    altura_img, largura_img = imagem.shape[:2]

    x = area["x"]
    y = area["y"]
    w = area["w"]
    h = area["h"]

    margem_x = int(w * 0.22)
    margem_y = int(h * 0.20)

    x1 = limitar_valor(x - margem_x, 0, largura_img - 1)
    y1 = limitar_valor(y - margem_y, 0, altura_img - 1)
    x2 = limitar_valor(x + w + margem_x, x1 + 1, largura_img)
    y2 = limitar_valor(y + h + margem_y, y1 + 1, altura_img)

    recorte = imagem[y1:y2, x1:x2]

    if recorte.size == 0:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_INVALIDA"]
        )

    return recorte


def calcular_metricas_rosto(recorte_rosto):
    cinza = cv2.cvtColor(recorte_rosto, cv2.COLOR_BGR2GRAY)

    brilho = float(np.mean(cinza))
    contraste = float(np.std(cinza))
    nitidez = float(cv2.Laplacian(cinza, cv2.CV_64F).var())

    percentual_escuro = float(np.mean(cinza < 35))
    percentual_claro = float(np.mean(cinza > 240))

    return {
        "brilho": round(brilho, 2),
        "contraste": round(contraste, 2),
        "nitidez": round(nitidez, 2),
        "percentual_escuro": round(percentual_escuro, 4),
        "percentual_claro": round(percentual_claro, 4),
    }


def validar_metricas_rosto(metricas: dict):
    if metricas["brilho"] < REGRAS_QUALIDADE["brilho_minimo"]:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_ESCURA"]
        )

    if metricas["brilho"] > REGRAS_QUALIDADE["brilho_maximo"]:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_CLARA"]
        )

    if metricas["percentual_escuro"] > REGRAS_QUALIDADE["percentual_escuro_maximo"]:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_ESCURA"]
        )

    if metricas["percentual_claro"] > REGRAS_QUALIDADE["percentual_claro_maximo"]:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["IMAGEM_CLARA"]
        )

    imagem_fraca = (
        metricas["contraste"] < REGRAS_QUALIDADE["contraste_minimo"]
        and metricas["nitidez"] < REGRAS_QUALIDADE["nitidez_minima"]
    )

    if imagem_fraca:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["POUCO_CONTRASTE"]
        )

    sem_nitidez = (
        metricas["nitidez"] < REGRAS_QUALIDADE["nitidez_minima"]
        and metricas["contraste"] < REGRAS_QUALIDADE["contraste_minimo"] + 4
    )

    if sem_nitidez:
        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["SEM_NITIDEZ"]
        )


def validar_imagem_biometrica(caminho_imagem: str):
    imagem = carregar_imagem_opencv(caminho_imagem)

    largura, altura = validar_resolucao(imagem)

    detector_usado, faces = detectar_faces_deepface(caminho_imagem)

    validar_quantidade_faces(faces)

    area = obter_area_facial(faces[0])

    posicao = validar_posicao_rosto(largura, altura, area)

    recorte_rosto = recortar_area_rosto(imagem, area)

    metricas = calcular_metricas_rosto(recorte_rosto)

    validar_metricas_rosto(metricas)

    return {
        "aprovado": True,
        "mensagem": MENSAGENS_BIOMETRIA["APROVADA"],
        "detector": detector_usado,
        "modelo": MODELO_FACE,
        "largura": largura,
        "altura": altura,
        "face": {
            "x": area["x"],
            "y": area["y"],
            "w": area["w"],
            "h": area["h"],
            **posicao,
        },
        "qualidade": metricas,
    }


def gerar_embedding_facial(caminho_imagem: str, detector_backend: str):
    try:
        print(f"[CADASTRO FACE] Gerando embedding com {detector_backend}", flush=True)

        resultado = DeepFace.represent(
            img_path=caminho_imagem,
            model_name=MODELO_FACE,
            detector_backend=detector_backend,
            enforce_detection=True,
            align=True,
        )

        if not resultado:
            raise HTTPException(
                status_code=400,
                detail=MENSAGENS_BIOMETRIA["EMBEDDING_INVALIDO"]
            )

        if len(resultado) > 1:
            raise HTTPException(
                status_code=400,
                detail=MENSAGENS_BIOMETRIA["MULTIPLOS_ROSTOS"]
            )

        embedding = resultado[0].get("embedding")

        if not embedding:
            raise HTTPException(
                status_code=400,
                detail=MENSAGENS_BIOMETRIA["EMBEDDING_INVALIDO"]
            )

        print(
            f"[CADASTRO FACE] Embedding gerado. Tamanho={len(embedding)}",
            flush=True
        )

        return normalizar_vetor(embedding)

    except HTTPException:
        raise

    except Exception as erro:
        print(f"[CADASTRO FACE] Falha ao gerar embedding: {repr(erro)}", flush=True)

        raise HTTPException(
            status_code=400,
            detail=MENSAGENS_BIOMETRIA["EMBEDDING_INVALIDO"]
        )


# =========================================================
# LISTAR REGISTROS
# =========================================================

@router.get("/", response_model=list[PessoaResponse])
def listar_pessoas(db: Session = Depends(get_db)):
    return (
        db.query(Pessoa)
        .filter(Pessoa.ativo == True)
        .order_by(Pessoa.id.desc())
        .all()
    )


# =========================================================
# BUSCAR REGISTRO POR ID
# =========================================================

@router.get("/{pessoa_id}", response_model=PessoaResponse)
def buscar_pessoa(pessoa_id: int, db: Session = Depends(get_db)):
    pessoa = (
        db.query(Pessoa)
        .filter(Pessoa.id == pessoa_id)
        .filter(Pessoa.ativo == True)
        .first()
    )

    if not pessoa:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")

    return pessoa


# =========================================================
# CRIAR REGISTRO BIOMÉTRICO
# =========================================================

@router.post("/", response_model=PessoaResponse, status_code=201)
def criar_pessoa(dados: PessoaCreate, db: Session = Depends(get_db)):
    tipo_vinculo = dados.tipo_vinculo
    vinculo_id = dados.vinculo_id

    pessoa_existente = (
        db.query(Pessoa)
        .filter(Pessoa.tipo_vinculo == tipo_vinculo)
        .filter(Pessoa.vinculo_id == vinculo_id)
        .filter(Pessoa.ativo == True)
        .first()
    )

    if pessoa_existente:
        raise HTTPException(
            status_code=400,
            detail="Este vínculo institucional já possui registro biométrico.",
        )

    dados_vinculo = buscar_dados_vinculo(tipo_vinculo, vinculo_id, db)

    nova_pessoa = Pessoa(
        tipo_vinculo=dados_vinculo["tipo_vinculo"],
        vinculo_id=dados_vinculo["vinculo_id"],
        nome=dados_vinculo["nome"],
        ra=dados_vinculo["ra"],
        cpf=dados_vinculo["cpf"],
        unidade=dados_vinculo["unidade"],
        acesso="Bloqueado",
        biometria="Pendente",
        ativo=True,
    )

    db.add(nova_pessoa)
    db.commit()
    db.refresh(nova_pessoa)

    return nova_pessoa


# =========================================================
# VALIDAR IMAGEM BIOMÉTRICA
# =========================================================

@router.post("/{pessoa_id}/biometria/validar")
def validar_biometria_facial(
    pessoa_id: int,
    dados: BiometriaFacialRequest,
    db: Session = Depends(get_db)
):
    pessoa = (
        db.query(Pessoa)
        .filter(Pessoa.id == pessoa_id)
        .filter(Pessoa.ativo == True)
        .first()
    )

    if not pessoa:
        raise HTTPException(
            status_code=404,
            detail="Registro não encontrado."
        )

    caminho_temporario = None

    try:
        caminho_temporario = salvar_imagem_temporaria(dados.imagem_base64)

        validacao = validar_imagem_biometrica(caminho_temporario)

        return {
            "aprovado": True,
            "mensagem": MENSAGENS_BIOMETRIA["APROVADA"],
            "message": MENSAGENS_BIOMETRIA["APROVADA"],
            "pessoa_id": pessoa.id,
            "validacao": validacao,
        }

    except HTTPException:
        raise

    except Exception as erro:
        print("\n================ ERRO AO VALIDAR BIOMETRIA ================", flush=True)
        print(type(erro), flush=True)
        print(repr(erro), flush=True)
        print("===========================================================\n", flush=True)

        raise HTTPException(
            status_code=500,
            detail=MENSAGENS_BIOMETRIA["ERRO_VALIDAR"]
        )

    finally:
        if caminho_temporario and os.path.exists(caminho_temporario):
            os.remove(caminho_temporario)


# =========================================================
# CADASTRAR / ATUALIZAR BIOMETRIA FACIAL
# =========================================================

@router.post("/{pessoa_id}/biometria")
def cadastrar_biometria_facial(
    pessoa_id: int,
    dados: BiometriaFacialRequest,
    db: Session = Depends(get_db)
):
    pessoa = (
        db.query(Pessoa)
        .filter(Pessoa.id == pessoa_id)
        .filter(Pessoa.ativo == True)
        .first()
    )

    if not pessoa:
        raise HTTPException(
            status_code=404,
            detail="Registro não encontrado."
        )

    caminho_temporario = None

    try:
        caminho_temporario = salvar_imagem_temporaria(dados.imagem_base64)

        validacao = validar_imagem_biometrica(caminho_temporario)

        embedding = gerar_embedding_facial(
            caminho_imagem=caminho_temporario,
            detector_backend=validacao["detector"],
        )

        embeddings_antigos = (
            db.query(EmbeddingFacial)
            .filter(EmbeddingFacial.pessoa_id == pessoa.id)
            .filter(EmbeddingFacial.ativo == True)
            .all()
        )

        for item in embeddings_antigos:
            item.ativo = False

        novo_embedding = EmbeddingFacial(
            pessoa_id=pessoa.id,
            modelo=MODELO_FACE,
            embedding=embedding,
            pose="frontal",
            origem_imagem="camera",
            ativo=True,
        )

        db.add(novo_embedding)

        pessoa.biometria = "Cadastrada"
        pessoa.acesso = "Liberado"

        db.commit()
        db.refresh(pessoa)
        db.refresh(novo_embedding)

        return {
            "aprovado": True,
            "message": MENSAGENS_BIOMETRIA["BIOMETRIA_SALVA"],
            "pessoa_id": pessoa.id,
            "embedding_id": novo_embedding.id,
            "modelo": novo_embedding.modelo,
            "biometria": pessoa.biometria,
            "acesso": pessoa.acesso,
            "foto_salva": False,
            "validacao": validacao,
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as erro:
        db.rollback()

        print("\n================ ERRO AO CADASTRAR BIOMETRIA ================", flush=True)
        print(type(erro), flush=True)
        print(repr(erro), flush=True)
        print("=============================================================\n", flush=True)

        raise HTTPException(
            status_code=500,
            detail=MENSAGENS_BIOMETRIA["ERRO_INTERNO"]
        )

    finally:
        if caminho_temporario and os.path.exists(caminho_temporario):
            os.remove(caminho_temporario)


# =========================================================
# CONFIRMAR RELEITURA FACIAL
# =========================================================

@router.post("/{pessoa_id}/biometria/releitura")
def confirmar_releitura_biometria(
    pessoa_id: int,
    dados: ReleituraBiometriaRequest,
    db: Session = Depends(get_db)
):
    pessoa = (
        db.query(Pessoa)
        .filter(Pessoa.id == pessoa_id)
        .filter(Pessoa.ativo == True)
        .first()
    )

    if not pessoa:
        raise HTTPException(
            status_code=404,
            detail="Registro não encontrado."
        )

    validar_senha_usuario_atual(
        email_usuario=dados.email_usuario_atual,
        senha_usuario=dados.senha_usuario_atual,
        db=db,
    )

    embeddings_ativos = (
        db.query(EmbeddingFacial)
        .filter(EmbeddingFacial.pessoa_id == pessoa.id)
        .filter(EmbeddingFacial.ativo == True)
        .all()
    )

    for embedding in embeddings_ativos:
        embedding.ativo = False

    pessoa.biometria = "Pendente"
    pessoa.acesso = "Bloqueado"

    db.commit()
    db.refresh(pessoa)

    return {
        "message": "Leitura facial anterior removida. Faça uma nova leitura.",
        "pessoa_id": pessoa.id,
        "biometria": pessoa.biometria,
        "acesso": pessoa.acesso,
    }


# =========================================================
# ATUALIZAR REGISTRO
# =========================================================

@router.put("/{pessoa_id}", response_model=PessoaResponse)
def atualizar_pessoa(
    pessoa_id: int,
    dados: PessoaUpdate,
    db: Session = Depends(get_db)
):
    pessoa = db.query(Pessoa).filter(Pessoa.id == pessoa_id).first()

    if not pessoa:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")

    dados_atualizados = dados.model_dump(exclude_unset=True)

    removendo_registro = dados_atualizados.get("ativo") is False

    if removendo_registro:
        validar_senha_admin(
            email_admin=dados_atualizados.get("email_admin"),
            senha_admin=dados_atualizados.get("senha_admin"),
            db=db,
        )

    campos_permitidos = {"acesso", "biometria", "ativo"}

    for campo, valor in dados_atualizados.items():
        if campo in campos_permitidos:
            setattr(pessoa, campo, valor)

    db.commit()
    db.refresh(pessoa)

    return pessoa


# =========================================================
# EXCLUIR REGISTRO
# =========================================================

@router.delete("/{pessoa_id}")
def excluir_pessoa(
    pessoa_id: int,
    email_admin: str,
    senha_admin: str,
    db: Session = Depends(get_db)
):
    pessoa = db.query(Pessoa).filter(Pessoa.id == pessoa_id).first()

    if not pessoa:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")

    validar_senha_admin(
        email_admin=email_admin,
        senha_admin=senha_admin,
        db=db,
    )

    pessoa.ativo = False
    db.commit()

    return {"message": "Registro removido com sucesso."}
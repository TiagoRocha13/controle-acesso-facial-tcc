import base64
import math
import os
import tempfile

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from deepface import DeepFace

from app.database import get_db
from app.models import Pessoa, EmbeddingFacial, LogAcesso


print("ARQUIVO verificarFace.py CARREGADO:", __file__, flush=True)


router = APIRouter(
    prefix="/portaria",
    tags=["Portaria"]
)


# =========================================================
# CONFIGURAÇÕES
# =========================================================

MODELO_RECONHECIMENTO = "Facenet512"

# Para distância cosseno:
# Quanto menor, mais parecido.
# Comece com 0.35 e ajuste depois com testes reais.
LIMIAR_RECONHECIMENTO = 0.55

# Diferença mínima entre o melhor e o segundo melhor resultado.
# Evita liberar quando duas pessoas ficaram muito próximas.
MARGEM_MINIMA_SEGURANCA = 0.05


# =========================================================
# SCHEMA
# =========================================================

class VerificarFaceRequest(BaseModel):
    imagem_base64: str
    dispositivo: str | None = "Portaria Principal"


# =========================================================
# FUNÇÕES AUXILIARES
# =========================================================

def salvar_imagem_temporaria(imagem_base64: str) -> str:
    try:
        if "," in imagem_base64:
            imagem_base64 = imagem_base64.split(",", 1)[1]

        imagem_bytes = base64.b64decode(imagem_base64)

        arquivo_temporario = tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".jpg"
        )

        arquivo_temporario.write(imagem_bytes)
        arquivo_temporario.close()

        return arquivo_temporario.name

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Imagem inválida. Não foi possível converter o base64."
        )


def normalizar_vetor(vetor):
    norma = sum(float(x) * float(x) for x in vetor) ** 0.5

    if norma == 0:
        return [float(x) for x in vetor]

    return [float(x) / norma for x in vetor]


def gerar_embedding_temporario(caminho_imagem: str):
    """
    Gera embedding temporário da pessoa que está na câmera.
    Não salva a foto e não salva esse embedding como cadastro.
    """

    detectores = ["retinaface", "mtcnn", "opencv"]

    for detector in detectores:
        try:
            print(f"[DETECTOR] Tentando: {detector}", flush=True)

            resultado = DeepFace.represent(
                img_path=caminho_imagem,
                model_name=MODELO_RECONHECIMENTO,
                detector_backend=detector,
                enforce_detection=True,
                align=True,
            )

            if not resultado:
                print(f"[DETECTOR] {detector}: sem resultado", flush=True)
                continue

            if len(resultado) > 1:
                raise HTTPException(
                    status_code=400,
                    detail="Mais de um rosto detectado. Deixe apenas uma pessoa na câmera."
                )

            embedding = resultado[0].get("embedding")

            if not embedding:
                print(f"[DETECTOR] {detector}: embedding vazio", flush=True)
                continue

            print(
                f"[DETECTOR] {detector}: rosto detectado. "
                f"Tamanho embedding={len(embedding)}",
                flush=True
            )

            return normalizar_vetor(embedding)

        except HTTPException:
            raise

        except Exception as erro:
            print(f"[DETECTOR] {detector}: falhou -> {repr(erro)}", flush=True)
            continue

    raise HTTPException(
        status_code=400,
        detail="Nenhum rosto foi detectado com qualidade suficiente."
    )


def distancia_cosseno(vetor_a, vetor_b) -> float:
    """
    Calcula distância cosseno entre dois embeddings.

    Quanto menor, mais parecido:
    - 0.00 = muito parecido
    - 1.00 = muito diferente
    """

    if not vetor_a or not vetor_b:
        return 999.0

    if len(vetor_a) != len(vetor_b):
        print(
            f"[ERRO COMPARAÇÃO] Tamanhos diferentes: "
            f"{len(vetor_a)} x {len(vetor_b)}",
            flush=True
        )
        return 999.0

    produto = 0.0
    norma_a = 0.0
    norma_b = 0.0

    for i in range(len(vetor_a)):
        a = float(vetor_a[i])
        b = float(vetor_b[i])

        produto += a * b
        norma_a += a * a
        norma_b += b * b

    if norma_a == 0 or norma_b == 0:
        return 999.0

    similaridade = produto / ((norma_a ** 0.5) * (norma_b ** 0.5))

    # Proteção contra pequenos erros numéricos
    similaridade = max(min(similaridade, 1.0), -1.0)

    return 1 - similaridade


def comparar_embeddings(embedding_camera, embeddings_cadastrados):
    """
    Compara o embedding da câmera com todos os embeddings cadastrados.

    Retorna:
    - melhor pessoa
    - melhor embedding id
    - menor distância
    - segundo melhor resultado
    """

    melhor_pessoa = None
    melhor_embedding_id = None
    melhor_distancia = 999.0

    segunda_pessoa = None
    segunda_embedding_id = None
    segunda_distancia = 999.0

    for embedding_salvo, pessoa in embeddings_cadastrados:
        vetor_salvo = embedding_salvo.embedding

        distancia = distancia_cosseno(
            embedding_camera,
            vetor_salvo
        )

        print(
            f"[COMPARAÇÃO] "
            f"pessoa_id={pessoa.id} | "
            f"nome={pessoa.nome} | "
            f"embedding_id={embedding_salvo.id} | "
            f"distancia_cosseno={distancia}",
            flush=True
        )

        if distancia < melhor_distancia:
            segunda_distancia = melhor_distancia
            segunda_pessoa = melhor_pessoa
            segunda_embedding_id = melhor_embedding_id

            melhor_distancia = distancia
            melhor_pessoa = pessoa
            melhor_embedding_id = embedding_salvo.id

        elif distancia < segunda_distancia:
            segunda_distancia = distancia
            segunda_pessoa = pessoa
            segunda_embedding_id = embedding_salvo.id

    print(
        f"[MELHOR RESULTADO] "
        f"pessoa_id={melhor_pessoa.id if melhor_pessoa else None} | "
        f"nome={melhor_pessoa.nome if melhor_pessoa else None} | "
        f"embedding_id={melhor_embedding_id} | "
        f"menor_distancia={melhor_distancia}",
        flush=True
    )

    print(
        f"[SEGUNDO RESULTADO] "
        f"pessoa_id={segunda_pessoa.id if segunda_pessoa else None} | "
        f"nome={segunda_pessoa.nome if segunda_pessoa else None} | "
        f"embedding_id={segunda_embedding_id} | "
        f"segunda_distancia={segunda_distancia}",
        flush=True
    )

    return {
        "melhor_pessoa": melhor_pessoa,
        "melhor_embedding_id": melhor_embedding_id,
        "melhor_distancia": melhor_distancia,
        "segunda_pessoa": segunda_pessoa,
        "segunda_embedding_id": segunda_embedding_id,
        "segunda_distancia": segunda_distancia,
    }


def salvar_log_acesso(
    db: Session,
    pessoa: Pessoa | None,
    resultado: str,
    distancia: float | None,
    dispositivo: str | None,
    observacao: str | None = None,
):
    """
    Salva log de acesso.

    A coluna resultado no banco aceita:
    - Liberado
    - Negado
    - Erro
    - Manual
    """

    log = LogAcesso(
        pessoa_id=pessoa.id if pessoa else None,
        nome_detectado=pessoa.nome if pessoa else None,
        tipo_vinculo=pessoa.tipo_vinculo if pessoa else None,
        resultado=resultado,
        distancia=distancia,
        dispositivo=dispositivo,
        observacao=observacao,
    )

    db.add(log)
    db.commit()
    db.refresh(log)

    return log


# =========================================================
# VERIFICAR FACE NA PORTARIA
# =========================================================

@router.post("/verificar-face")
def verificar_face_portaria(
    dados: VerificarFaceRequest,
    db: Session = Depends(get_db)
):
    print("\n================ VERIFICAÇÃO FACIAL INICIADA ================", flush=True)

    caminho_temporario = None

    try:
        caminho_temporario = salvar_imagem_temporaria(dados.imagem_base64)

        embedding_camera = gerar_embedding_temporario(caminho_temporario)

        print(
            f"[EMBEDDING TEMPORÁRIO] Tamanho do vetor: {len(embedding_camera)}",
            flush=True
        )

        embeddings_cadastrados = (
            db.query(EmbeddingFacial, Pessoa)
            .join(Pessoa, Pessoa.id == EmbeddingFacial.pessoa_id)
            .filter(EmbeddingFacial.ativo == True)
            .filter(Pessoa.ativo == True)
            .all()
        )

        print(
            f"[BANCO] Embeddings ativos encontrados: {len(embeddings_cadastrados)}",
            flush=True
        )

        if not embeddings_cadastrados:
            salvar_log_acesso(
                db=db,
                pessoa=None,
                resultado="Negado",
                distancia=None,
                dispositivo=dados.dispositivo,
                observacao="Nenhum embedding ativo cadastrado."
            )

            print("[RESULTADO FINAL] NÃO IDENTIFICADO - sem embeddings", flush=True)
            print("============================================================\n", flush=True)

            return {
                "status": "NAO_IDENTIFICADO",
                "message": "Nenhuma biometria cadastrada para comparação.",
            }

        resultado_comparacao = comparar_embeddings(
            embedding_camera,
            embeddings_cadastrados
        )

        melhor_pessoa = resultado_comparacao["melhor_pessoa"]
        melhor_embedding_id = resultado_comparacao["melhor_embedding_id"]
        melhor_distancia = resultado_comparacao["melhor_distancia"]
        segunda_distancia = resultado_comparacao["segunda_distancia"]

        margem = segunda_distancia - melhor_distancia

        print(
            f"[DECISÃO] "
            f"melhor_distancia={melhor_distancia} | "
            f"segunda_distancia={segunda_distancia} | "
            f"margem={margem} | "
            f"limiar={LIMIAR_RECONHECIMENTO} | "
            f"margem_minima={MARGEM_MINIMA_SEGURANCA}",
            flush=True
        )

        if not melhor_pessoa or melhor_distancia > LIMIAR_RECONHECIMENTO:
            salvar_log_acesso(
                db=db,
                pessoa=None,
                resultado="Negado",
                distancia=melhor_distancia,
                dispositivo=dados.dispositivo,
                observacao=(
                    "Nenhuma pessoa compatível encontrada. "
                    f"Melhor distância: {melhor_distancia}. "
                    f"Limiar: {LIMIAR_RECONHECIMENTO}."
                )
            )

            print("[RESULTADO FINAL] NÃO IDENTIFICADO - acima do limiar", flush=True)
            print("============================================================\n", flush=True)

            return {
                "status": "NAO_IDENTIFICADO",
                "message": "Pessoa não identificada.",
                "distancia": melhor_distancia,
                "segunda_distancia": segunda_distancia,
                "margem": margem,
                "limiar": LIMIAR_RECONHECIMENTO,
                "melhor_pessoa_id": melhor_pessoa.id if melhor_pessoa else None,
                "melhor_nome": melhor_pessoa.nome if melhor_pessoa else None,
                "melhor_embedding_id": melhor_embedding_id,
            }

        if segunda_distancia != 999.0 and margem < MARGEM_MINIMA_SEGURANCA:
            salvar_log_acesso(
                db=db,
                pessoa=None,
                resultado="Negado",
                distancia=melhor_distancia,
                dispositivo=dados.dispositivo,
                observacao=(
                    "Reconhecimento recusado por baixa margem de segurança. "
                    f"Melhor distância: {melhor_distancia}. "
                    f"Segunda distância: {segunda_distancia}. "
                    f"Margem: {margem}. "
                    f"Margem mínima: {MARGEM_MINIMA_SEGURANCA}."
                )
            )

            print("[RESULTADO FINAL] NÃO IDENTIFICADO - margem insegura", flush=True)
            print("============================================================\n", flush=True)

            return {
                "status": "NAO_IDENTIFICADO",
                "message": "Pessoa não identificada com segurança.",
                "distancia": melhor_distancia,
                "segunda_distancia": segunda_distancia,
                "margem": margem,
                "limiar": LIMIAR_RECONHECIMENTO,
                "melhor_pessoa_id": melhor_pessoa.id if melhor_pessoa else None,
                "melhor_nome": melhor_pessoa.nome if melhor_pessoa else None,
                "melhor_embedding_id": melhor_embedding_id,
            }

        if melhor_pessoa.acesso != "Liberado":
            salvar_log_acesso(
                db=db,
                pessoa=melhor_pessoa,
                resultado="Negado",
                distancia=melhor_distancia,
                dispositivo=dados.dispositivo,
                observacao=(
                    "Pessoa identificada, mas acesso bloqueado. "
                    f"Distância: {melhor_distancia}. "
                    f"Margem: {margem}."
                )
            )

            print("[RESULTADO FINAL] BLOQUEADO", flush=True)
            print("============================================================\n", flush=True)

            return {
                "status": "BLOQUEADO",
                "message": "Pessoa identificada, mas acesso bloqueado.",
                "pessoa_id": melhor_pessoa.id,
                "nome": melhor_pessoa.nome,
                "tipo_vinculo": melhor_pessoa.tipo_vinculo,
                "unidade": melhor_pessoa.unidade,
                "acesso": melhor_pessoa.acesso,
                "biometria": melhor_pessoa.biometria,
                "distancia": melhor_distancia,
                "segunda_distancia": segunda_distancia,
                "margem": margem,
                "limiar": LIMIAR_RECONHECIMENTO,
                "embedding_id": melhor_embedding_id,
            }

        salvar_log_acesso(
            db=db,
            pessoa=melhor_pessoa,
            resultado="Liberado",
            distancia=melhor_distancia,
            dispositivo=dados.dispositivo,
            observacao=(
                "Acesso liberado pela biometria facial. "
                f"Distância: {melhor_distancia}. "
                f"Margem: {margem}."
            )
        )

        print("[RESULTADO FINAL] LIBERADO", flush=True)
        print("============================================================\n", flush=True)

        return {
            "status": "LIBERADO",
            "message": "Acesso liberado.",
            "pessoa_id": melhor_pessoa.id,
            "nome": melhor_pessoa.nome,
            "tipo_vinculo": melhor_pessoa.tipo_vinculo,
            "unidade": melhor_pessoa.unidade,
            "acesso": melhor_pessoa.acesso,
            "biometria": melhor_pessoa.biometria,
            "distancia": melhor_distancia,
            "segunda_distancia": segunda_distancia,
            "margem": margem,
            "limiar": LIMIAR_RECONHECIMENTO,
            "embedding_id": melhor_embedding_id,
        }

    except HTTPException as erro:
        db.rollback()

        try:
            salvar_log_acesso(
                db=db,
                pessoa=None,
                resultado="Erro",
                distancia=None,
                dispositivo=dados.dispositivo,
                observacao=str(erro.detail)
            )
        except Exception:
            db.rollback()

        print(f"[ERRO HTTP] {erro.detail}", flush=True)
        print("============================================================\n", flush=True)

        raise

    except Exception as erro:
        db.rollback()

        print("\n================ ERRO AO VERIFICAR FACE ================", flush=True)
        print(type(erro), flush=True)
        print(repr(erro), flush=True)
        print("========================================================\n", flush=True)

        try:
            salvar_log_acesso(
                db=db,
                pessoa=None,
                resultado="Erro",
                distancia=None,
                dispositivo=dados.dispositivo,
                observacao=str(erro)
            )
        except Exception:
            db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Erro interno ao verificar face: {str(erro)}"
        )

    finally:
        if caminho_temporario and os.path.exists(caminho_temporario):
            os.remove(caminho_temporario)
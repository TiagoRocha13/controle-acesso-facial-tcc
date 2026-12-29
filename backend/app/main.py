from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes.auth import router as auth_router
from .routes.recuperar_senha import router as recuperar_senha_router
from .routes.pessoas import router as pessoas_router
from .routes.usuarios_sistema import router as usuarios_sistema_router
from .routes.vinculos import router as vinculos_router
from .routes.verificarFace import router as portaria_router
from .routes.relatorios import router as relatorios_router
from .routes.visitantes import router as visitantes_router

app = FastAPI(
    title="Sistema Leitor Facial",
    description="Backend do sistema de controle de acesso facial e visitantes.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Autenticação
app.include_router(auth_router)
app.include_router(recuperar_senha_router)

# Cadastros principais
app.include_router(pessoas_router)
app.include_router(usuarios_sistema_router)
app.include_router(vinculos_router)

# Portaria / biometria facial
app.include_router(portaria_router)

# Relatórios
app.include_router(relatorios_router)

# Visitantes
app.include_router(visitantes_router)


@app.get("/")
def home():
    return {
        "message": "Backend funcionando",
        "modulos": [
            "autenticacao",
            "pessoas",
            "usuarios_sistema",
            "vinculos",
            "portaria",
            "relatorios",
            "visitantes",
        ],
    }
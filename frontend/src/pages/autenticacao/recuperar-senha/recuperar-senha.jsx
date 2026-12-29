import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEnvelope } from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./recuperar-senha.css";

function RecuperarSenha() {
  const [email, setEmail] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  const navigate = useNavigate();

  const validarEmail = (valor) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
  };

  const solicitarCodigo = async () => {
    setMensagem("");
    setTipoMensagem("");

    const emailLimpo = email.trim().toLowerCase();

    if (!emailLimpo) {
      setMensagem("Informe seu e-mail para continuar.");
      setTipoMensagem("erro");
      return;
    }

    if (!validarEmail(emailLimpo)) {
      setMensagem("Informe um e-mail válido.");
      setTipoMensagem("erro");
      return;
    }

    setCarregando(true);

    try {
      const response = await fetch("http://localhost:8000/recuperar-senha", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: emailLimpo,
        }),
      });

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        if (response.status === 404) {
          setMensagem("E-mail não encontrado no sistema.");
        } else if (response.status === 403) {
          setMensagem("Usuário inativo. Procure o Administrador Geral.");
        } else {
          setMensagem(data.detail || "Não foi possível enviar o código.");
        }

        setTipoMensagem("erro");
        return;
      }

      setMensagem("Código enviado com sucesso.");
      setTipoMensagem("sucesso");

      navigate("/redefinir-senha-codigo", {
        state: {
          email: emailLimpo,
          codigoTeste: data.codigo_teste || "",
        },
      });
    } catch {
      setMensagem("Não foi possível conectar ao servidor.");
      setTipoMensagem("erro");
    } finally {
      setCarregando(false);
    }
  };

  const emailPreenchido = email.trim().length > 0;

  return (
    <main className="recuperar-page">
      <img src={logo} alt="Centro Paula Souza" className="logo-cps" />

      <section className="recuperar-card">
        <header className="recuperar-header">
          <h1>Recuperar senha</h1>
          <p>
            Informe seu e-mail cadastrado para receber o código de recuperação.
          </p>
        </header>

        <form
          onSubmit={(event) => {
            event.preventDefault();

            if (!carregando) {
              solicitarCodigo();
            }
          }}
        >
          <div className="input-group">
            <label htmlFor="email">E-mail cadastrado</label>

            <div className="input-box">
              <FaEnvelope className="input-icon" />

              <input
                id="email"
                autoFocus
                type="email"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);

                  if (mensagem) {
                    setMensagem("");
                    setTipoMensagem("");
                  }
                }}
                autoComplete="username"
                disabled={carregando}
              />
            </div>
          </div>

          <button
            className="recuperar-button"
            type="submit"
            disabled={carregando || !emailPreenchido}
          >
            {carregando ? <span className="loader"></span> : "Enviar código"}
          </button>

          {mensagem && <p className={`mensagem ${tipoMensagem}`}>{mensagem}</p>}
        </form>

        <button
          type="button"
          className="voltar-button"
          onClick={() => navigate("/login")}
          disabled={carregando}
        >
          Voltar para o login
        </button>
      </section>
    </main>
  );
}

export default RecuperarSenha;
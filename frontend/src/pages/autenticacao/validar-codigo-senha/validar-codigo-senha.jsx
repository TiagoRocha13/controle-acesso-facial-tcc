import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaKey, FaEnvelope } from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./validar-codigo-senha.css";

function RedefinirSenhaCodigo() {
  const location = useLocation();
  const navigate = useNavigate();

  const emailRecebido = location.state?.email || "";
  const codigoTeste = location.state?.codigoTeste || "";

  const email = emailRecebido.trim().toLowerCase();

  const [codigo, setCodigo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  const codigoLimpo = codigo.trim();

  const validarCodigo = async () => {
    setMensagem("");
    setTipoMensagem("");

    if (!email) {
      setMensagem("E-mail não identificado. Solicite um novo código.");
      setTipoMensagem("erro");
      return;
    }

    if (codigoLimpo.length !== 6) {
      setMensagem("Informe o código de 6 dígitos.");
      setTipoMensagem("erro");
      return;
    }

    setCarregando(true);

    try {
      const response = await fetch(
        "http://localhost:8000/validar-codigo-recuperacao",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            codigo: codigoLimpo,
          }),
        }
      );

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        setMensagem(data.detail || "Código inválido.");
        setTipoMensagem("erro");
        return;
      }

      setMensagem("Código validado com sucesso.");
      setTipoMensagem("sucesso");

      setTimeout(() => {
        navigate("/redefinir-senha", {
          state: {
            email,
            codigo: codigoLimpo,
          },
        });
      }, 700);
    } catch {
      setMensagem("Não foi possível conectar ao servidor.");
      setTipoMensagem("erro");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <main className="codigo-page">
      <img src={logo} alt="Centro Paula Souza" className="logo-cps" />

      <section className="codigo-card">
        <header className="codigo-header">
          <h1>Confirmar código</h1>
          <p>Digite o código enviado para continuar a recuperação de senha.</p>

          {email && (
            <div className="email-box">
              <div className="email-box-icon">
                <FaEnvelope />
              </div>

              <div className="email-box-text">
                <span>E-mail informado</span>
                <strong>{email}</strong>
              </div>
            </div>
          )}

          {codigoTeste && (
            <div className="codigo-teste">
              <span>Código de teste</span>
              <strong>{codigoTeste}</strong>
            </div>
          )}
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();

            if (!carregando) {
              validarCodigo();
            }
          }}
        >
          <div className="input-group">
            <label htmlFor="codigo">Código de recuperação</label>

            <div className="input-box">
              <FaKey className="input-icon" />

              <input
                id="codigo"
                autoFocus
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Digite o código"
                value={codigo}
                onChange={(e) => {
                  const valor = e.target.value.replace(/\D/g, "");
                  setCodigo(valor);
                }}
                disabled={carregando}
              />
            </div>

            <small className="input-helper">O código possui 6 números.</small>
          </div>

          <button
            className="codigo-button"
            type="submit"
            disabled={carregando || codigoLimpo.length !== 6}
          >
            {carregando ? <span className="loader"></span> : "Validar código"}
          </button>

          {mensagem && <p className={`mensagem ${tipoMensagem}`}>{mensagem}</p>}
        </form>

        <button
          type="button"
          className="voltar-button"
          onClick={() => navigate("/recuperar-senha")}
          disabled={carregando}
        >
          Solicitar novo código
        </button>
      </section>
    </main>
  );
}

export default RedefinirSenhaCodigo;
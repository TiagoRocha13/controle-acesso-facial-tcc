import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaExclamationTriangle,
} from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./cadastro.css";

function Registro() {
  const location = useLocation();
  const navigate = useNavigate();

  const emailRecebido = location.state?.email || "";

  const [email] = useState(emailRecebido.trim().toLowerCase());
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  const senhaLimpa = senha.trim();
  const confirmarSenhaLimpa = confirmarSenha.trim();

  const senhaMuitoCurta = senhaLimpa.length > 0 && senhaLimpa.length < 6;

  const senhasDiferentes =
    senhaLimpa.length > 0 &&
    confirmarSenhaLimpa.length > 0 &&
    senhaLimpa !== confirmarSenhaLimpa;

  const acessoInvalido = !email;

  const formularioInvalido =
    acessoInvalido ||
    !senhaLimpa ||
    !confirmarSenhaLimpa ||
    senhaMuitoCurta ||
    senhasDiferentes;

  const definirSenhaPrimeiroAcesso = async () => {
    setMensagem("");
    setTipoMensagem("");

    if (!email) {
      setMensagem(
        "Não foi possível identificar o usuário. Acesse pelo convite ou faça login novamente."
      );
      setTipoMensagem("erro");
      return;
    }

    if (!senhaLimpa || !confirmarSenhaLimpa) {
      setMensagem("Preencha os dois campos de senha para continuar.");
      setTipoMensagem("erro");
      return;
    }

    if (senhaLimpa.length < 6) {
      setMensagem("A senha deve conter pelo menos 6 caracteres.");
      setTipoMensagem("erro");
      return;
    }

    if (senhaLimpa !== confirmarSenhaLimpa) {
      setMensagem("As senhas não conferem. Verifique e tente novamente.");
      setTipoMensagem("erro");
      return;
    }

    setCarregando(true);

    try {
      const response = await fetch("http://localhost:8000/registro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          senha: senhaLimpa,
        }),
      });

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        setMensagem(
          data.detail || "Não foi possível definir a senha neste momento."
        );
        setTipoMensagem("erro");
        return;
      }

      setMensagem("Senha definida com sucesso. Faça login novamente.");
      setTipoMensagem("sucesso");

      setTimeout(() => {
        navigate("/");
      }, 1000);
    } catch {
      setMensagem("Não foi possível conectar ao servidor.");
      setTipoMensagem("erro");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <main className="registro-page">
      <img src={logo} alt="Centro Paula Souza" className="logo-cps" />

      <section className="registro-card">
        <header className="registro-header">
          <h1>Primeiro acesso</h1>
          <p>Defina sua senha para concluir a ativação da conta.</p>

          {email ? (
            <div className="email-info">
              <div className="email-info-icon">
                <FaEnvelope />
              </div>

              <div className="email-info-text">
                <span>E-mail da conta</span>
                <strong>{email}</strong>
              </div>
            </div>
          ) : (
            <div className="email-info">
              <div className="email-info-icon">
                <FaExclamationTriangle />
              </div>

              <div className="email-info-text">
                <span>Acesso inválido</span>
                <strong>Usuário não identificado</strong>
              </div>
            </div>
          )}
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();

            if (!carregando && !formularioInvalido) {
              definirSenhaPrimeiroAcesso();
            }
          }}
        >
          <div className="input-group">
            <label htmlFor="senha">Nova senha</label>

            <div className={`input-box ${senhaMuitoCurta ? "input-error" : ""}`}>
              <FaLock className="input-icon" />

              <input
                id="senha"
                autoFocus
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite a nova senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="new-password"
                disabled={carregando || acessoInvalido}
                aria-invalid={senhaMuitoCurta ? "true" : "false"}
              />

              <button
                type="button"
                className="eye-button"
                onClick={() => setMostrarSenha((atual) => !atual)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                disabled={carregando || acessoInvalido}
              >
                {mostrarSenha ? <FaEye /> : <FaEyeSlash />}
              </button>
            </div>

            {senhaMuitoCurta ? (
              <small className="input-helper erro-helper">
                A senha deve ter pelo menos 6 caracteres.
              </small>
            ) : (
              <small className="input-helper">
                Use pelo menos 6 caracteres.
              </small>
            )}
          </div>

          <div className="input-group">
            <label htmlFor="confirmarSenha">Confirmar nova senha</label>

            <div className={`input-box ${senhasDiferentes ? "input-error" : ""}`}>
              <FaLock className="input-icon" />

              <input
                id="confirmarSenha"
                type={mostrarConfirmarSenha ? "text" : "password"}
                placeholder="Repita a nova senha"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                autoComplete="new-password"
                disabled={carregando || acessoInvalido}
                aria-invalid={senhasDiferentes ? "true" : "false"}
              />

              <button
                type="button"
                className="eye-button"
                onClick={() => setMostrarConfirmarSenha((atual) => !atual)}
                aria-label={
                  mostrarConfirmarSenha ? "Ocultar senha" : "Mostrar senha"
                }
                title={mostrarConfirmarSenha ? "Ocultar senha" : "Mostrar senha"}
                disabled={carregando || acessoInvalido}
              >
                {mostrarConfirmarSenha ? <FaEye /> : <FaEyeSlash />}
              </button>
            </div>

            {senhasDiferentes && (
              <small className="input-helper erro-helper">
                As senhas digitadas não são iguais.
              </small>
            )}
          </div>

          <button
            className="registro-button"
            type="submit"
            disabled={carregando || formularioInvalido}
          >
            {carregando ? <span className="loader"></span> : "Definir senha"}
          </button>

          {mensagem && <p className={`mensagem ${tipoMensagem}`}>{mensagem}</p>}
        </form>

        <button
          type="button"
          className="voltar-button"
          onClick={() => navigate("/")}
          disabled={carregando}
        >
          Voltar para o login
        </button>
      </section>
    </main>
  );
}

export default Registro;
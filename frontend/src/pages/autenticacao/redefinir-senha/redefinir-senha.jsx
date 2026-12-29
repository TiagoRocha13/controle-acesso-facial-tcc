import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaLock, FaEye, FaEyeSlash } from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./redefinir-senha.css";

function RedefinirSenha() {
  const location = useLocation();
  const navigate = useNavigate();

  const emailRecebido = location.state?.email || "";
  const codigoRecebido = location.state?.codigo || "";

  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  const email = emailRecebido.trim().toLowerCase();
  const codigo = codigoRecebido.trim();

  const novaSenhaLimpa = novaSenha.trim();
  const confirmarSenhaLimpa = confirmarSenha.trim();

  const senhaMuitoCurta =
    novaSenhaLimpa.length > 0 && novaSenhaLimpa.length < 6;

  const senhasDiferentes =
    novaSenhaLimpa.length > 0 &&
    confirmarSenhaLimpa.length > 0 &&
    novaSenhaLimpa !== confirmarSenhaLimpa;

  const formularioInvalido =
    !email ||
    !codigo ||
    !novaSenhaLimpa ||
    !confirmarSenhaLimpa ||
    senhaMuitoCurta ||
    senhasDiferentes;

  const redefinirSenha = async () => {
    setMensagem("");
    setTipoMensagem("");

    if (!email || !codigo) {
      setMensagem(
        "Dados de recuperação não encontrados. Solicite um novo código."
      );
      setTipoMensagem("erro");
      return;
    }

    if (!novaSenhaLimpa || !confirmarSenhaLimpa) {
      setMensagem("Preencha os dois campos de senha para continuar.");
      setTipoMensagem("erro");
      return;
    }

    if (novaSenhaLimpa.length < 6) {
      setMensagem("A senha deve conter pelo menos 6 caracteres.");
      setTipoMensagem("erro");
      return;
    }

    if (novaSenhaLimpa !== confirmarSenhaLimpa) {
      setMensagem("As senhas não conferem. Verifique e tente novamente.");
      setTipoMensagem("erro");
      return;
    }

    setCarregando(true);

    try {
      const response = await fetch("http://localhost:8000/redefinir-senha", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          codigo,
          nova_senha: novaSenhaLimpa,
        }),
      });

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        setMensagem(data.detail || "Não foi possível redefinir a senha.");
        setTipoMensagem("erro");
        return;
      }

      setMensagem("Senha redefinida com sucesso. Redirecionando para o login...");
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
    <main className="nova-senha-page">
      <img src={logo} alt="Centro Paula Souza" className="logo-cps" />

      <section className="nova-senha-card">
        <header className="nova-senha-header">
          <h1>Redefinir senha</h1>
          <p>Crie uma nova senha para recuperar o acesso ao sistema.</p>
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();

            if (!carregando && !formularioInvalido) {
              redefinirSenha();
            }
          }}
        >
          <div className="input-group">
            <label htmlFor="novaSenha">Nova senha</label>

            <div
              className={`input-box ${senhaMuitoCurta ? "input-error" : ""}`}
            >
              <FaLock className="input-icon" />

              <input
                id="novaSenha"
                autoFocus
                type={mostrarNovaSenha ? "text" : "password"}
                placeholder="Digite a nova senha"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                autoComplete="new-password"
                disabled={carregando}
                aria-invalid={senhaMuitoCurta ? "true" : "false"}
              />

              <button
                type="button"
                className="eye-button"
                onClick={() => setMostrarNovaSenha((valorAtual) => !valorAtual)}
                aria-label={mostrarNovaSenha ? "Ocultar senha" : "Mostrar senha"}
                title={mostrarNovaSenha ? "Ocultar senha" : "Mostrar senha"}
                disabled={carregando}
              >
                {mostrarNovaSenha ? <FaEye /> : <FaEyeSlash />}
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

            <div
              className={`input-box ${senhasDiferentes ? "input-error" : ""}`}
            >
              <FaLock className="input-icon" />

              <input
                id="confirmarSenha"
                type={mostrarConfirmarSenha ? "text" : "password"}
                placeholder="Repita a nova senha"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                autoComplete="new-password"
                disabled={carregando}
                aria-invalid={senhasDiferentes ? "true" : "false"}
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setMostrarConfirmarSenha((valorAtual) => !valorAtual)
                }
                aria-label={
                  mostrarConfirmarSenha ? "Ocultar senha" : "Mostrar senha"
                }
                title={mostrarConfirmarSenha ? "Ocultar senha" : "Mostrar senha"}
                disabled={carregando}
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
            className="nova-senha-button"
            type="submit"
            disabled={carregando || formularioInvalido}
          >
            {carregando ? <span className="loader"></span> : "Redefinir senha"}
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

export default RedefinirSenha;
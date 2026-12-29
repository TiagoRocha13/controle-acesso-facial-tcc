import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEnvelope, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./login.css";

function obterRotaPorNivel(nivel) {
  const nivelNumerico = Number(nivel);

  if (nivelNumerico === 1) {
    return "/administrador";
  }

  if (nivelNumerico === 2) {
    return "/secretaria";
  }

  if (nivelNumerico === 3) {
    return "/portaria";
  }

  return "/login";
}

function normalizarRotaBackend(rota) {
  const rotasAntigas = {
    "/gerenciamento": "/administrador",
    "/registro": "/cadastro",
  };

  return rotasAntigas[rota] || rota;
}

function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  const navigate = useNavigate();

  const fazerLogin = async () => {
    setMensagem("");
    setTipoMensagem("");

    const emailLimpo = email.trim().toLowerCase();
    const senhaLimpa = senha.trim();

    if (!emailLimpo || !senhaLimpa) {
      setMensagem("Informe e-mail e senha para continuar.");
      setTipoMensagem("erro");
      return;
    }

    setCarregando(true);

    try {
      const response = await fetch("http://localhost:8000/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: emailLimpo,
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
        if (response.status === 404) {
          setMensagem("Usuário não encontrado. Verifique o e-mail informado.");
        } else if (response.status === 403) {
          setMensagem("Usuário inativo. Procure o Administrador Geral.");
        } else if (response.status === 401) {
          setMensagem(
            data.detail || "Senha inválida. Verifique sua senha e tente novamente."
          );
        } else {
          setMensagem(data.detail || "Não foi possível realizar o login.");
        }

        setTipoMensagem("erro");
        return;
      }

      const emailUsuario = data.email || emailLimpo;
      const nomeUsuario = data.nome || "";
      const nivelUsuario = data.nivel_acesso;
      const perfilAcesso = data.perfil_acesso || "";
      const primeiroAcesso = Boolean(data.primeiro_acesso);

      localStorage.setItem("usuarioEmail", emailUsuario);
      localStorage.setItem("usuarioNome", nomeUsuario);
      localStorage.setItem("nivelUsuario", String(nivelUsuario || ""));
      localStorage.setItem("perfilAcesso", perfilAcesso);

      if (primeiroAcesso) {
        navigate("/cadastro", {
          state: {
            email: emailUsuario,
          },
        });
        return;
      }

      const rotaBackendNormalizada = normalizarRotaBackend(
        data.rota_redirecionamento
      );

      const rotaDestino =
        rotaBackendNormalizada || obterRotaPorNivel(nivelUsuario);

      setMensagem("Login realizado com sucesso.");
      setTipoMensagem("sucesso");

      setTimeout(() => {
        navigate(rotaDestino);
      }, 400);
    } catch {
      setMensagem("Não foi possível conectar ao servidor.");
      setTipoMensagem("erro");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <main className="login-page">
      <img src={logo} alt="Centro Paula Souza" className="logo-cps" />

      <section className="login-card">
        <div className="login-header">
          <h1>Acesso ao Sistema</h1>
          <p>Entre com seu e-mail e senha de acesso.</p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();

            if (!carregando) {
              fazerLogin();
            }
          }}
        >
          <div className="input-group">
            <label htmlFor="email">E-mail</label>

            <div className="input-box">
              <FaEnvelope className="input-icon" />

              <input
                id="email"
                autoFocus
                type="email"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                disabled={carregando}
              />
            </div>
          </div>

          <div className="input-group senha-group">
            <label htmlFor="senha">Senha</label>

            <div className="input-box">
              <FaLock className="input-icon" />

              <input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite sua senha"
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                autoComplete="current-password"
                disabled={carregando}
              />

              <button
                type="button"
                className="eye-button"
                onClick={() => setMostrarSenha((valorAtual) => !valorAtual)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                disabled={carregando}
              >
                {mostrarSenha ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            <small className="login-helper">
              No primeiro acesso, utilize a senha provisória fornecida pela
              administração.
            </small>

            <button
              type="button"
              className="forgot-button"
              onClick={() => navigate("/recuperar-senha")}
              disabled={carregando}
            >
              Esqueci minha senha
            </button>
          </div>

          <button
            className="login-button"
            type="submit"
            disabled={carregando || !email.trim() || !senha.trim()}
          >
            {carregando ? <span className="loader"></span> : "Entrar"}
          </button>

          {mensagem && <p className={`mensagem ${tipoMensagem}`}>{mensagem}</p>}
        </form>
      </section>
    </main>
  );
}

export default Login;
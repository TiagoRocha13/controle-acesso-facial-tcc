import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaBan,
  FaCheckCircle,
  FaExclamationTriangle,
  FaRedo,
  FaSignInAlt,
  FaUserClock,
} from "react-icons/fa";

import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";
import "./dashboard.css";

const API_BASE = "http://localhost:8000";

const RELATORIOS_API = `${API_BASE}/relatorios`;
const USUARIOS_API = `${API_BASE}/usuarios-sistema/`;
const PESSOAS_API = `${API_BASE}/pessoas/`;
const VISITANTES_API = `${API_BASE}/visitantes`;

function formatarDataHora(valor) {
  if (!valor) return "-";

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return "-";
  }

  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const ano = data.getFullYear();
  const hora = String(data.getHours()).padStart(2, "0");
  const minuto = String(data.getMinutes()).padStart(2, "0");

  return `${dia}/${mes}/${ano} às ${hora}:${minuto}`;
}

function obterLista(dados, chaves = []) {
  if (Array.isArray(dados)) return dados;

  for (const chave of chaves) {
    if (Array.isArray(dados?.[chave])) {
      return dados[chave];
    }
  }

  return [];
}

function obterClasseResultado(resultado) {
  if (resultado === "Liberado") return "access-status success";
  if (resultado === "Negado") return "access-status danger";
  if (resultado === "Erro") return "access-status warning";

  return "access-status info";
}

function obterIconeResultado(resultado) {
  if (resultado === "Liberado") return <FaCheckCircle />;
  if (resultado === "Negado") return <FaBan />;
  if (resultado === "Erro") return <FaExclamationTriangle />;

  return <FaSignInAlt />;
}

function DashboardAdministrador() {
  const navigate = useNavigate();

  const emailUsuario = localStorage.getItem("usuarioEmail");
  const perfilAcesso = localStorage.getItem("perfilAcesso");
  const nivelUsuario = Number(localStorage.getItem("nivelUsuario"));

  const usuarioEhAdmin =
    perfilAcesso === "ADMINISTRADOR_GERAL" ||
    perfilAcesso === "ADMINISTRADOR" ||
    perfilAcesso === "admin" ||
    nivelUsuario === 1;

  const [registrosAcesso, setRegistrosAcesso] = useState([]);
  const [usuariosSistema, setUsuariosSistema] = useState([]);
  const [pessoasAutorizadas, setPessoasAutorizadas] = useState([]);
  const [visitantes, setVisitantes] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!emailUsuario || !usuarioEhAdmin) {
      navigate("/login");
    }
  }, [emailUsuario, usuarioEhAdmin, navigate]);

  async function buscarDados(endpoint, chaves = []) {
    const resposta = await fetch(endpoint);

    let dados = {};

    try {
      dados = await resposta.json();
    } catch {
      dados = {};
    }

    if (!resposta.ok) {
      throw new Error(dados.detail || `Erro ao buscar ${endpoint}`);
    }

    return obterLista(dados, chaves);
  }

  async function carregarDashboard() {
    try {
      setCarregando(true);
      setErro("");

      const respostaResumo = await fetch(`${RELATORIOS_API}/resumo`);

      let dadosResumo = {};

      try {
        dadosResumo = await respostaResumo.json();
      } catch {
        dadosResumo = {};
      }

      if (!respostaResumo.ok) {
        throw new Error(
          dadosResumo.detail || "Não foi possível carregar o painel."
        );
      }

      const [listaUsuarios, listaPessoas, listaVisitantes] = await Promise.all([
        buscarDados(USUARIOS_API),
        buscarDados(PESSOAS_API),
        buscarDados(VISITANTES_API, ["visitantes", "dados"]),
      ]);

      setRegistrosAcesso(
        Array.isArray(dadosResumo.registros) ? dadosResumo.registros : []
      );

      setUsuariosSistema(
        listaUsuarios.filter((usuario) => usuario?.ativo !== false)
      );

      setPessoasAutorizadas(
        listaPessoas.filter((pessoa) => pessoa?.ativo !== false)
      );

      setVisitantes(
        listaVisitantes.filter((visitante) => visitante?.ativo !== false)
      );
    } catch (error) {
      setErro(error.message || "Erro ao carregar painel administrativo.");
      setRegistrosAcesso([]);
      setUsuariosSistema([]);
      setPessoasAutorizadas([]);
      setVisitantes([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (emailUsuario && usuarioEhAdmin) {
      carregarDashboard();
    }
  }, [emailUsuario, usuarioEhAdmin]);

  const dadosCalculados = useMemo(() => {
    const biometriaPendente = pessoasAutorizadas.filter(
      (pessoa) => pessoa.biometria !== "Cadastrada"
    ).length;

    const acessoBloqueado = pessoasAutorizadas.filter(
      (pessoa) => pessoa.acesso !== "Liberado"
    ).length;

    const visitantesAguardando = visitantes.filter(
      (visitante) => visitante.status === "Aguardando"
    ).length;

    const primeiroAcessoPendente = usuariosSistema.filter(
      (usuario) => usuario.primeiro_acesso === true
    ).length;

    return {
      biometriaPendente,
      acessoBloqueado,
      visitantesAguardando,
      primeiroAcessoPendente,
    };
  }, [pessoasAutorizadas, visitantes, usuariosSistema]);

  const pendencias = useMemo(() => {
    const lista = [];

    if (dadosCalculados.biometriaPendente > 0) {
      lista.push({
        titulo: "Biometria pendente",
        descricao: `${dadosCalculados.biometriaPendente} cadastro(s) precisam concluir a biometria.`,
        rota: "/administrador/pessoas-autorizadas",
      });
    }

    if (dadosCalculados.acessoBloqueado > 0) {
      lista.push({
        titulo: "Acesso bloqueado",
        descricao: `${dadosCalculados.acessoBloqueado} pessoa(s) estão sem liberação de entrada.`,
        rota: "/administrador/pessoas-autorizadas",
      });
    }

    if (dadosCalculados.visitantesAguardando > 0) {
      lista.push({
        titulo: "Visitantes aguardando",
        descricao: `${dadosCalculados.visitantesAguardando} visitante(s) aguardam autorização ou recusa.`,
        rota: "/administrador/visitantes",
      });
    }

    if (dadosCalculados.primeiroAcessoPendente > 0) {
      lista.push({
        titulo: "Primeiro acesso pendente",
        descricao: `${dadosCalculados.primeiroAcessoPendente} usuário(s) ainda precisam finalizar o primeiro acesso.`,
        rota: "/administrador/usuarios-sistema",
      });
    }

    return lista;
  }, [dadosCalculados]);

  const ultimosRegistros = useMemo(() => {
    return [...registrosAcesso].slice(0, 8);
  }, [registrosAcesso]);

  if (!emailUsuario || !usuarioEhAdmin) {
    return null;
  }

  return (
    <main className="admin-page">
      <AdminSidebar />

      <section className="admin-main">
        <header className="dashboard-header">
          <div>
            <span>Painel administrativo</span>
            <h1>Acompanhamento do sistema</h1>
          </div>

          <button
            type="button"
            className="refresh-button"
            onClick={carregarDashboard}
            disabled={carregando}
          >
            <FaRedo />
            {carregando ? "Atualizando..." : "Atualizar"}
          </button>
        </header>

        {erro && (
          <div className="message-error">
            <FaExclamationTriangle />
            {erro}
          </div>
        )}

        <section className="dashboard-monitor">
          <div className="monitor-column">
            <div className="section-heading">
              <span>Atenção</span>
              <h2>Pendências</h2>
            </div>

            {carregando ? (
              <div className="empty-state">Carregando pendências...</div>
            ) : pendencias.length === 0 ? (
              <div className="empty-state success">
                Nenhuma pendência administrativa encontrada.
              </div>
            ) : (
              <div className="pending-list">
                {pendencias.map((pendencia) => (
                  <button
                    type="button"
                    key={pendencia.titulo}
                    className="pending-item"
                    onClick={() => navigate(pendencia.rota)}
                  >
                    <div>
                      <FaUserClock />
                    </div>

                    <span>
                      <strong>{pendencia.titulo}</strong>
                      <small>{pendencia.descricao}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="monitor-column">
            <div className="section-heading">
              <span>Histórico</span>
              <h2>Últimos acessos</h2>
            </div>

            {carregando ? (
              <div className="empty-state">Carregando registros...</div>
            ) : ultimosRegistros.length === 0 ? (
              <div className="empty-state">
                Nenhum registro de acesso encontrado.
              </div>
            ) : (
              <div className="recent-access-list">
                {ultimosRegistros.map((registro) => (
                  <article key={registro.id} className="recent-access-item">
                    <div className={obterClasseResultado(registro.resultado)}>
                      {obterIconeResultado(registro.resultado)}
                    </div>

                    <div>
                      <strong>
                        {registro.nome ||
                          registro.nome_detectado ||
                          "Pessoa não identificada"}
                      </strong>

                      <span>
                        {registro.resultado || "-"} · {registro.tipo || "-"} ·{" "}
                        {registro.data && registro.horario
                          ? `${registro.data} às ${registro.horario}`
                          : formatarDataHora(registro.criado_em)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}

export default DashboardAdministrador;
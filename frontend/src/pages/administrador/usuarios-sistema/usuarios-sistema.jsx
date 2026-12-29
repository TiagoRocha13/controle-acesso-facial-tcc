import { useEffect, useMemo, useState } from "react";
import {
  FaBan,
  FaCheckCircle,
  FaClipboardCheck,
  FaCopy,
  FaEdit,
  FaEnvelope,
  FaExclamationTriangle,
  FaPaperPlane,
  FaSearch,
  FaShieldAlt,
  FaTimes,
  FaTrash,
  FaUserCheck,
  FaUserCog,
  FaUserPlus,
  FaUserShield,
} from "react-icons/fa";

import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";
import "./usuarios-sistema.css";

const API_URL = "http://localhost:8000/usuarios-sistema/";

const usuarioInicial = {
  nome: "",
  email: "",
  nivel: "",
  ativo: true,
  primeiroAcesso: true,
};

const perfisOperacao = [
  {
    nivel: 1,
    codigo: "ADMINISTRADOR_GERAL",
    titulo: "Administrador Geral",
    descricao: "Acesso total à administração do sistema.",
    icone: <FaUserShield />,
  },
  {
    nivel: 2,
    codigo: "OPERADOR_SECRETARIA",
    titulo: "Secretaria",
    descricao: "Cadastro e manutenção de registros biométricos.",
    icone: <FaUserCog />,
  },
  {
    nivel: 3,
    codigo: "OPERADOR_PORTARIA",
    titulo: "Portaria",
    descricao: "Consulta e validação de acessos na entrada.",
    icone: <FaUserCheck />,
  },
];

function formatarNome(valor) {
  return valor.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s'-]/g, "");
}

function nomeValido(nome) {
  const nomeLimpo = nome.trim();

  if (nomeLimpo.length < 3) {
    return false;
  }

  return /^[A-Za-zÀ-ÖØ-öø-ÿ\s'-]+$/.test(nomeLimpo);
}

function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function obterPerfil(nivel) {
  return perfisOperacao.find((perfil) => perfil.nivel === Number(nivel));
}

function normalizarUsuarioApi(usuario) {
  return {
    id: usuario.id,
    nome: usuario.nome || "",
    email: usuario.email || "",
    nivel: usuario.nivel_acesso,
    perfilAcesso: usuario.perfil_acesso || "",
    ativo: Boolean(usuario.ativo),
    primeiroAcesso: Boolean(usuario.primeiro_acesso),
    senhaProvisoria: usuario.senha_provisoria || "",
  };
}

function UsuariosSistema() {
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroPerfil, setFiltroPerfil] = useState("todos");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [erroPagina, setErroPagina] = useState("");
  const [sucessoPagina, setSucessoPagina] = useState("");
  const [erroModal, setErroModal] = useState("");

  const [modalAberto, setModalAberto] = useState(false);
  const [etapaModal, setEtapaModal] = useState(1);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [usuarioSelecionadoId, setUsuarioSelecionadoId] = useState(null);

  const [form, setForm] = useState(usuarioInicial);
  const [confirmacaoAutorizacao, setConfirmacaoAutorizacao] = useState(false);
  const [senhaAdmin, setSenhaAdmin] = useState("");
  const [conviteGerado, setConviteGerado] = useState(false);
  const [senhaProvisoriaGerada, setSenhaProvisoriaGerada] = useState("");
  const [mensagemCopia, setMensagemCopia] = useState("");

  const [modalExclusaoAberto, setModalExclusaoAberto] = useState(false);
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState(null);
  const [senhaAdminExclusao, setSenhaAdminExclusao] = useState("");
  const [erroExclusao, setErroExclusao] = useState("");

  const emailUsuario =
    localStorage.getItem("usuarioEmail") || "admin@sistema.com";

  const perfilAcessoAtual =
    localStorage.getItem("perfilAcesso") || "ADMINISTRADOR_GERAL";

  const nivelUsuarioAtual = Number(localStorage.getItem("nivelUsuario") || 1);

  const emailUsuarioAtual = emailUsuario.trim().toLowerCase();

  const perfilSelecionado = obterPerfil(form.nivel);

  const usuarioLogadoEhAdmin =
    perfilAcessoAtual === "ADMINISTRADOR_GERAL" || nivelUsuarioAtual === 1;

  const usuarioEhAtual = (usuario) => {
    return usuario.email?.trim().toLowerCase() === emailUsuarioAtual;
  };

  const limparMensagens = () => {
    setErroPagina("");
    setSucessoPagina("");
    setErroModal("");
    setErroExclusao("");
  };

  const carregarUsuarios = async () => {
    try {
      setCarregando(true);
      setErroPagina("");

      const resposta = await fetch(API_URL);

      if (!resposta.ok) {
        throw new Error("Erro ao buscar usuários do sistema.");
      }

      const dados = await resposta.json();

      setUsuarios(Array.isArray(dados) ? dados.map(normalizarUsuarioApi) : []);
    } catch {
      setErroPagina("Não foi possível carregar os usuários do sistema.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (!usuarioLogadoEhAdmin) {
      window.location.href = "/login";
      return;
    }

    carregarUsuarios();
  }, []);

  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return usuarios.filter((usuario) => {
      if (usuario.ativo === false) {
        return false;
      }

      const perfil = obterPerfil(usuario.nivel);

      const correspondeBusca =
        !termo ||
        usuario.nome.toLowerCase().includes(termo) ||
        usuario.email.toLowerCase().includes(termo) ||
        perfil?.titulo.toLowerCase().includes(termo) ||
        usuario.perfilAcesso?.toLowerCase().includes(termo);

      const correspondePerfil =
        filtroPerfil === "todos" ||
        Number(filtroPerfil) === Number(usuario.nivel);

      const correspondeStatus =
        filtroStatus === "todos" ||
        (filtroStatus === "ativos" && usuario.ativo) ||
        (filtroStatus === "primeiro_acesso" && usuario.primeiroAcesso);

      return correspondeBusca && correspondePerfil && correspondeStatus;
    });
  }, [busca, filtroPerfil, filtroStatus, usuarios]);

  const atualizarCampo = (campo, valor) => {
    setForm((estadoAtual) => ({
      ...estadoAtual,
      [campo]: valor,
    }));
  };

  const atualizarNome = (valor) => {
    atualizarCampo("nome", formatarNome(valor));
  };

  const limparEstadoModal = () => {
    setEtapaModal(1);
    setModoEdicao(false);
    setUsuarioSelecionadoId(null);
    setForm(usuarioInicial);
    setConfirmacaoAutorizacao(false);
    setSenhaAdmin("");
    setConviteGerado(false);
    setSenhaProvisoriaGerada("");
    setMensagemCopia("");
    setErroModal("");
    setSalvando(false);
  };

  const abrirNovoUsuario = () => {
    limparEstadoModal();
    limparMensagens();
    setModalAberto(true);
  };

  const abrirEdicao = (usuario) => {
    if (usuarioEhAtual(usuario)) {
      setErroPagina("Você não pode editar o próprio usuário logado.");
      return;
    }

    if (usuario.ativo === false) {
      setErroPagina("Usuário removido não pode ser editado.");
      return;
    }

    setModoEdicao(true);
    setUsuarioSelecionadoId(usuario.id);

    setForm({
      nome: usuario.nome,
      email: usuario.email,
      nivel: usuario.nivel,
      ativo: usuario.ativo,
      primeiroAcesso: usuario.primeiroAcesso,
    });

    setEtapaModal(1);
    setConfirmacaoAutorizacao(false);
    setSenhaAdmin("");
    setConviteGerado(false);
    setSenhaProvisoriaGerada("");
    setMensagemCopia("");
    limparMensagens();
    setModalAberto(true);
  };

  const fecharModal = () => {
    setModalAberto(false);
    limparEstadoModal();
  };

  const validarDadosUsuario = () => {
    if (!form.nome.trim()) {
      return "Informe o nome completo.";
    }

    if (!nomeValido(form.nome)) {
      return "O nome deve ter pelo menos 3 letras e não pode conter números.";
    }

    if (!form.email.trim()) {
      return "Informe o e-mail do usuário.";
    }

    if (!emailValido(form.email)) {
      return "Informe um e-mail válido.";
    }

    if (!form.nivel) {
      return "Selecione o perfil de operação.";
    }

    const emailNormalizado = form.email.trim().toLowerCase();

    if (emailNormalizado === emailUsuarioAtual) {
      return "Você não pode alterar o próprio usuário logado.";
    }

    const emailJaExiste = usuarios.some((usuario) => {
      return (
        usuario.email.toLowerCase() === emailNormalizado &&
        usuario.id !== usuarioSelecionadoId &&
        usuario.ativo !== false
      );
    });

    if (emailJaExiste) {
      return "Já existe um usuário ativo cadastrado com este e-mail.";
    }

    return "";
  };

  const irParaRevisao = (event) => {
    event.preventDefault();

    const erroValidacao = validarDadosUsuario();

    if (erroValidacao) {
      setErroModal(erroValidacao);
      return;
    }

    setErroModal("");
    setEtapaModal(2);
  };

  const confirmarCriacao = async (event) => {
    event.preventDefault();

    if (!confirmacaoAutorizacao) {
      setErroModal("Confirme que este funcionário está autorizado.");
      return;
    }

    if (!senhaAdmin.trim()) {
      setErroModal("Informe sua senha de administrador.");
      return;
    }

    const perfil = obterPerfil(form.nivel);

    if (!perfil) {
      setErroModal("Perfil de operação inválido.");
      return;
    }

    if (form.email.trim().toLowerCase() === emailUsuarioAtual) {
      setErroModal("Você não pode confirmar alterações no próprio usuário.");
      return;
    }

    try {
      setSalvando(true);
      setErroModal("");
      setMensagemCopia("");
      setSucessoPagina("");

      const dadosParaSalvar = {
        nome: form.nome.trim(),
        email: form.email.trim().toLowerCase(),
        perfil_acesso: perfil.codigo,
        nivel_acesso: Number(form.nivel),
        senha_admin: senhaAdmin.trim(),
        email_admin: emailUsuario,
      };

      const url = modoEdicao ? `${API_URL}${usuarioSelecionadoId}` : API_URL;
      const metodo = modoEdicao ? "PUT" : "POST";

      const resposta = await fetch(url, {
        method: metodo,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          modoEdicao
            ? {
                ...dadosParaSalvar,
                ativo: form.ativo,
              }
            : dadosParaSalvar
        ),
      });

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        throw new Error(dados.detail || "Erro ao salvar usuário.");
      }

      await carregarUsuarios();

      if (modoEdicao) {
        setSucessoPagina("Usuário atualizado com sucesso.");
        fecharModal();
        return;
      }

      setSenhaProvisoriaGerada(dados.senha_provisoria || "");
      setConviteGerado(true);
      setEtapaModal(3);
    } catch (error) {
      setErroModal(error.message || "Não foi possível salvar o usuário.");
    } finally {
      setSalvando(false);
    }
  };

  const copiarSenhaProvisoria = async () => {
    if (!senhaProvisoriaGerada) {
      return;
    }

    try {
      await navigator.clipboard.writeText(senhaProvisoriaGerada);
      setMensagemCopia("Senha provisória copiada.");
    } catch {
      setMensagemCopia("Não foi possível copiar automaticamente.");
    }
  };

  const abrirModalExclusao = (usuario) => {
    if (usuarioEhAtual(usuario)) {
      setErroPagina("Você não pode excluir o próprio usuário logado.");
      return;
    }

    if (usuario.ativo === false) {
      setErroPagina("Este usuário já foi removido da listagem.");
      return;
    }

    limparMensagens();
    setUsuarioParaExcluir(usuario);
    setSenhaAdminExclusao("");
    setModalExclusaoAberto(true);
  };

  const fecharModalExclusao = () => {
    setModalExclusaoAberto(false);
    setUsuarioParaExcluir(null);
    setSenhaAdminExclusao("");
    setErroExclusao("");
    setSalvando(false);
  };

  const confirmarExclusaoUsuario = async (event) => {
    event.preventDefault();

    if (!usuarioParaExcluir) {
      setErroExclusao("Selecione um usuário para excluir.");
      return;
    }

    if (usuarioEhAtual(usuarioParaExcluir)) {
      setErroExclusao("Você não pode excluir o próprio usuário logado.");
      return;
    }

    if (!senhaAdminExclusao.trim()) {
      setErroExclusao("Informe a senha do administrador.");
      return;
    }

    try {
      setSalvando(true);
      setErroPagina("");
      setErroExclusao("");
      setSucessoPagina("");

      const perfil = obterPerfil(usuarioParaExcluir.nivel);

      const resposta = await fetch(`${API_URL}${usuarioParaExcluir.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome: usuarioParaExcluir.nome,
          email: usuarioParaExcluir.email,
          perfil_acesso: perfil?.codigo || usuarioParaExcluir.perfilAcesso,
          nivel_acesso: Number(usuarioParaExcluir.nivel),
          ativo: false,
          senha_admin: senhaAdminExclusao.trim(),
          email_admin: emailUsuario,
        }),
      });

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        throw new Error(dados.detail || "Erro ao excluir usuário.");
      }

      await carregarUsuarios();

      setSucessoPagina("Usuário removido com sucesso.");
      fecharModalExclusao();
    } catch (error) {
      setErroExclusao(error.message || "Não foi possível remover o usuário.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <main className="admin-page">
      <AdminSidebar />

      <section className="admin-main">
        <header className="admin-header">
          <div>
            <span className="page-kicker">Administração</span>
            <h1>Usuários do sistema</h1>
            <p>
              Cadastre e acompanhe os funcionários autorizados a acessar o
              sistema.
            </p>
          </div>

          <button
            type="button"
            className="primary-button"
            onClick={abrirNovoUsuario}
          >
            <FaUserPlus />
            Novo usuário
          </button>
        </header>

        {erroPagina && <div className="message-error">{erroPagina}</div>}

        {sucessoPagina && (
          <div className="message-success">{sucessoPagina}</div>
        )}

        <section className="content-card">
          <div className="table-header">
            <div>
              <span>Contas cadastradas</span>
              <h2>Controle de usuários</h2>
            </div>
          </div>

          <div className="toolbar">
            <label>
              <FaSearch />
              <input
                type="text"
                placeholder="Buscar por nome, e-mail ou perfil"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />
            </label>

            <select
              value={filtroPerfil}
              onChange={(event) => setFiltroPerfil(event.target.value)}
            >
              <option value="todos">Todos os perfis</option>
              <option value="1">Administrador Geral</option>
              <option value="2">Secretaria</option>
              <option value="3">Portaria</option>
            </select>

            <select
              value={filtroStatus}
              onChange={(event) => setFiltroStatus(event.target.value)}
            >
              <option value="todos">Todos os status</option>
              <option value="ativos">Ativos</option>
              <option value="primeiro_acesso">Primeiro acesso pendente</option>
            </select>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Status</th>
                  <th>Primeiro acesso</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {!carregando &&
                  usuariosFiltrados.map((usuario) => {
                    const perfil = obterPerfil(usuario.nivel);
                    const ehUsuarioAtual = usuarioEhAtual(usuario);

                    return (
                      <tr key={usuario.id}>
                        <td className="name-cell">
                          <strong className="user-name">{usuario.nome}</strong>

                          {ehUsuarioAtual && (
                            <span className="current-user-label">Você</span>
                          )}
                        </td>

                        <td>{usuario.email}</td>
                        <td>{perfil?.titulo || usuario.perfilAcesso}</td>

                        <td>
                          <span
                            className={
                              usuario.ativo
                                ? "status active"
                                : "status inactive"
                            }
                          >
                            {usuario.ativo ? <FaCheckCircle /> : <FaBan />}
                            {usuario.ativo ? "Ativo" : "Inativo"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={
                              usuario.primeiroAcesso
                                ? "status warning"
                                : "status neutral"
                            }
                          >
                            {usuario.primeiroAcesso && (
                              <FaExclamationTriangle />
                            )}
                            {usuario.primeiroAcesso ? "Pendente" : "Concluído"}
                          </span>
                        </td>

                        <td>
                          <div className="actions">
                            <button
                              type="button"
                              onClick={() => abrirEdicao(usuario)}
                              disabled={ehUsuarioAtual}
                            >
                              <FaEdit />
                              Editar
                            </button>

                            <button
                              type="button"
                              className="delete-action"
                              onClick={() => abrirModalExclusao(usuario)}
                              disabled={ehUsuarioAtual}
                            >
                              <FaTrash />
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>

            {carregando && (
              <div className="empty-state">Carregando usuários...</div>
            )}

            {!carregando && usuariosFiltrados.length === 0 && (
              <div className="empty-state">Nenhum usuário encontrado.</div>
            )}
          </div>
        </section>
      </section>

      {modalAberto && (
        <div className="modal-backdrop">
          <section className="modal-card">
            <div className="modal-header">
              <div>
                <span>
                  {etapaModal === 1 &&
                    (modoEdicao ? "Editar usuário" : "Novo usuário")}
                  {etapaModal === 2 && "Revisão"}
                  {etapaModal === 3 && "Senha provisória"}
                </span>

                <h2>
                  {etapaModal === 1 &&
                    (modoEdicao ? "Atualizar usuário" : "Cadastrar usuário")}
                  {etapaModal === 2 && "Confirmar acesso"}
                  {etapaModal === 3 && "Usuário criado"}
                </h2>
              </div>

              <button type="button" onClick={fecharModal} aria-label="Fechar">
                <FaTimes />
              </button>
            </div>

            {etapaModal === 1 && (
              <form className="professional-form" onSubmit={irParaRevisao}>
                {erroModal && (
                  <div className="modal-error">
                    <FaExclamationTriangle />
                    <span>{erroModal}</span>
                  </div>
                )}

                <section className="form-section">
                  <div className="form-section-title">
                    <FaUserShield />

                    <div>
                      <span>Identificação</span>
                      <h3>Dados do usuário</h3>
                    </div>
                  </div>

                  <div className="form-row">
                    <label className="field">
                      Nome completo
                      <input
                        type="text"
                        value={form.nome}
                        onChange={(event) => atualizarNome(event.target.value)}
                        placeholder="Digite o nome completo"
                        autoComplete="off"
                      />
                    </label>

                    <label className="field">
                      E-mail
                      <input
                        type="email"
                        value={form.email}
                        onChange={(event) =>
                          atualizarCampo("email", event.target.value)
                        }
                        placeholder="exemplo@email.com"
                        autoComplete="off"
                      />
                    </label>
                  </div>
                </section>

                <section className="form-section">
                  <div className="form-section-title">
                    <FaUserCog />

                    <div>
                      <span>Permissão</span>
                      <h3>Perfil de acesso</h3>
                    </div>
                  </div>

                  <div className="choice-grid">
                    {perfisOperacao.map((perfil) => (
                      <button
                        key={perfil.nivel}
                        type="button"
                        className={
                          Number(form.nivel) === perfil.nivel
                            ? "choice-card selected"
                            : "choice-card"
                        }
                        onClick={() => atualizarCampo("nivel", perfil.nivel)}
                      >
                        <div className="choice-icon">{perfil.icone}</div>
                        <strong>{perfil.titulo}</strong>
                        <p>{perfil.descricao}</p>
                      </button>
                    ))}
                  </div>
                </section>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={fecharModal}
                    disabled={salvando}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={salvando}
                  >
                    Continuar
                  </button>
                </div>
              </form>
            )}

            {etapaModal === 2 && (
              <form className="professional-form" onSubmit={confirmarCriacao}>
                {erroModal && (
                  <div className="modal-error">
                    <FaExclamationTriangle />
                    <span>{erroModal}</span>
                  </div>
                )}

                <section className="review-card">
                  <div className="review-title">
                    <FaClipboardCheck />

                    <div>
                      <span>Revisão</span>
                      <h3>Dados que serão salvos</h3>
                    </div>
                  </div>

                  <dl>
                    <div>
                      <dt>Nome</dt>
                      <dd>{form.nome}</dd>
                    </div>

                    <div>
                      <dt>E-mail</dt>
                      <dd>{form.email}</dd>
                    </div>

                    <div>
                      <dt>Perfil</dt>
                      <dd>{perfilSelecionado?.titulo}</dd>
                    </div>

                    <div>
                      <dt>Status</dt>
                      <dd>{modoEdicao ? "Mantido" : "Ativo"}</dd>
                    </div>
                  </dl>
                </section>

                <section className="security-confirmation">
                  <strong>Confirmação administrativa</strong>

                  <label className="check-line">
                    <input
                      type="checkbox"
                      checked={confirmacaoAutorizacao}
                      onChange={(event) =>
                        setConfirmacaoAutorizacao(event.target.checked)
                      }
                    />
                    Confirmo que este funcionário está autorizado.
                  </label>

                  <label className="field">
                    Senha do administrador
                    <input
                      type="password"
                      value={senhaAdmin}
                      onChange={(event) => setSenhaAdmin(event.target.value)}
                      placeholder="Digite sua senha para confirmar"
                      autoComplete="current-password"
                      disabled={salvando}
                    />
                  </label>
                </section>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setEtapaModal(1)}
                    disabled={salvando}
                  >
                    Voltar
                  </button>

                  <button
                    type="submit"
                    className="primary-button danger-action"
                    disabled={salvando}
                  >
                    <FaPaperPlane />
                    {salvando
                      ? "Salvando..."
                      : modoEdicao
                      ? "Confirmar alteração"
                      : "Confirmar e gerar senha"}
                  </button>
                </div>
              </form>
            )}

            {etapaModal === 3 && conviteGerado && (
              <div className="professional-form">
                <section className="success-card">
                  <FaEnvelope />

                  <div>
                    <span>Usuário criado</span>
                    <h3>{form.email}</h3>
                    <p>O usuário foi criado com primeiro acesso pendente.</p>
                  </div>
                </section>

                {senhaProvisoriaGerada && (
                  <section className="temporary-password-card">
                    <div>
                      <span>Senha provisória</span>
                      <strong>{senhaProvisoriaGerada}</strong>
                    </div>

                    <button type="button" onClick={copiarSenhaProvisoria}>
                      <FaCopy />
                      Copiar
                    </button>
                  </section>
                )}

                {mensagemCopia && (
                  <p className="copy-message">{mensagemCopia}</p>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={fecharModal}
                  >
                    Fechar
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {modalExclusaoAberto && usuarioParaExcluir && (
        <div className="modal-backdrop">
          <section className="delete-modal-card critical-modal">
            <div className="critical-header">
              <div className="critical-icon">
                <FaTrash />
              </div>

              <div>
                <span>Exclusão de usuário</span>
                <h2>Remover usuário</h2>
              </div>

              <button
                type="button"
                onClick={fecharModalExclusao}
                aria-label="Fechar"
                className="critical-close"
              >
                <FaTimes />
              </button>
            </div>

            <form
              className="professional-form"
              onSubmit={confirmarExclusaoUsuario}
            >
              {erroExclusao && (
                <div className="modal-error">
                  <FaExclamationTriangle />
                  <span>{erroExclusao}</span>
                </div>
              )}

              <section className="critical-warning-card">
                <strong>Usuário selecionado</strong>

                <div className="critical-person">
                  <FaTrash />
                  <span>{usuarioParaExcluir.nome}</span>
                </div>
              </section>

              <section className="form-section">
                <div className="form-section-title">
                  <FaShieldAlt />

                  <div>
                    <span>Confirmação administrativa</span>
                    <h3>Senha do administrador</h3>
                  </div>
                </div>

                <label className="field">
                  Senha
                  <input
                    type="password"
                    value={senhaAdminExclusao}
                    onChange={(event) =>
                      setSenhaAdminExclusao(event.target.value)
                    }
                    placeholder="Digite sua senha para confirmar"
                    autoComplete="current-password"
                    disabled={salvando}
                  />
                </label>
              </section>

              <div className="modal-actions critical-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={fecharModalExclusao}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="danger-button"
                  disabled={salvando || !senhaAdminExclusao.trim()}
                >
                  <FaTrash />
                  {salvando ? "Removendo..." : "Remover usuário"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default UsuariosSistema;
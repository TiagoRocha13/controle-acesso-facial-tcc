import { useEffect, useMemo, useState } from "react";
import {
  FaBan,
  FaCheckCircle,
  FaClipboardCheck,
  FaExclamationTriangle,
  FaFingerprint,
  FaIdCard,
  FaSave,
  FaSearch,
  FaShieldAlt,
  FaSyncAlt,
  FaTimes,
  FaTrash,
  FaUserPlus,
  FaUsers,
  FaLink,
} from "react-icons/fa";

import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";
import "./pessoas-autorizadas.css";

const PESSOAS_API = "http://localhost:8000/pessoas";
const VINCULOS_API = "http://localhost:8000/vinculos";

const registroInicial = {
  tipo: "Aluno",
  ativo: true,
};

const perfis = [
  {
    valor: "Aluno",
    titulo: "Aluno",
    buscaLabel: "Buscar aluno matriculado",
    buscaPlaceholder: "Digite nome, RA ou CPF do aluno",
  },
  {
    valor: "Professor",
    titulo: "Professor",
    buscaLabel: "Buscar professor",
    buscaPlaceholder: "Digite nome, RA ou CPF do professor",
  },
  {
    valor: "Funcionário",
    titulo: "Funcionário",
    buscaLabel: "Buscar funcionário",
    buscaPlaceholder: "Digite nome ou CPF do funcionário",
  },
];

function somenteNumeros(valor) {
  return String(valor || "").replace(/\D/g, "");
}

function aplicarMascaraCPF(valor) {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (numeros.length <= 3) return numeros;

  if (numeros.length <= 6) {
    return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
  }

  if (numeros.length <= 9) {
    return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6)}`;
  }

  return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(
    6,
    9
  )}-${numeros.slice(9, 11)}`;
}

function aplicarMascaraRA(valor) {
  return somenteNumeros(valor).slice(0, 13);
}

function obterPerfil(tipo) {
  return perfis.find((perfil) => perfil.valor === tipo) || perfis[0];
}

function obterTipo(registro) {
  return registro?.tipo_vinculo || registro?.tipo || "Aluno";
}

function obterRA(registro) {
  return registro?.ra || registro?.RA || "";
}

function obterCPF(registro) {
  return registro?.cpf || registro?.CPF || "";
}

function obterNome(registro) {
  return registro?.nome || "";
}

function obterBiometria(registro) {
  return registro?.biometria || "Pendente";
}

function obterAcesso(registro) {
  return registro?.acesso || "Bloqueado";
}

function formatarCPFExibicao(cpf) {
  if (!cpf) return "-";
  return aplicarMascaraCPF(cpf);
}

function obterDocumentoPrincipal(registro) {
  const tipo = obterTipo(registro);

  if (tipo === "Funcionário") {
    return formatarCPFExibicao(obterCPF(registro));
  }

  return obterRA(registro) || "-";
}

function formatarDocumentoVinculo(vinculo, tipo) {
  const ra = aplicarMascaraRA(obterRA(vinculo));
  const cpf = formatarCPFExibicao(obterCPF(vinculo));

  if (tipo === "Funcionário") {
    return `CPF: ${cpf}`;
  }

  return `RA: ${ra || "-"} • CPF: ${cpf}`;
}

function obterComplementoVinculo(vinculo, tipo) {
  if (tipo === "Aluno") {
    return `Curso: ${vinculo?.curso || "-"} • Período: ${
      vinculo?.periodo || "-"
    }`;
  }

  if (tipo === "Professor") {
    return `Área: ${vinculo?.area || "-"}`;
  }

  return `Setor: ${vinculo?.setor || "-"} • Cargo: ${vinculo?.cargo || "-"}`;
}

function PessoasAutorizadasAdmin() {
  const [registros, setRegistros] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [filtroVinculo, setFiltroVinculo] = useState("todos");
  const [registroSelecionadoId, setRegistroSelecionadoId] = useState(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [buscandoVinculos, setBuscandoVinculos] = useState(false);
  const [buscaExecutada, setBuscaExecutada] = useState(false);

  const [erroPagina, setErroPagina] = useState("");
  const [sucessoPagina, setSucessoPagina] = useState("");
  const [erroModal, setErroModal] = useState("");
  const [erroExclusao, setErroExclusao] = useState("");

  const [modalAberto, setModalAberto] = useState(false);
  const [form, setForm] = useState(registroInicial);
  const [buscaVinculo, setBuscaVinculo] = useState("");
  const [resultadosVinculo, setResultadosVinculo] = useState([]);
  const [vinculoSelecionado, setVinculoSelecionado] = useState(null);

  const [modalExclusaoAberto, setModalExclusaoAberto] = useState(false);
  const [registroParaRemover, setRegistroParaRemover] = useState(null);
  const [senhaAdminExclusao, setSenhaAdminExclusao] = useState("");

  const emailUsuario =
    localStorage.getItem("usuarioEmail") || "admin@sistema.com";

  const perfilSelecionado = obterPerfil(form.tipo);

  const limparMensagens = () => {
    setErroPagina("");
    setSucessoPagina("");
    setErroModal("");
    setErroExclusao("");
  };

  const carregarRegistros = async () => {
    try {
      setCarregando(true);
      setErroPagina("");

      const resposta = await fetch(`${PESSOAS_API}/`);

      if (!resposta.ok) {
        throw new Error("Erro ao carregar registros.");
      }

      const dados = await resposta.json();

      const lista = Array.isArray(dados)
        ? dados.filter((registro) => registro.ativo !== false)
        : [];

      setRegistros(lista);

      if (lista.length === 0) {
        setRegistroSelecionadoId(null);
        return;
      }

      const selecionadoExiste = lista.some(
        (registro) => registro.id === registroSelecionadoId
      );

      if (!selecionadoExiste) {
        setRegistroSelecionadoId(lista[0].id);
      }
    } catch {
      setErroPagina("Não foi possível carregar os registros.");
    } finally {
      setCarregando(false);
    }
  };

  const buscarVinculos = async (valorBusca, exibirErro = false) => {
    const termoDigitado = String(valorBusca || "").trim();

    if (!termoDigitado) {
      setResultadosVinculo([]);
      setBuscaExecutada(false);
      setErroModal("");
      return;
    }

    try {
      setBuscandoVinculos(true);
      setErroModal("");
      setBuscaExecutada(false);

      const params = new URLSearchParams({
        tipo: form.tipo,
        busca: termoDigitado,
      });

      const resposta = await fetch(`${VINCULOS_API}/?${params.toString()}`);

      let dados = [];

      try {
        dados = await resposta.json();
      } catch {
        dados = [];
      }

      if (!resposta.ok) {
        throw new Error(dados.detail || "Erro ao buscar vínculo.");
      }

      setResultadosVinculo(Array.isArray(dados) ? dados : []);
      setBuscaExecutada(true);
    } catch (error) {
      setResultadosVinculo([]);
      setBuscaExecutada(true);

      if (exibirErro) {
        setErroModal(error.message || "Não foi possível buscar o vínculo.");
      }
    } finally {
      setBuscandoVinculos(false);
    }
  };

  useEffect(() => {
    carregarRegistros();
  }, []);

  useEffect(() => {
    if (!modalAberto) return;

    const termo = buscaVinculo.trim();

    setVinculoSelecionado(null);

    if (!termo) {
      setResultadosVinculo([]);
      setBuscaExecutada(false);
      setErroModal("");
      return;
    }

    const timer = setTimeout(() => {
      buscarVinculos(termo, false);
    }, 250);

    return () => clearTimeout(timer);
  }, [buscaVinculo, form.tipo, modalAberto]);

  const registrosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return registros.filter((registro) => {
      const tipo = obterTipo(registro);
      const ra = obterRA(registro);
      const cpf = obterCPF(registro);

      const buscaValida =
        !termo ||
        obterNome(registro).toLowerCase().includes(termo) ||
        tipo.toLowerCase().includes(termo) ||
        ra?.toLowerCase().includes(termo) ||
        cpf?.toLowerCase().includes(termo) ||
        registro.unidade?.toLowerCase().includes(termo) ||
        obterAcesso(registro).toLowerCase().includes(termo) ||
        obterBiometria(registro).toLowerCase().includes(termo);

      const statusValido =
        filtroStatus === "todos" ||
        (filtroStatus === "liberado" && obterAcesso(registro) === "Liberado") ||
        (filtroStatus === "bloqueado" &&
          obterAcesso(registro) === "Bloqueado") ||
        (filtroStatus === "pendente" &&
          obterBiometria(registro) === "Pendente") ||
        (filtroStatus === "cadastrada" &&
          obterBiometria(registro) === "Cadastrada");

      const vinculoValido =
        filtroVinculo === "todos" || tipo === filtroVinculo;

      return buscaValida && statusValido && vinculoValido;
    });
  }, [busca, filtroStatus, filtroVinculo, registros]);

  const registroSelecionado = useMemo(() => {
    return (
      registros.find((registro) => registro.id === registroSelecionadoId) ||
      registrosFiltrados[0] ||
      null
    );
  }, [registros, registrosFiltrados, registroSelecionadoId]);

  const abrirNovoRegistro = () => {
    limparMensagens();
    setForm({ ...registroInicial });
    setBuscaVinculo("");
    setResultadosVinculo([]);
    setVinculoSelecionado(null);
    setBuscaExecutada(false);
    setModalAberto(true);
  };

  const fecharModal = () => {
    setModalAberto(false);
    setForm({ ...registroInicial });
    setBuscaVinculo("");
    setResultadosVinculo([]);
    setVinculoSelecionado(null);
    setBuscaExecutada(false);
    setErroModal("");
    setSalvando(false);
    setBuscandoVinculos(false);
  };

  const alterarPerfil = (tipo) => {
    setForm((estadoAtual) => ({
      ...estadoAtual,
      tipo,
    }));

    setBuscaVinculo("");
    setResultadosVinculo([]);
    setVinculoSelecionado(null);
    setBuscaExecutada(false);
    setErroModal("");
  };

  const selecionarVinculo = (vinculo) => {
    setVinculoSelecionado(vinculo);
    setErroModal("");
  };

  const validarFormulario = () => {
    if (!vinculoSelecionado?.id) {
      return "Selecione um vínculo institucional.";
    }

    return "";
  };

  const salvarRegistro = async (event) => {
    event.preventDefault();

    const erroValidacao = validarFormulario();

    if (erroValidacao) {
      setErroModal(erroValidacao);
      return;
    }

    try {
      setSalvando(true);
      setErroModal("");
      setErroPagina("");
      setSucessoPagina("");

      const dadosParaSalvar = {
        tipo_vinculo: form.tipo,
        vinculo_id: vinculoSelecionado.id,
        ativo: true,
      };

      const resposta = await fetch(`${PESSOAS_API}/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dadosParaSalvar),
      });

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        throw new Error(dados.detail || "Erro ao salvar registro.");
      }

      await carregarRegistros();

      if (dados.id) {
        setRegistroSelecionadoId(dados.id);
      }

      setSucessoPagina("Registro criado com sucesso.");
      fecharModal();
    } catch (error) {
      setErroModal(error.message || "Não foi possível salvar o registro.");
    } finally {
      setSalvando(false);
    }
  };

  const abrirModalExclusao = (registro) => {
    limparMensagens();
    setRegistroParaRemover(registro);
    setSenhaAdminExclusao("");
    setModalExclusaoAberto(true);
  };

  const fecharModalExclusao = () => {
    setModalExclusaoAberto(false);
    setRegistroParaRemover(null);
    setSenhaAdminExclusao("");
    setErroExclusao("");
    setSalvando(false);
  };

  const removerRegistro = async (event) => {
    event.preventDefault();

    if (!registroParaRemover) {
      setErroExclusao("Selecione um registro para remover.");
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

      const resposta = await fetch(`${PESSOAS_API}/${registroParaRemover.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ativo: false,
          senha_admin: senhaAdminExclusao,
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
        throw new Error(dados.detail || "Erro ao remover registro.");
      }

      await carregarRegistros();

      setSucessoPagina("Registro removido com sucesso.");
      fecharModalExclusao();
    } catch (error) {
      setErroExclusao(error.message || "Não foi possível remover o registro.");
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
            <span className="page-kicker">Gestão biométrica</span>
            <h1>Registros biométricos da FATEC</h1>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="primary-button"
              onClick={abrirNovoRegistro}
            >
              <FaUserPlus />
              Novo registro
            </button>
          </div>
        </header>

        {erroPagina && <div className="message-error">{erroPagina}</div>}

        {sucessoPagina && (
          <div className="message-success">{sucessoPagina}</div>
        )}

        <section className="admin-content-grid">
          <section className="table-card">
            <div className="table-header">
              <div>
                <h2>Registros cadastrados</h2>
                <p>{registrosFiltrados.length} registro(s) encontrado(s)</p>
              </div>

              <button
                type="button"
                className="refresh-button"
                onClick={carregarRegistros}
                disabled={carregando}
              >
                <FaSyncAlt />
                Atualizar
              </button>
            </div>

            <div className="toolbar">
              <label>
                <FaSearch />
                <input
                  type="text"
                  placeholder="Buscar por nome, RA, CPF ou perfil"
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                />
              </label>

              <select
                value={filtroVinculo}
                onChange={(event) => setFiltroVinculo(event.target.value)}
              >
                <option value="todos">Todos os perfis</option>
                <option value="Aluno">Aluno</option>
                <option value="Professor">Professor</option>
                <option value="Funcionário">Funcionário</option>
              </select>

              <select
                value={filtroStatus}
                onChange={(event) => setFiltroStatus(event.target.value)}
              >
                <option value="todos">Todas as situações</option>
                <option value="pendente">Biometria pendente</option>
                <option value="cadastrada">Biometria cadastrada</option>
                <option value="bloqueado">Acesso bloqueado</option>
                <option value="liberado">Acesso liberado</option>
              </select>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Perfil</th>
                    <th>RA</th>
                    <th>Biometria</th>
                    <th>Acesso</th>
                  </tr>
                </thead>

                <tbody>
                  {!carregando &&
                    registrosFiltrados.map((registro) => (
                      <tr
                        key={registro.id}
                        className={
                          registroSelecionado?.id === registro.id
                            ? "selected"
                            : ""
                        }
                        onClick={() => setRegistroSelecionadoId(registro.id)}
                      >
                        <td>
                          <div className="person-cell">
                            <div className="person-avatar">
                              <FaIdCard />
                            </div>

                            <strong>{obterNome(registro)}</strong>
                          </div>
                        </td>

                        <td>{obterTipo(registro)}</td>
                        <td>{obterRA(registro) || "-"}</td>

                        <td>
                          <span
                            className={
                              obterBiometria(registro) === "Cadastrada"
                                ? "status active"
                                : "status warning"
                            }
                          >
                            {obterBiometria(registro) === "Cadastrada" ? (
                              <FaFingerprint />
                            ) : (
                              <FaExclamationTriangle />
                            )}

                            {obterBiometria(registro)}
                          </span>
                        </td>

                        <td>
                          <span
                            className={
                              obterAcesso(registro) === "Liberado"
                                ? "status active"
                                : "status inactive"
                            }
                          >
                            {obterAcesso(registro) === "Liberado" ? (
                              <FaCheckCircle />
                            ) : (
                              <FaBan />
                            )}

                            {obterAcesso(registro)}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>

              {carregando && (
                <div className="empty-state">
                  Carregando registros biométricos...
                </div>
              )}

              {!carregando && registrosFiltrados.length === 0 && (
                <div className="empty-state">
                  Nenhum registro biométrico encontrado.
                </div>
              )}
            </div>
          </section>

          <aside className="detail-panel">
            {registroSelecionado ? (
              <>
                <div className="detail-profile">
                  <div className="detail-avatar">
                    <FaIdCard />
                  </div>

                  <div>
                    <span>Registro selecionado</span>
                    <h2>{obterNome(registroSelecionado)}</h2>
                    <p>{obterTipo(registroSelecionado)}</p>
                  </div>
                </div>

                <div className="detail-info">
                  <div>
                    <span>Nome</span>
                    <strong>{obterNome(registroSelecionado)}</strong>
                  </div>

                  <div>
                    <span>Perfil</span>
                    <strong>{obterTipo(registroSelecionado)}</strong>
                  </div>

                  <div>
                    <span>
                      {obterTipo(registroSelecionado) === "Funcionário"
                        ? "CPF"
                        : "RA"}
                    </span>

                    <strong>
                      {obterDocumentoPrincipal(registroSelecionado)}
                    </strong>
                  </div>

                  <div>
                    <span>CPF</span>
                    <strong>
                      {formatarCPFExibicao(obterCPF(registroSelecionado))}
                    </strong>
                  </div>

                  {registroSelecionado.curso && (
                    <div>
                      <span>Curso</span>
                      <strong>{registroSelecionado.curso}</strong>
                    </div>
                  )}

                  {registroSelecionado.periodo && (
                    <div>
                      <span>Período</span>
                      <strong>{registroSelecionado.periodo}</strong>
                    </div>
                  )}

                  {registroSelecionado.area && (
                    <div>
                      <span>Área</span>
                      <strong>{registroSelecionado.area}</strong>
                    </div>
                  )}

                  {registroSelecionado.setor && (
                    <div>
                      <span>Setor</span>
                      <strong>{registroSelecionado.setor}</strong>
                    </div>
                  )}

                  {registroSelecionado.cargo && (
                    <div>
                      <span>Cargo</span>
                      <strong>{registroSelecionado.cargo}</strong>
                    </div>
                  )}

                  <div>
                    <span>Unidade</span>
                    <strong>
                      {registroSelecionado.unidade || "FATEC Carapicuíba"}
                    </strong>
                  </div>

                  <div>
                    <span>Status de acesso</span>

                    <strong
                      className={
                        obterAcesso(registroSelecionado) === "Liberado"
                          ? "text-success"
                          : "text-danger"
                      }
                    >
                      {obterAcesso(registroSelecionado) === "Liberado" ? (
                        <FaCheckCircle />
                      ) : (
                        <FaBan />
                      )}

                      {obterAcesso(registroSelecionado)}
                    </strong>
                  </div>
                </div>

                <div className="detail-actions">
                  {obterBiometria(registroSelecionado) === "Cadastrada" ? (
                    <div className="biometria-status-card success">
                      <FaFingerprint />
                      Biometria cadastrada.
                    </div>
                  ) : (
                    <div className="biometria-status-card warning">
                      <FaExclamationTriangle />
                      Biometria pendente.
                    </div>
                  )}

                  <button
                    type="button"
                    className="outline-danger"
                    onClick={() => abrirModalExclusao(registroSelecionado)}
                  >
                    <FaTrash />
                    Remover registro
                  </button>
                </div>
              </>
            ) : (
              <div className="no-selection">
                <FaUsers />
                <strong>Nenhum registro selecionado</strong>
              </div>
            )}
          </aside>
        </section>
      </section>

      {modalAberto && (
        <div className="modal-backdrop">
          <section className="modal-card">
            <div className="modal-header">
              <div>
                <span>Novo registro</span>
                <h2>Criar registro biométrico</h2>
              </div>

              <button type="button" onClick={fecharModal} aria-label="Fechar">
                <FaTimes />
              </button>
            </div>

            <form className="professional-form" onSubmit={salvarRegistro}>
              {erroModal && (
                <div className="modal-error">
                  <FaExclamationTriangle />
                  <span>{erroModal}</span>
                </div>
              )}

              <section className="form-section">
                <div className="form-section-title">
                  <FaLink />

                  <div>
                    <span>Vínculo institucional</span>
                    <h3>Origem do registro</h3>
                  </div>
                </div>

                <div className="form-row two-columns">
                  <label className="field">
                    Perfil

                    <select
                      value={form.tipo}
                      onChange={(event) => alterarPerfil(event.target.value)}
                    >
                      <option value="Aluno">Aluno</option>
                      <option value="Professor">Professor</option>
                      <option value="Funcionário">Funcionário</option>
                    </select>
                  </label>

                  <label className="field">
                    Unidade
                    <input type="text" value="FATEC Carapicuíba" disabled />
                  </label>
                </div>

                <label className="field full busca-vinculo-field">
                  {perfilSelecionado.buscaLabel}

                  <div className="vinculo-search-row">
                    <input
                      type="text"
                      value={buscaVinculo}
                      onChange={(event) => setBuscaVinculo(event.target.value)}
                      placeholder={perfilSelecionado.buscaPlaceholder}
                    />

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => buscarVinculos(buscaVinculo, true)}
                      disabled={buscandoVinculos}
                    >
                      <FaSearch />
                      {buscandoVinculos ? "Buscando..." : "Buscar"}
                    </button>
                  </div>
                </label>

                <div className="vinculo-results">
                  {buscandoVinculos && (
                    <div className="vinculo-empty">Buscando...</div>
                  )}

                  {!buscandoVinculos &&
                    resultadosVinculo.length > 0 &&
                    resultadosVinculo.map((vinculo) => (
                      <button
                        key={`${form.tipo}-${vinculo.id}`}
                        type="button"
                        className={
                          vinculoSelecionado?.id === vinculo.id
                            ? "vinculo-card selected"
                            : "vinculo-card"
                        }
                        onClick={() => selecionarVinculo(vinculo)}
                      >
                        <div>
                          <strong>{vinculo.nome}</strong>
                          <span>{form.tipo}</span>
                        </div>

                        <small>
                          {formatarDocumentoVinculo(vinculo, form.tipo)}
                        </small>

                        <small>
                          {obterComplementoVinculo(vinculo, form.tipo)}
                        </small>

                        <small>
                          Unidade: {vinculo.unidade || "FATEC Carapicuíba"}
                        </small>
                      </button>
                    ))}

                  {!buscandoVinculos &&
                    buscaExecutada &&
                    buscaVinculo.trim().length > 0 &&
                    resultadosVinculo.length === 0 &&
                    !vinculoSelecionado && (
                      <div className="vinculo-empty">
                        Nenhum vínculo encontrado.
                      </div>
                    )}
                </div>

                {vinculoSelecionado && (
                  <div className="selected-vinculo-box">
                    <FaClipboardCheck />

                    <div>
                      <span>Vínculo selecionado</span>
                      <strong>{vinculoSelecionado.nome}</strong>

                      <p>
                        {formatarDocumentoVinculo(
                          vinculoSelecionado,
                          form.tipo
                        )}
                      </p>

                      <p>
                        {obterComplementoVinculo(
                          vinculoSelecionado,
                          form.tipo
                        )}
                      </p>

                      <p>
                        Unidade:{" "}
                        {vinculoSelecionado.unidade || "FATEC Carapicuíba"}
                      </p>
                    </div>
                  </div>
                )}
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
                  disabled={salvando || !vinculoSelecionado}
                >
                  <FaSave />
                  {salvando ? "Salvando..." : "Salvar registro"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {modalExclusaoAberto && registroParaRemover && (
        <div className="modal-backdrop">
          <section className="delete-modal-card critical-modal">
            <div className="critical-header">
              <div className="critical-icon">
                <FaTrash />
              </div>

              <div>
                <span>Remoção de registro</span>
                <h2>Remover registro</h2>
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

            <form className="professional-form" onSubmit={removerRegistro}>
              {erroExclusao && (
                <div className="modal-error">
                  <FaExclamationTriangle />
                  <span>{erroExclusao}</span>
                </div>
              )}

              <section className="critical-warning-card">
                <strong>Registro selecionado</strong>

                <div className="critical-person">
                  <FaTrash />
                  <span>{obterNome(registroParaRemover)}</span>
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
                  {salvando ? "Removendo..." : "Remover registro"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default PessoasAutorizadasAdmin;
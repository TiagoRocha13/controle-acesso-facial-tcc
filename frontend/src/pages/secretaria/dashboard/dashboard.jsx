import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSignOutAlt,
  FaSearch,
  FaUserPlus,
  FaTrash,
  FaTimes,
  FaSave,
  FaCheckCircle,
  FaBan,
  FaExclamationTriangle,
  FaCamera,
  FaLock,
  FaIdCard,
  FaUsers,
  FaSyncAlt,
  FaFileAlt,
  FaLink,
  FaClipboardCheck,
  FaEraser,
  FaUserCheck,
} from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./dashboard.css";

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

function formatarCPFExibicao(cpf) {
  const cpfLimpo = somenteNumeros(cpf);

  if (!cpfLimpo) return "-";

  return aplicarMascaraCPF(cpfLimpo);
}

function obterDocumentoPrincipal(registro) {
  const tipo = obterTipo(registro);

  if (tipo === "Funcionário") {
    return formatarCPFExibicao(obterCPF(registro));
  }

  return aplicarMascaraRA(obterRA(registro)) || "-";
}

function obterLabelDocumento(registro) {
  const tipo = obterTipo(registro);

  if (tipo === "Funcionário") {
    return "CPF";
  }

  return "RA";
}

function obterBiometria(registro) {
  return registro?.biometria || registro?.status_biometria || "Pendente";
}

function temLeituraFacial(registro) {
  return obterBiometria(registro) === "Cadastrada";
}

function obterAcesso(registro) {
  return registro?.acesso || registro?.status_acesso || "Bloqueado";
}

function obterUnidade(registro) {
  return registro?.unidade || "FATEC Carapicuíba";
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

function escaparCSV(valor) {
  const texto = String(valor ?? "").replace(/"/g, '""');
  return `"${texto}"`;
}

function DashboardSecretaria() {
  const navigate = useNavigate();

  const [registros, setRegistros] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroPerfil, setFiltroPerfil] = useState("todos");
  const [filtroSituacao, setFiltroSituacao] = useState("todos");
  const [registroSelecionadoId, setRegistroSelecionadoId] = useState(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [buscandoVinculos, setBuscandoVinculos] = useState(false);
  const [buscaExecutada, setBuscaExecutada] = useState(false);

  const [erroPagina, setErroPagina] = useState("");
  const [sucessoPagina, setSucessoPagina] = useState("");
  const [erroModal, setErroModal] = useState("");
  const [erroExclusao, setErroExclusao] = useState("");
  const [erroReleitura, setErroReleitura] = useState("");

  const [modalAberto, setModalAberto] = useState(false);
  const [form, setForm] = useState(registroInicial);
  const [buscaVinculo, setBuscaVinculo] = useState("");
  const [resultadosVinculo, setResultadosVinculo] = useState([]);
  const [vinculoSelecionado, setVinculoSelecionado] = useState(null);

  const [modalExclusaoAberto, setModalExclusaoAberto] = useState(false);

  const [modalReleituraAberto, setModalReleituraAberto] = useState(false);
  const [senhaUsuarioAtual, setSenhaUsuarioAtual] = useState("");

  const nomeUsuario = localStorage.getItem("usuarioNome") || "Secretaria";
  const emailUsuario =
    localStorage.getItem("usuarioEmail") || "secretaria@sistema.com";

  const perfilAcesso = localStorage.getItem("perfilAcesso") || "";
  const nivelUsuario = Number(localStorage.getItem("nivelUsuario") || 0);

  const usuarioAdmin =
    perfilAcesso.toLowerCase() === "administrador" ||
    perfilAcesso.toLowerCase() === "administrador_geral" ||
    perfilAcesso.toLowerCase() === "admin" ||
    nivelUsuario === 1;

  const perfilSelecionado = obterPerfil(form.tipo);

  const limparMensagens = () => {
    setErroPagina("");
    setSucessoPagina("");
    setErroModal("");
    setErroExclusao("");
    setErroReleitura("");
  };

  useEffect(() => {
    if (!sucessoPagina) return;

    const timer = setTimeout(() => {
      setSucessoPagina("");
    }, 3500);

    return () => clearTimeout(timer);
  }, [sucessoPagina]);

  const carregarRegistros = async () => {
    try {
      setCarregando(true);
      setErroPagina("");

      const resposta = await fetch(`${PESSOAS_API}/`);

      if (!resposta.ok) {
        throw new Error("Erro ao carregar registros biométricos.");
      }

      const dados = await resposta.json();

      const lista = Array.isArray(dados)
        ? dados.filter((registro) => registro.ativo !== false)
        : [];

      setRegistros(lista);

      if (lista.length === 0) {
        setRegistroSelecionadoId(null);
      }
    } catch {
      setRegistros([]);
      setRegistroSelecionadoId(null);
      setErroPagina("Não foi possível carregar os registros biométricos.");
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
        throw new Error(
          dados.detail || "Erro ao buscar vínculo institucional."
        );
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
    }, 300);

    return () => clearTimeout(timer);
  }, [buscaVinculo, form.tipo, modalAberto]);

  const registrosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const termoNumerico = somenteNumeros(termo);

    return registros.filter((registro) => {
      const tipo = obterTipo(registro);
      const ra = obterRA(registro);
      const cpf = obterCPF(registro);
      const nome = obterNome(registro);
      const unidade = obterUnidade(registro);

      const correspondeBusca =
        !termo ||
        nome.toLowerCase().includes(termo) ||
        tipo.toLowerCase().includes(termo) ||
        unidade.toLowerCase().includes(termo) ||
        String(ra).toLowerCase().includes(termo) ||
        String(cpf).toLowerCase().includes(termo) ||
        (termoNumerico &&
          (somenteNumeros(ra).includes(termoNumerico) ||
            somenteNumeros(cpf).includes(termoNumerico)));

      const correspondePerfil =
        filtroPerfil === "todos" || tipo === filtroPerfil;

      const correspondeSituacao =
        filtroSituacao === "todos" ||
        obterAcesso(registro) === filtroSituacao ||
        obterBiometria(registro) === filtroSituacao;

      return correspondeBusca && correspondePerfil && correspondeSituacao;
    });
  }, [busca, filtroPerfil, filtroSituacao, registros]);

  useEffect(() => {
    if (carregando) return;

    if (registrosFiltrados.length === 0) {
      setRegistroSelecionadoId(null);
      return;
    }

    const selecionadoAindaExiste = registrosFiltrados.some(
      (registro) => registro.id === registroSelecionadoId
    );

    if (!selecionadoAindaExiste) {
      setRegistroSelecionadoId(registrosFiltrados[0].id);
    }
  }, [carregando, registrosFiltrados, registroSelecionadoId]);

  const registroSelecionado = useMemo(() => {
    return (
      registrosFiltrados.find(
        (registro) => registro.id === registroSelecionadoId
      ) ||
      registrosFiltrados[0] ||
      null
    );
  }, [registrosFiltrados, registroSelecionadoId]);

  const sair = () => {
    localStorage.removeItem("usuarioEmail");
    localStorage.removeItem("usuarioNome");
    localStorage.removeItem("nivelUsuario");
    localStorage.removeItem("perfilAcesso");

    navigate("/login");
  };

  const abrirVisitantes = () => {
    navigate("/secretaria/visitantes");
  };

  const limparFiltros = () => {
    setBusca("");
    setFiltroPerfil("todos");
    setFiltroSituacao("todos");
    setErroPagina("");
  };

  const gerarRelatorio = () => {
    limparMensagens();

    if (registrosFiltrados.length === 0) {
      setErroPagina("Não há registros para gerar relatório.");
      return;
    }

    const cabecalho = [
      "Nome",
      "Perfil",
      "Identificador",
      "Unidade",
      "Biometria",
      "Acesso",
    ];

    const linhas = registrosFiltrados.map((registro) => [
      obterNome(registro),
      obterTipo(registro),
      obterDocumentoPrincipal(registro),
      obterUnidade(registro),
      obterBiometria(registro),
      obterAcesso(registro),
    ]);

    const conteudoCSV = [cabecalho, ...linhas]
      .map((linha) => linha.map(escaparCSV).join(";"))
      .join("\n");

    const blob = new Blob([`\uFEFF${conteudoCSV}`], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const dataAtual = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `relatorio-registros-biometricos-${dataAtual}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    setSucessoPagina("Relatório gerado com sucesso.");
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

  const selecionarVinculo = (vinculo) => {
    setVinculoSelecionado(vinculo);
    setErroModal("");
  };

  const validarFormulario = () => {
    if (!form.tipo) {
      return "Selecione o perfil do registro.";
    }

    if (!vinculoSelecionado?.id) {
      return "Selecione um vínculo institucional.";
    }

    return "";
  };

  const salvarRegistro = async (event) => {
    event.preventDefault();

    if (salvando) return;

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

      fecharModal();

      await carregarRegistros();

      if (dados.id) {
        setRegistroSelecionadoId(dados.id);
      }

      setSucessoPagina("Registro biométrico criado com sucesso.");
    } catch (error) {
      setErroModal(error.message || "Não foi possível salvar o registro.");
    } finally {
      setSalvando(false);
    }
  };

  const abrirModalExclusao = () => {
    if (!usuarioAdmin) {
      setErroPagina("Apenas administrador pode remover registros.");
      return;
    }

    if (!registroSelecionado) {
      setErroPagina("Selecione um registro para remover.");
      return;
    }

    limparMensagens();
    setModalExclusaoAberto(true);
  };

  const fecharModalExclusao = () => {
    setModalExclusaoAberto(false);
    setErroExclusao("");
    setSalvando(false);
  };

  const removerRegistro = async (event) => {
    event.preventDefault();

    if (salvando) return;

    if (!usuarioAdmin) {
      setErroExclusao("Apenas administrador pode remover registros.");
      return;
    }

    if (!registroSelecionado) {
      setErroExclusao("Selecione um registro para remover.");
      return;
    }

    try {
      setSalvando(true);
      setErroExclusao("");
      setErroPagina("");
      setSucessoPagina("");

      const resposta = await fetch(`${PESSOAS_API}/${registroSelecionado.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ativo: false,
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

      fecharModalExclusao();

      const listaAtualizada = registros.filter(
        (registro) => registro.id !== registroSelecionado.id
      );

      setRegistros(listaAtualizada);
      setRegistroSelecionadoId(listaAtualizada[0]?.id || null);
      setSucessoPagina("Registro removido com sucesso.");
    } catch (error) {
      setErroExclusao(error.message || "Não foi possível remover o registro.");
    } finally {
      setSalvando(false);
    }
  };

  const abrirLeituraFacial = () => {
    if (!registroSelecionado) {
      setErroPagina("Selecione um registro para cadastrar a face.");
      return;
    }

    navigate(`/secretaria/cadastro-biometrico/${registroSelecionado.id}`);
  };

  const abrirModalReleituraFacial = () => {
    if (!registroSelecionado) {
      setErroPagina("Selecione um registro para reler a face.");
      return;
    }

    limparMensagens();
    setSenhaUsuarioAtual("");
    setModalReleituraAberto(true);
  };

  const fecharModalReleituraFacial = () => {
    setModalReleituraAberto(false);
    setSenhaUsuarioAtual("");
    setErroReleitura("");
    setSalvando(false);
  };

  const confirmarReleituraFacial = async (event) => {
    event.preventDefault();

    if (salvando) return;

    if (!registroSelecionado) {
      setErroReleitura("Selecione um registro para reler a face.");
      return;
    }

    if (!senhaUsuarioAtual.trim()) {
      setErroReleitura("Digite a senha do usuário atual.");
      return;
    }

    try {
      setSalvando(true);
      setErroReleitura("");
      setErroPagina("");
      setSucessoPagina("");

      const resposta = await fetch(
        `${PESSOAS_API}/${registroSelecionado.id}/biometria/releitura`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email_usuario_atual: emailUsuario,
            senha_usuario_atual: senhaUsuarioAtual,
          }),
        }
      );

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        throw new Error(
          dados.detail || "Não foi possível confirmar a releitura facial."
        );
      }

      fecharModalReleituraFacial();

      navigate(`/secretaria/cadastro-biometrico/${registroSelecionado.id}`);
    } catch (error) {
      setErroReleitura(
        error.message || "Não foi possível confirmar a releitura facial."
      );
    } finally {
      setSalvando(false);
    }
  };

  return (
    <main className="secretaria-page">
      <header className="secretaria-topbar">
        <div className="topbar-brand">
          <img src={logo} alt="Centro Paula Souza" />

          <div>
            <strong>Controle de Acesso - Centro Paula Souza</strong>
            <span>Secretaria</span>
          </div>
        </div>

        <div className="topbar-account">
          <div>
            <strong>{nomeUsuario}</strong>
            <span>{emailUsuario}</span>
          </div>

          <button type="button" onClick={sair}>
            <FaSignOutAlt />
            Sair
          </button>
        </div>
      </header>

      <section className="secretaria-container">
        <section className="page-heading">
          <div>
            <span>Gestão biométrica facial</span>
            <h1>Registros biométricos da FATEC</h1>
          </div>

          <div className="heading-actions">
            <button
              type="button"
              className="secondary-action"
              onClick={abrirVisitantes}
            >
              <FaUserCheck />
              Visitantes
            </button>

            <button
              type="button"
              className="secondary-action"
              onClick={gerarRelatorio}
              disabled={carregando || registrosFiltrados.length === 0}
            >
              <FaFileAlt />
              Gerar relatório
            </button>

            <button
              type="button"
              className="primary-action"
              onClick={abrirNovoRegistro}
            >
              <FaUserPlus />
              Novo registro
            </button>
          </div>
        </section>

        {erroPagina && <div className="message-error">{erroPagina}</div>}

        {sucessoPagina && (
          <div className="message-success">{sucessoPagina}</div>
        )}

        <section className="work-area">
          <section className="list-panel">
            <div className="panel-header">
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
                {carregando ? "Atualizando..." : "Atualizar"}
              </button>
            </div>

            <div className="toolbar">
              <label className="search-field">
                <FaSearch />
                <input
                  type="text"
                  placeholder="Buscar por nome, RA, CPF ou perfil"
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                />
              </label>

              <select
                value={filtroPerfil}
                onChange={(event) => setFiltroPerfil(event.target.value)}
              >
                <option value="todos">Todos os perfis</option>
                <option value="Aluno">Aluno</option>
                <option value="Professor">Professor</option>
                <option value="Funcionário">Funcionário</option>
              </select>

              <select
                value={filtroSituacao}
                onChange={(event) => setFiltroSituacao(event.target.value)}
              >
                <option value="todos">Todas as situações</option>
                <option value="Pendente">Face pendente</option>
                <option value="Cadastrada">Face cadastrada</option>
                <option value="Bloqueado">Acesso bloqueado</option>
                <option value="Liberado">Acesso liberado</option>
              </select>

              <button
                type="button"
                className="clear-button"
                onClick={limparFiltros}
                disabled={
                  !busca &&
                  filtroPerfil === "todos" &&
                  filtroSituacao === "todos"
                }
              >
                <FaEraser />
                Limpar
              </button>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Perfil</th>
                    <th>Identificador</th>
                    <th>Face</th>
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
                          <strong>{obterNome(registro)}</strong>
                        </td>

                        <td>{obterTipo(registro)}</td>
                        <td>{obterDocumentoPrincipal(registro)}</td>

                        <td>
                          <span
                            className={
                              temLeituraFacial(registro)
                                ? "pill success"
                                : "pill warning"
                            }
                          >
                            {obterBiometria(registro)}
                          </span>
                        </td>

                        <td>
                          <span
                            className={
                              obterAcesso(registro) === "Liberado"
                                ? "pill success"
                                : "pill danger"
                            }
                          >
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
                    <span>Perfil</span>
                    <strong>{obterTipo(registroSelecionado)}</strong>
                  </div>

                  <div>
                    <span>{obterLabelDocumento(registroSelecionado)}</span>
                    <strong>
                      {obterDocumentoPrincipal(registroSelecionado)}
                    </strong>
                  </div>

                  <div>
                    <span>Unidade</span>
                    <strong>{obterUnidade(registroSelecionado)}</strong>
                  </div>

                  <div>
                    <span>Face</span>
                    <strong
                      className={
                        temLeituraFacial(registroSelecionado)
                          ? "text-success"
                          : "text-warning"
                      }
                    >
                      {temLeituraFacial(registroSelecionado) ? (
                        <FaCamera />
                      ) : (
                        <FaExclamationTriangle />
                      )}

                      {obterBiometria(registroSelecionado)}
                    </strong>
                  </div>

                  <div>
                    <span>Acesso</span>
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
                  {temLeituraFacial(registroSelecionado) ? (
                    <button
                      type="button"
                      className="secondary-detail-action"
                      onClick={abrirModalReleituraFacial}
                    >
                      <FaCamera />
                      Reler face
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="secondary-detail-action"
                      onClick={abrirLeituraFacial}
                    >
                      <FaCamera />
                      Cadastrar face
                    </button>
                  )}

                  {usuarioAdmin && (
                    <button
                      type="button"
                      className="outline-danger"
                      onClick={abrirModalExclusao}
                    >
                      <FaTrash />
                      Remover registro
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="no-selection">
                <FaUsers />
                <strong>Nenhum registro selecionado</strong>
                <span>Selecione um registro na tabela para ver os detalhes.</span>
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

            <form className="modal-form" onSubmit={salvarRegistro}>
              {erroModal && <div className="modal-error">{erroModal}</div>}

              <section className="form-block">
                <div className="form-title">
                  <FaLink />

                  <div>
                    <span>Vínculo institucional</span>
                    <h3>Origem do registro</h3>
                  </div>
                </div>

                <div className="field-grid">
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
                      className="secondary-action"
                      onClick={() => buscarVinculos(buscaVinculo, true)}
                      disabled={buscandoVinculos || !buscaVinculo.trim()}
                    >
                      <FaSearch />
                      {buscandoVinculos ? "Buscando..." : "Buscar"}
                    </button>
                  </div>
                </label>

                <div className="vinculo-results">
                  {buscandoVinculos && (
                    <div className="vinculo-empty">Buscando vínculo...</div>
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
                  className="secondary-action"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-action"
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

      {modalReleituraAberto && registroSelecionado && (
        <div className="modal-backdrop">
          <section className="modal-card critical-modal-card">
            <div className="modal-header critical-modal-header">
              <div>
                <span>Releitura facial</span>
                <h2>Confirmar nova leitura da face</h2>
              </div>

              <button
                type="button"
                onClick={fecharModalReleituraFacial}
                aria-label="Fechar"
              >
                <FaTimes />
              </button>
            </div>

            <form className="modal-form" onSubmit={confirmarReleituraFacial}>
              {erroReleitura && (
                <div className="modal-error">{erroReleitura}</div>
              )}

              <section className="critical-warning-card">
                <strong>Atenção</strong>

                <div className="critical-person">
                  <FaCamera />
                  <span>{obterNome(registroSelecionado)}</span>
                </div>

                <p className="critical-warning-text">
                  A leitura facial atual será removida para que uma nova face
                  seja cadastrada para este registro.
                </p>
              </section>

              <label className="field">
                Senha do usuário atual
                <div className="password-confirm-row">
                  <FaLock />

                  <input
                    type="password"
                    value={senhaUsuarioAtual}
                    onChange={(event) =>
                      setSenhaUsuarioAtual(event.target.value)
                    }
                    placeholder="Digite sua senha para confirmar"
                    autoComplete="current-password"
                  />
                </div>
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-action"
                  onClick={fecharModalReleituraFacial}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="danger-action-button"
                  disabled={salvando}
                >
                  <FaCamera />
                  {salvando ? "Confirmando..." : "Excluir e reler face"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {modalExclusaoAberto && usuarioAdmin && registroSelecionado && (
        <div className="modal-backdrop">
          <section className="modal-card critical-modal-card">
            <div className="modal-header critical-modal-header">
              <div>
                <span>Remoção de registro</span>
                <h2>Remover registro</h2>
              </div>

              <button
                type="button"
                onClick={fecharModalExclusao}
                aria-label="Fechar"
              >
                <FaTimes />
              </button>
            </div>

            <form className="modal-form" onSubmit={removerRegistro}>
              {erroExclusao && (
                <div className="modal-error">{erroExclusao}</div>
              )}

              <section className="critical-warning-card">
                <strong>Registro selecionado</strong>

                <div className="critical-person">
                  <FaTrash />
                  <span>{obterNome(registroSelecionado)}</span>
                </div>

                <p className="critical-warning-text">
                  O registro será desativado no sistema e deixará de aparecer na
                  lista principal.
                </p>
              </section>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-action"
                  onClick={fecharModalExclusao}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="danger-action-button"
                  disabled={salvando}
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

export default DashboardSecretaria;
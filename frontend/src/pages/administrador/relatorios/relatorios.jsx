import { useEffect, useMemo, useState } from "react";
import {
  FaBroom,
  FaCalendarAlt,
  FaDownload,
  FaExclamationTriangle,
  FaFileAlt,
  FaFilter,
  FaRedo,
  FaSearch,
  FaUserCheck,
  FaUserCog,
  FaUsers,
} from "react-icons/fa";

import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";
import "./relatorios.css";

const API_BASE = "http://localhost:8000";

const RELATORIOS_API = `${API_BASE}/relatorios`;
const USUARIOS_API = `${API_BASE}/usuarios-sistema/`;
const PESSOAS_API = `${API_BASE}/pessoas/`;
const VISITANTES_API = `${API_BASE}/visitantes`;

const TIPOS_RELATORIO = [
  {
    valor: "acessos",
    texto: "Registros de acesso e tentativas",
  },
  {
    valor: "usuarios",
    texto: "Usuários do sistema",
  },
  {
    valor: "visitantes",
    texto: "Visitantes",
  },
  {
    valor: "pessoas",
    texto: "Pessoas autorizadas",
  },
];

const PERIODOS = [
  { valor: "24h", texto: "Últimas 24 horas" },
  { valor: "7d", texto: "Últimos 7 dias" },
  { valor: "30d", texto: "Últimos 30 dias" },
  { valor: "todos", texto: "Todos os registros" },
];

const RESULTADOS = [
  { valor: "Todos", texto: "Todos" },
  { valor: "Liberado", texto: "Liberado" },
  { valor: "Negado", texto: "Negado" },
  { valor: "Erro", texto: "Erro" },
  { valor: "Manual", texto: "Manual" },
];

function normalizarTexto(valor) {
  return String(valor || "").trim().toLowerCase();
}

function obterListaDaResposta(dados, chavesPossiveis = []) {
  if (Array.isArray(dados)) return dados;

  for (const chave of chavesPossiveis) {
    if (Array.isArray(dados?.[chave])) return dados[chave];
  }

  return [];
}

function obterDataValida(valor) {
  if (!valor) return null;

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return null;

  return data;
}

function obterDataRegistroAcesso(registro) {
  if (registro?.criado_em) {
    const data = obterDataValida(registro.criado_em);
    if (data) return data;
  }

  if (registro?.data && registro?.horario) {
    const [dia, mes, ano] = String(registro.data).split("/");
    const textoData = `${ano}-${mes}-${dia}T${registro.horario}`;
    const data = obterDataValida(textoData);

    if (data) return data;
  }

  return null;
}

function obterDataGenerica(item) {
  return (
    obterDataValida(item?.criado_em) ||
    obterDataValida(item?.atualizado_em) ||
    obterDataValida(item?.entrada_real) ||
    obterDataValida(item?.entrada_permitida_de) ||
    obterDataValida(item?.autorizado_em) ||
    null
  );
}

function itemDentroDoPeriodo(item, periodo, tipoRelatorio) {
  if (periodo === "todos") return true;

  const dataRegistro =
    tipoRelatorio === "acessos"
      ? obterDataRegistroAcesso(item)
      : obterDataGenerica(item);

  if (!dataRegistro) return true;

  const agora = new Date();
  const diferencaMs = agora.getTime() - dataRegistro.getTime();
  const umDiaMs = 24 * 60 * 60 * 1000;

  if (periodo === "24h") return diferencaMs <= umDiaMs;
  if (periodo === "7d") return diferencaMs <= 7 * umDiaMs;
  if (periodo === "30d") return diferencaMs <= 30 * umDiaMs;

  return true;
}

function formatarDataHora(valor) {
  if (!valor) return "-";

  const texto = String(valor);

  if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
    const data = texto.slice(0, 10);
    const hora = texto.includes("T")
      ? texto.split("T")[1]?.slice(0, 5)
      : texto.split(" ")[1]?.slice(0, 5);

    const [ano, mes, dia] = data.split("-");

    return `${dia}/${mes}/${ano}${hora ? ` às ${hora}` : ""}`;
  }

  const data = obterDataValida(valor);

  if (!data) return "-";

  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const ano = data.getFullYear();
  const hora = String(data.getHours()).padStart(2, "0");
  const minuto = String(data.getMinutes()).padStart(2, "0");

  return `${dia}/${mes}/${ano} às ${hora}:${minuto}`;
}

function formatarCPF(cpf) {
  const numeros = String(cpf || "").replace(/\D/g, "").slice(0, 11);

  if (!numeros) return "-";

  if (numeros.length <= 3) return numeros;
  if (numeros.length <= 6) return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;

  if (numeros.length <= 9) {
    return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6)}`;
  }

  return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(
    6,
    9
  )}-${numeros.slice(9, 11)}`;
}

function formatarDistancia(valor) {
  if (valor === null || valor === undefined || valor === "") return "-";

  const numero = Number(valor);

  if (Number.isNaN(numero)) return "-";

  return numero.toFixed(4);
}

function obterObservacaoCurta(texto) {
  const valor = String(texto || "-");

  if (valor.length <= 80) return valor;

  return `${valor.slice(0, 80)}...`;
}

function obterStatusAtivo(valor) {
  if (valor === true) return "Ativo";
  if (valor === false) return "Inativo";

  return valor || "-";
}

function obterPrimeiroAcesso(valor) {
  if (valor === true) return "Pendente";
  if (valor === false) return "Concluído";

  return "-";
}

function classeStatus(valor) {
  if (
    valor === "Liberado" ||
    valor === "Autorizado" ||
    valor === "Ativo" ||
    valor === "Cadastrada" ||
    valor === "Concluído" ||
    valor === true
  ) {
    return "status success";
  }

  if (
    valor === "Negado" ||
    valor === "Bloqueado" ||
    valor === "Inativo" ||
    valor === false
  ) {
    return "status danger";
  }

  if (
    valor === "Erro" ||
    valor === "Pendente" ||
    valor === "Aguardando" ||
    valor === "Entrada registrada"
  ) {
    return "status warning";
  }

  return "status info";
}

function ehNaoIdentificado(registro) {
  return (
    registro.resultado === "Negado" &&
    (registro.pessoa_id === null ||
      registro.pessoa_id === undefined ||
      registro.tipo === "-")
  );
}

function normalizarUsuarioRelatorio(usuario) {
  return {
    id: usuario.id,
    nome: usuario.nome || "",
    email: usuario.email || "",
    perfil_acesso: usuario.perfil_acesso || "",
    nivel_acesso: usuario.nivel_acesso ?? usuario.nivel ?? "",
    ativo: Boolean(usuario.ativo),
    primeiro_acesso: Boolean(usuario.primeiro_acesso),
    criado_em: usuario.criado_em || null,
    atualizado_em: usuario.atualizado_em || null,
  };
}

function Relatorios() {
  const [resumoBanco, setResumoBanco] = useState({});
  const [registrosBanco, setRegistrosBanco] = useState([]);
  const [usuariosSistema, setUsuariosSistema] = useState([]);
  const [visitantes, setVisitantes] = useState([]);
  const [pessoasAutorizadas, setPessoasAutorizadas] = useState([]);

  const [tipoRelatorio, setTipoRelatorio] = useState("acessos");
  const [periodo, setPeriodo] = useState("24h");
  const [busca, setBusca] = useState("");
  const [resultadoFiltro, setResultadoFiltro] = useState("Todos");

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const periodoSelecionado = useMemo(() => {
    return PERIODOS.find((item) => item.valor === periodo)?.texto || periodo;
  }, [periodo]);

  const tipoRelatorioSelecionado = useMemo(() => {
    return (
      TIPOS_RELATORIO.find((item) => item.valor === tipoRelatorio)?.texto ||
      tipoRelatorio
    );
  }, [tipoRelatorio]);

  async function buscarLista(endpoint, chavesPossiveis = []) {
    try {
      const resposta = await fetch(endpoint);

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        console.error("Erro ao buscar relatório:", endpoint, resposta.status, dados);
        return [];
      }

      return obterListaDaResposta(dados, chavesPossiveis);
    } catch (error) {
      console.error("Falha ao buscar relatório:", endpoint, error);
      return [];
    }
  }

  async function carregarRelatorio() {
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
          dadosResumo.detail || "Não foi possível carregar os relatórios."
        );
      }

      const [listaUsuarios, listaVisitantes, listaPessoas] = await Promise.all([
        buscarLista(USUARIOS_API),
        buscarLista(VISITANTES_API, ["visitantes", "dados"]),
        buscarLista(PESSOAS_API),
      ]);

      setResumoBanco(dadosResumo.resumo || {});

      setRegistrosBanco(
        Array.isArray(dadosResumo.registros) ? dadosResumo.registros : []
      );

      setUsuariosSistema(
        listaUsuarios
          .map(normalizarUsuarioRelatorio)
          .filter((item) => item?.ativo !== false)
      );

      setVisitantes(listaVisitantes.filter((item) => item?.ativo !== false));

      setPessoasAutorizadas(
        listaPessoas.filter((item) => item?.ativo !== false)
      );
    } catch (error) {
      setErro(error.message || "Erro ao carregar relatórios.");
      setResumoBanco({});
      setRegistrosBanco([]);
      setUsuariosSistema([]);
      setVisitantes([]);
      setPessoasAutorizadas([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarRelatorio();
  }, []);

  const resumoCalculado = useMemo(() => {
    const registrosPeriodo = registrosBanco.filter((registro) =>
      itemDentroDoPeriodo(registro, periodo, "acessos")
    );

    const acessosLiberados = registrosPeriodo.filter(
      (registro) => registro.resultado === "Liberado"
    ).length;

    const naoIdentificados = registrosPeriodo.filter((registro) =>
      ehNaoIdentificado(registro)
    ).length;

    const acessosNegados = registrosPeriodo.filter((registro) => {
      return (
        registro.resultado === "Negado" &&
        registro.pessoa_id !== null &&
        registro.pessoa_id !== undefined &&
        registro.tipo !== "-"
      );
    }).length;

    const errosLeitura = registrosPeriodo.filter(
      (registro) => registro.resultado === "Erro"
    ).length;

    return {
      acessos_liberados: acessosLiberados,
      acessos_negados: acessosNegados,
      nao_identificados: naoIdentificados,
      erros_leitura: errosLeitura,
      total_registros: registrosPeriodo.length,
      pessoas_cadastradas:
        resumoBanco?.pessoas_cadastradas || pessoasAutorizadas.length || 0,
      visitantes: resumoBanco?.visitantes || visitantes.length || 0,
      usuarios_sistema:
        resumoBanco?.usuarios_sistema || usuariosSistema.length || 0,
    };
  }, [
    registrosBanco,
    periodo,
    resumoBanco,
    pessoasAutorizadas,
    visitantes,
    usuariosSistema,
  ]);

  const dadosResumo = useMemo(() => {
    return [
      {
        titulo: "Registros de acesso",
        valor: resumoCalculado.total_registros || 0,
        descricao: "Entradas e tentativas registradas",
        tipo: "info",
        icon: <FaFileAlt />,
      },
      {
        titulo: "Pessoas autorizadas",
        valor: resumoCalculado.pessoas_cadastradas || 0,
        descricao: "Cadastros ativos para acesso",
        tipo: "success",
        icon: <FaUserCheck />,
      },
      {
        titulo: "Visitantes",
        valor: resumoCalculado.visitantes || 0,
        descricao: "Visitantes cadastrados no sistema",
        tipo: "warning",
        icon: <FaUsers />,
      },
      {
        titulo: "Usuários do sistema",
        valor: resumoCalculado.usuarios_sistema || 0,
        descricao: "Contas administrativas cadastradas",
        tipo: "danger",
        icon: <FaUserCog />,
      },
    ];
  }, [resumoCalculado]);

  const dadosRelatorioSelecionado = useMemo(() => {
    if (tipoRelatorio === "usuarios") return usuariosSistema;
    if (tipoRelatorio === "visitantes") return visitantes;
    if (tipoRelatorio === "pessoas") return pessoasAutorizadas;

    return registrosBanco;
  }, [
    tipoRelatorio,
    registrosBanco,
    usuariosSistema,
    visitantes,
    pessoasAutorizadas,
  ]);

  const dadosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca);

    return dadosRelatorioSelecionado.filter((item) => {
      if (!itemDentroDoPeriodo(item, periodo, tipoRelatorio)) {
        return false;
      }

      if (
        tipoRelatorio === "acessos" &&
        resultadoFiltro !== "Todos" &&
        item.resultado !== resultadoFiltro
      ) {
        return false;
      }

      if (termo) {
        const campos = Object.values(item).map(normalizarTexto).join(" ");

        if (!campos.includes(termo)) {
          return false;
        }
      }

      return true;
    });
  }, [
    dadosRelatorioSelecionado,
    periodo,
    tipoRelatorio,
    resultadoFiltro,
    busca,
  ]);

  const filtrosAtivos = useMemo(() => {
    const ativos = [];

    if (tipoRelatorio !== "acessos") {
      ativos.push(`Relatório: ${tipoRelatorioSelecionado}`);
    }

    if (periodo !== "24h") {
      ativos.push(`Período: ${periodoSelecionado}`);
    }

    if (tipoRelatorio === "acessos" && resultadoFiltro !== "Todos") {
      ativos.push(`Resultado: ${resultadoFiltro}`);
    }

    if (busca.trim()) {
      ativos.push(`Busca: ${busca.trim()}`);
    }

    return ativos;
  }, [
    tipoRelatorio,
    tipoRelatorioSelecionado,
    periodo,
    periodoSelecionado,
    resultadoFiltro,
    busca,
  ]);

  function limparFiltros() {
    setTipoRelatorio("acessos");
    setPeriodo("24h");
    setBusca("");
    setResultadoFiltro("Todos");
  }

  function obterColunasTabela() {
    if (tipoRelatorio === "usuarios") {
      return [
        "Nome",
        "E-mail",
        "Perfil",
        "Nível",
        "Status",
        "Primeiro acesso",
        "Criado em",
        "Atualizado em",
      ];
    }

    if (tipoRelatorio === "visitantes") {
      return [
        "Nome",
        "Documento",
        "Tipo",
        "Responsável",
        "Entrada permitida",
        "Saída permitida",
        "Entrada real",
        "Saída real",
        "Status",
        "Criado em",
      ];
    }

    if (tipoRelatorio === "pessoas") {
      return [
        "Nome",
        "Perfil",
        "RA",
        "CPF",
        "Biometria",
        "Acesso",
        "Unidade",
        "Status",
      ];
    }

    return [
      "Nome",
      "Tipo",
      "Resultado",
      "Distância",
      "Data",
      "Horário",
      "Dispositivo",
      "Observação",
    ];
  }

  function obterLinhaTabela(item) {
    if (tipoRelatorio === "usuarios") {
      return [
        item.nome || "-",
        item.email || "-",
        item.perfil_acesso || "-",
        item.nivel_acesso ?? "-",
        obterStatusAtivo(item.ativo),
        obterPrimeiroAcesso(item.primeiro_acesso),
        formatarDataHora(item.criado_em),
        formatarDataHora(item.atualizado_em),
      ];
    }

    if (tipoRelatorio === "visitantes") {
      return [
        item.nome || "-",
        `${item.tipo_documento || "-"} ${item.documento || ""}`.trim(),
        item.tipo_visitante || "-",
        item.responsavel_nome || "-",
        formatarDataHora(item.entrada_permitida_de),
        formatarDataHora(item.saida_permitida_ate),
        formatarDataHora(item.entrada_real),
        formatarDataHora(item.saida_real),
        item.status || "-",
        formatarDataHora(item.criado_em),
      ];
    }

    if (tipoRelatorio === "pessoas") {
      return [
        item.nome || "-",
        item.tipo_vinculo || item.tipo || "-",
        item.ra || "-",
        formatarCPF(item.cpf),
        item.biometria || "Pendente",
        item.acesso || "Bloqueado",
        item.unidade || "FATEC Carapicuíba",
        obterStatusAtivo(item.ativo !== false),
      ];
    }

    return [
      item.nome || "Pessoa não identificada",
      item.tipo || "-",
      item.resultado || "-",
      formatarDistancia(item.distancia),
      item.data || "-",
      item.horario || "-",
      item.dispositivo || "-",
      obterObservacaoCurta(item.observacao),
    ];
  }

  function exportarRelatorio() {
    const colunas = obterColunasTabela();

    const linhas = [
      ["Tipo de relatório", "Período", ...colunas],
      ...dadosFiltrados.map((item) => [
        tipoRelatorioSelecionado,
        periodoSelecionado,
        ...obterLinhaTabela(item),
      ]),
    ];

    const csv = linhas
      .map((linha) =>
        linha
          .map((valor) => `"${String(valor ?? "").replaceAll('"', '""')}"`)
          .join(";")
      )
      .join("\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });

    const nomeArquivo = `relatorio-${tipoRelatorio}-${periodo}.csv`;
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = nomeArquivo;
    link.click();

    URL.revokeObjectURL(url);
  }

  const colunasTabela = obterColunasTabela();

  return (
    <main className="admin-page">
      <AdminSidebar />

      <section className="admin-main">
        <div className="relatorios-main">
          <header className="relatorios-header">
            <div>
              <span>Administração</span>
              <h1>Relatórios</h1>
              <p>
                Gere relatórios de acessos, tentativas de entrada, usuários do
                sistema, visitantes e pessoas autorizadas.
              </p>
            </div>

            <div className="relatorios-header-actions">
              <button
                type="button"
                className="reload-button"
                onClick={carregarRelatorio}
                disabled={carregando}
              >
                <FaRedo />
                {carregando ? "Atualizando..." : "Atualizar"}
              </button>

              <button
                type="button"
                className="export-button"
                onClick={exportarRelatorio}
                disabled={carregando || dadosFiltrados.length === 0}
              >
                <FaDownload />
                Gerar relatório CSV
              </button>
            </div>
          </header>

          <section className="filters-section compact">
            <div className="filters-header">
              <div>
                <span>Gerador de relatórios</span>
                <h2>Escolha o tipo de relatório</h2>
              </div>

              <button
                type="button"
                className="clear-filter-button"
                onClick={limparFiltros}
                disabled={carregando}
              >
                <FaBroom />
                Limpar filtros
              </button>
            </div>

            <div className="filters-grid">
              <div className="filter-field">
                <label htmlFor="tipo-relatorio">Tipo de relatório</label>

                <div className="filter-control">
                  <FaFileAlt />
                  <select
                    id="tipo-relatorio"
                    value={tipoRelatorio}
                    onChange={(event) => {
                      setTipoRelatorio(event.target.value);
                      setResultadoFiltro("Todos");
                    }}
                  >
                    {TIPOS_RELATORIO.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.texto}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

            

<div className="filter-field">
  <label htmlFor="busca-relatorio">Buscar</label>

  <div className="filter-control">
    <FaSearch />
    <input
      id="busca-relatorio"
      type="text"
      placeholder="Buscar no relatório selecionado..."
      value={busca}
      onChange={(event) => setBusca(event.target.value)}
    />
  </div>
</div>
         

              <div className="filter-field">
                <label htmlFor="periodo-relatorio">Período</label>

                <div className="filter-control">
                  <FaCalendarAlt />
                  <select
                    id="periodo-relatorio"
                    value={periodo}
                    onChange={(event) => setPeriodo(event.target.value)}
                  >
                    {PERIODOS.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.texto}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {tipoRelatorio === "acessos" && (
                <div className="filter-field">
                  <label htmlFor="resultado-relatorio">Resultado</label>

                  <div className="filter-control">
                    <FaFilter />
                    <select
                      id="resultado-relatorio"
                      value={resultadoFiltro}
                      onChange={(event) =>
                        setResultadoFiltro(event.target.value)
                      }
                    >
                      {RESULTADOS.map((item) => (
                        <option key={item.valor} value={item.valor}>
                          {item.texto}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {filtrosAtivos.length > 0 && (
              <div className="active-filters">
                {filtrosAtivos.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            )}
          </section>

          {erro && (
            <section className="relatorios-error">
              <FaExclamationTriangle />
              <strong>{erro}</strong>
            </section>
          )}

          <section className="summary-grid">
            {dadosResumo.map((item) => (
              <article
                key={item.titulo}
                className={`summary-card ${item.tipo}`}
              >
                <div className="summary-icon">{item.icon}</div>

                <div>
                  <span>{item.titulo}</span>
                  <strong>{carregando ? "..." : item.valor}</strong>
                  <p>{item.descricao}</p>
                </div>
              </article>
            ))}
          </section>

          <section className="table-section">
            <header className="table-header">
              <div>
                <span>Relatório selecionado</span>
                <h2>{tipoRelatorioSelecionado}</h2>
                <p>
                  {carregando
                    ? "Carregando registros..."
                    : `${dadosFiltrados.length} registro(s) encontrado(s).`}
                </p>
              </div>
            </header>

            <div className="table-wrapper">
              <table className="relatorios-table">
                <thead>
                  <tr>
                    {colunasTabela.map((coluna) => (
                      <th key={coluna}>{coluna}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {carregando ? (
                    <tr>
                      <td colSpan={colunasTabela.length} className="empty-cell">
                        Carregando relatório...
                      </td>
                    </tr>
                  ) : dadosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={colunasTabela.length} className="empty-cell">
                        Nenhum registro encontrado com os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    dadosFiltrados.map((item, index) => {
                      const linha = obterLinhaTabela(item);

                      return (
                        <tr key={item.id || index}>
                          {linha.map((valor, colunaIndex) => {
                            const nomeColuna = colunasTabela[colunaIndex];

                            if (
                              nomeColuna === "Resultado" ||
                              nomeColuna === "Status" ||
                              nomeColuna === "Biometria" ||
                              nomeColuna === "Acesso" ||
                              nomeColuna === "Primeiro acesso"
                            ) {
                              return (
                                <td key={`${item.id || index}-${nomeColuna}`}>
                                  <span className={classeStatus(valor)}>
                                    {valor || "-"}
                                  </span>
                                </td>
                              );
                            }

                            if (colunaIndex === 0) {
                              return (
                                <td key={`${item.id || index}-${nomeColuna}`}>
                                  <strong>{valor || "-"}</strong>
                                </td>
                              );
                            }

                            return (
                              <td
                                key={`${item.id || index}-${nomeColuna}`}
                                title={String(valor || "")}
                              >
                                {valor || "-"}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

export default Relatorios;
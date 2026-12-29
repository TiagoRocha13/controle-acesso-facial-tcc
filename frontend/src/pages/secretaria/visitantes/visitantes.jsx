import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaBan,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaDoorClosed,
  FaDoorOpen,
  FaEdit,
  FaExclamationTriangle,
  FaIdCard,
  FaInfoCircle,
  FaLock,
  FaSave,
  FaSearch,
  FaShieldAlt,
  FaSignOutAlt,
  FaSyncAlt,
  FaTimes,
  FaTrash,
  FaUserCheck,
  FaUserPlus,
} from "react-icons/fa";

import logo from "../../../assets/logo.png";
import "./visitantes.css";

const VISITANTES_API = "http://localhost:8000/visitantes";

const tiposDocumento = ["CPF", "RG", "CNH", "PASSAPORTE", "RNE", "OUTRO"];

const tiposVisitante = [
  "Visitante ocasional",
  "Aluno de outra unidade",
  "Responsável por aluno",
  "Familiar de aluno",
  "Palestrante",
  "Professor convidado",
  "Prestador de serviço",
  "Fornecedor",
  "Entregador",
  "Convidado institucional",
  "Participante de evento acadêmico",
  "Representante de empresa",
  "Candidato a processo seletivo",
  "Visitante técnico",
  "Manutenção predial",
  "Equipe terceirizada",
  "Fiscalização",
  "Visitante administrativo",
  "Outro",
];

const responsaveisInternos = [
  "Direção",
  "Coordenação",
  "Secretaria",
  "Portaria",
  "Professor responsável",
  "Setor administrativo",
];

const setoresVinculados = [
  "Diretoria",
  "Secretaria Acadêmica",
  "Coordenação ADS",
  "Coordenação Gestão Empresarial",
  "Laboratórios",
  "Biblioteca",
  "Administrativo",
  "Portaria",
];

function obterDataHoje() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterFormularioInicial() {
  return {
    nome: "",
    tipoDocumento: "CPF",
    documento: "",
    tipoVisitante: "Visitante ocasional",
    motivoVisita: "",
    responsavelNome: "Secretaria",
    responsavelTipo: "Setor interno",
    setor: "Secretaria Acadêmica",

    entradaPermitidaData: obterDataHoje(),
    entradaPermitidaHora: "08:00",

    saidaPermitidaData: obterDataHoje(),
    saidaPermitidaHora: "22:00",

    observacao: "",
  };
}

function somenteNumeros(valor) {
  return String(valor || "").replace(/\D/g, "");
}

function somenteLetrasNumeros(valor) {
  return String(valor || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
}

function normalizarTipoDocumento(tipo) {
  if (tipo === "Passaporte") return "PASSAPORTE";
  if (tipo === "Outro") return "OUTRO";

  return String(tipo || "").toUpperCase();
}

function formatarDocumento(tipoDocumento, valor) {
  const tipo = normalizarTipoDocumento(tipoDocumento);

  if (tipo === "CPF") {
    const numeros = somenteNumeros(valor).slice(0, 11);

    return numeros
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
  }

  if (tipo === "RG") {
    const numeros = somenteNumeros(valor).slice(0, 9);

    return numeros
      .replace(/^(\d{2})(\d)/, "$1.$2")
      .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
  }

  if (tipo === "CNH") {
    return somenteNumeros(valor).slice(0, 11);
  }

  if (tipo === "PASSAPORTE" || tipo === "RNE") {
    return somenteLetrasNumeros(valor).slice(0, 12);
  }

  return String(valor || "").slice(0, 30);
}

function obterPlaceholderDocumento(tipoDocumento) {
  const tipo = normalizarTipoDocumento(tipoDocumento);

  if (tipo === "CPF") return "000.000.000-00";
  if (tipo === "RG") return "00.000.000-0";
  if (tipo === "CNH") return "00000000000";
  if (tipo === "PASSAPORTE") return "AB123456";
  if (tipo === "RNE") return "A12345678";

  return "Digite o documento";
}

function documentoValido(tipoDocumento, documento) {
  const tipo = normalizarTipoDocumento(tipoDocumento);
  const valor = String(documento || "").trim();

  if (!valor) return false;

  if (tipo === "CPF") return somenteNumeros(valor).length === 11;
  if (tipo === "RG") return somenteNumeros(valor).length >= 8;
  if (tipo === "CNH") return somenteNumeros(valor).length === 11;
  if (tipo === "PASSAPORTE") return somenteLetrasNumeros(valor).length >= 6;
  if (tipo === "RNE") return somenteLetrasNumeros(valor).length >= 6;

  return valor.length >= 3;
}

function extrairData(valor) {
  if (!valor) return "";

  const texto = String(valor);

  if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
    return texto.slice(0, 10);
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return "";

  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function extrairHora(valor) {
  if (!valor) return "";

  const texto = String(valor);

  if (texto.includes("T")) {
    const hora = texto.split("T")[1]?.slice(0, 5);
    if (/^\d{2}:\d{2}$/.test(hora)) return hora;
  }

  if (/^\d{2}:\d{2}/.test(texto)) {
    return texto.slice(0, 5);
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return "";

  const hora = String(data.getHours()).padStart(2, "0");
  const minuto = String(data.getMinutes()).padStart(2, "0");

  return `${hora}:${minuto}`;
}

function montarDataHora(data, hora) {
  if (!data || !hora) return null;

  return `${data}T${hora}:00`;
}

function obterTimestampLocal(data, hora) {
  if (!data || !hora) return null;

  const dataHora = new Date(`${data}T${hora}:00`).getTime();

  if (Number.isNaN(dataHora)) return null;

  return dataHora;
}

function formatarDataBrasileira(dataIso) {
  if (!dataIso) return "-";

  const data = extrairData(dataIso);

  if (!data) return "-";

  const [ano, mes, dia] = data.split("-");

  return `${dia}/${mes}/${ano}`;
}

function formatarDataHora(valor) {
  if (!valor) return "-";

  const data = extrairData(valor);
  const hora = extrairHora(valor);

  if (!data && !hora) return "-";

  return `${formatarDataBrasileira(data)}${hora ? ` às ${hora}` : ""}`;
}

function obterStatusExibicao(status) {
  if (status === "Entrada registrada") return "Dentro";
  if (status === "Saida registrada") return "Saiu";

  return status || "-";
}

function obterClasseStatus(status) {
  if (status === "Autorizado") return "status active";
  if (status === "Entrada registrada") return "status active";
  if (status === "Saida registrada") return "status neutral";
  if (status === "Aguardando") return "status warning";
  if (status === "Negado") return "status inactive";
  if (status === "Expirado") return "status inactive";
  if (status === "Cancelado") return "status inactive";
  if (status === "Atrasado") return "status inactive";

  return "status neutral";
}

function obterIconeStatus(status) {
  if (status === "Autorizado") return <FaCheckCircle />;
  if (status === "Entrada registrada") return <FaDoorOpen />;
  if (status === "Saida registrada") return <FaDoorClosed />;
  if (status === "Aguardando") return <FaExclamationTriangle />;
  if (status === "Negado") return <FaBan />;

  return <FaIdCard />;
}

function converterApiParaTela(item) {
  return {
    ...item,
    tipoDocumento: item.tipo_documento || "CPF",
    tipoVisitante: item.tipo_visitante || "Visitante ocasional",
    motivoVisita: item.motivo_visita || "",
    responsavelNome: item.responsavel_nome || "",
    responsavelTipo: item.responsavel_tipo || "",
    entradaPermitidaData: extrairData(item.entrada_permitida_de),
    entradaPermitidaHora: extrairHora(item.entrada_permitida_de),
    saidaPermitidaData: extrairData(item.saida_permitida_ate),
    saidaPermitidaHora: extrairHora(item.saida_permitida_ate),
  };
}

function montarPayloadVisitante(form) {
  const entradaPermitida = montarDataHora(
    form.entradaPermitidaData,
    form.entradaPermitidaHora
  );

  const saidaPermitida = montarDataHora(
    form.saidaPermitidaData,
    form.saidaPermitidaHora
  );

  return {
    nome: form.nome.trim(),
    documento: formatarDocumento(form.tipoDocumento, form.documento),
    tipo_documento: normalizarTipoDocumento(form.tipoDocumento),
    tipo_visitante: form.tipoVisitante,
    responsavel_nome: form.responsavelNome,
    responsavel_tipo: form.responsavelTipo?.trim() || null,
    setor: form.setor || null,
    motivo_visita: form.motivoVisita.trim(),
    entrada_permitida_de: entradaPermitida,
    entrada_permitida_ate: entradaPermitida,
    saida_permitida_ate: saidaPermitida,
    observacao: form.observacao?.trim() || null,
  };
}

function VisitanteForm({
  form,
  erro,
  modo,
  atualizarCampo,
  atualizarTipoDocumento,
  atualizarDocumento,
  onSubmit,
  onCancel,
  onDelete,
}) {
  const titulo =
    modo === "novo" ? "Cadastrar novo visitante" : "Editar visitante";

  const subtitulo =
    modo === "novo"
      ? "Preencha os dados essenciais para controle de entrada."
      : "Atualize os dados do cadastro temporário.";

  const textoBotao =
    modo === "novo" ? "Salvar visitante" : "Salvar alterações";

  return (
    <section className="modal-card visitor-modal-card">
      <div className="modal-header visitor-modal-header">
        <div>
          <span>{modo === "novo" ? "Novo visitante" : "Editar visitante"}</span>
          <h2>{titulo}</h2>
          <p>{subtitulo}</p>
        </div>

        <button type="button" onClick={onCancel} aria-label="Fechar">
          <FaTimes />
        </button>
      </div>

      <form className="visitor-form clean-visitor-form" onSubmit={onSubmit}>
        {erro && (
          <div className="modal-error">
            <FaExclamationTriangle />
            <span>{erro}</span>
          </div>
        )}

        <div className="visitor-form-grid">
          <section className="visitor-form-card visitor-form-card-main">
            <div className="visitor-card-title">
              <FaIdCard />
              <div>
                <span>Identificação</span>
                <strong>Dados do visitante</strong>
              </div>
            </div>

            <div className="visitor-fields-grid">
              <label className="field field-large">
                Nome completo
                <input
                  type="text"
                  value={form.nome}
                  onChange={(event) =>
                    atualizarCampo("nome", event.target.value)
                  }
                  placeholder="Ex: João da Silva"
                  autoComplete="off"
                />
              </label>

              <label className="field">
                Tipo de documento
                <select
                  value={form.tipoDocumento}
                  onChange={(event) =>
                    atualizarTipoDocumento(event.target.value)
                  }
                >
                  {tiposDocumento.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                Documento
                <input
                  type="text"
                  value={form.documento}
                  onChange={(event) => atualizarDocumento(event.target.value)}
                  placeholder={obterPlaceholderDocumento(form.tipoDocumento)}
                  autoComplete="off"
                />
              </label>

              <label className="field field-large">
                Tipo de visitante
                <select
                  value={form.tipoVisitante}
                  onChange={(event) =>
                    atualizarCampo("tipoVisitante", event.target.value)
                  }
                >
                  {tiposVisitante.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field field-full">
                Motivo da visita
                <textarea
                  value={form.motivoVisita}
                  onChange={(event) =>
                    atualizarCampo("motivoVisita", event.target.value)
                  }
                  placeholder="Ex: Reunião com a coordenação, entrega de documento, manutenção, palestra..."
                  rows="2"
                />
              </label>
            </div>
          </section>

          <section className="visitor-form-card">
            <div className="visitor-card-title">
              <FaUserCheck />
              <div>
                <span>Responsável</span>
                <strong>Vínculo interno</strong>
              </div>
            </div>

            <div className="visitor-fields-grid small-grid">
              <label className="field">
                Responsável interno
                <select
                  value={form.responsavelNome}
                  onChange={(event) =>
                    atualizarCampo("responsavelNome", event.target.value)
                  }
                >
                  {responsaveisInternos.map((responsavel) => (
                    <option key={responsavel} value={responsavel}>
                      {responsavel}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                Tipo responsável
                <input
                  type="text"
                  value={form.responsavelTipo}
                  onChange={(event) =>
                    atualizarCampo("responsavelTipo", event.target.value)
                  }
                  placeholder="Ex: Setor interno"
                />
              </label>

              <label className="field field-full">
                Setor vinculado
                <select
                  value={form.setor}
                  onChange={(event) =>
                    atualizarCampo("setor", event.target.value)
                  }
                >
                  {setoresVinculados.map((setor) => (
                    <option key={setor} value={setor}>
                      {setor}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="visitor-form-card">
            <div className="visitor-card-title">
              <FaCalendarAlt />
              <div>
                <span>Permissão</span>
                <strong>Entrada e saída permitidas</strong>
              </div>
            </div>

            <div className="visitor-fields-grid small-grid">
              <label className="field">
                Data da entrada
                <input
                  type="date"
                  value={form.entradaPermitidaData}
                  onChange={(event) =>
                    atualizarCampo("entradaPermitidaData", event.target.value)
                  }
                />
              </label>

              <label className="field">
                Hora da entrada
                <input
                  type="time"
                  value={form.entradaPermitidaHora}
                  onChange={(event) =>
                    atualizarCampo("entradaPermitidaHora", event.target.value)
                  }
                />
              </label>

              <label className="field">
                Data da saída
                <input
                  type="date"
                  value={form.saidaPermitidaData}
                  onChange={(event) =>
                    atualizarCampo("saidaPermitidaData", event.target.value)
                  }
                />
              </label>

              <label className="field">
                Hora da saída
                <input
                  type="time"
                  value={form.saidaPermitidaHora}
                  onChange={(event) =>
                    atualizarCampo("saidaPermitidaHora", event.target.value)
                  }
                />
              </label>
            </div>
          </section>

          <section className="visitor-form-card visitor-form-card-note">
            <div className="visitor-card-title">
              <FaClock />
              <div>
                <span>Observação</span>
                <strong>Informação adicional</strong>
              </div>
            </div>

            <label className="field">
              Observação
              <textarea
                value={form.observacao}
                onChange={(event) =>
                  atualizarCampo("observacao", event.target.value)
                }
                placeholder="Opcional"
                rows="2"
              />
            </label>

            <div className="visit-summary">
              <span>Resumo</span>
              <strong>
                Entrada: {formatarDataBrasileira(form.entradaPermitidaData)} às{" "}
                {form.entradaPermitidaHora || "--:--"} · Saída:{" "}
                {formatarDataBrasileira(form.saidaPermitidaData)} às{" "}
                {form.saidaPermitidaHora || "--:--"}
              </strong>
            </div>
          </section>
        </div>

        <div className="modal-actions split-actions">
          {modo === "editar" && (
            <button
              type="button"
              className="danger-link-button"
              onClick={onDelete}
            >
              <FaTrash />
              Excluir visitante
            </button>
          )}

          <div>
            <button type="button" className="secondary-button" onClick={onCancel}>
              Cancelar
            </button>

            <button type="submit" className="primary-button">
              <FaSave />
              {textoBotao}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

function VisitantesSecretaria() {
  const navigate = useNavigate();

  const [visitantes, setVisitantes] = useState([]);
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [carregando, setCarregando] = useState(false);

  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [mensagemErro, setMensagemErro] = useState("");

  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [modalAcessoAberto, setModalAcessoAberto] = useState(false);
  const [modalExclusaoAberto, setModalExclusaoAberto] = useState(false);
  const [modalInfoStatusAberto, setModalInfoStatusAberto] = useState(false);

  const [form, setForm] = useState(obterFormularioInicial);
  const [visitanteSelecionado, setVisitanteSelecionado] = useState(null);

  const [senhaAcesso, setSenhaAcesso] = useState("");
  const [observacaoAcesso, setObservacaoAcesso] = useState("");
  const [senhaAdminExclusao, setSenhaAdminExclusao] = useState("");

  const [erroModal, setErroModal] = useState("");
  const [erroAcesso, setErroAcesso] = useState("");
  const [erroExclusao, setErroExclusao] = useState("");

  const nomeUsuario = localStorage.getItem("usuarioNome") || "Secretaria";
  const emailUsuario =
    localStorage.getItem("usuarioEmail") || "secretaria@sistema.com";

  const perfilAcesso = localStorage.getItem("perfilAcesso") || "";
  const nivelUsuario = Number(localStorage.getItem("nivelUsuario") || 0);

  const podeGerenciarAcesso =
    perfilAcesso.toLowerCase() === "administrador" ||
    perfilAcesso.toLowerCase() === "administrador_geral" ||
    perfilAcesso.toLowerCase() === "admin" ||
    perfilAcesso.toLowerCase() === "operador_secretaria" ||
    nivelUsuario === 1 ||
    nivelUsuario === 2;

  const podeExcluir =
    perfilAcesso.toLowerCase() === "administrador" ||
    perfilAcesso.toLowerCase() === "administrador_geral" ||
    perfilAcesso.toLowerCase() === "admin" ||
    nivelUsuario === 1;

  const visitantesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return visitantes.filter((visitante) => {
      const camposBusca = [
        visitante.nome,
        visitante.tipo_documento,
        visitante.documento,
        visitante.tipo_visitante,
        visitante.motivo_visita,
        visitante.responsavel_nome,
        visitante.responsavel_tipo,
        visitante.setor,
        visitante.status,
        visitante.autorizado_por,
        visitante.negado_por,
        visitante.observacao,
        visitante.motivo_negacao,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const correspondeBusca = !termo || camposBusca.includes(termo);
      const correspondeStatus =
        statusFiltro === "todos" || visitante.status === statusFiltro;

      return correspondeBusca && correspondeStatus;
    });
  }, [busca, statusFiltro, visitantes]);

  useEffect(() => {
    carregarVisitantes();
  }, []);

  useEffect(() => {
    if (!mensagemSucesso) return;

    const timer = setTimeout(() => {
      setMensagemSucesso("");
    }, 3500);

    return () => clearTimeout(timer);
  }, [mensagemSucesso]);

  async function tratarResposta(resposta, mensagemPadrao) {
    let dados = {};

    try {
      dados = await resposta.json();
    } catch {
      dados = {};
    }

    if (!resposta.ok) {
      throw new Error(dados.detail || mensagemPadrao);
    }

    return dados;
  }

  async function carregarVisitantes() {
    try {
      setCarregando(true);
      setMensagemErro("");

      const resposta = await fetch(VISITANTES_API);
      const dados = await tratarResposta(
        resposta,
        "Não foi possível carregar os visitantes."
      );

      const lista = Array.isArray(dados) ? dados : dados.visitantes || [];

      setVisitantes(lista.map(converterApiParaTela));
    } catch (error) {
      setMensagemErro(error.message || "Erro ao carregar visitantes.");
      setVisitantes([]);
    } finally {
      setCarregando(false);
    }
  }

  function sair() {
    localStorage.removeItem("usuarioEmail");
    localStorage.removeItem("usuarioNome");
    localStorage.removeItem("nivelUsuario");
    localStorage.removeItem("perfilAcesso");

    navigate("/login");
  }

  function voltarSecretaria() {
    navigate("/secretaria");
  }

  function limparMensagens() {
    setMensagemSucesso("");
    setMensagemErro("");
    setErroModal("");
    setErroAcesso("");
    setErroExclusao("");
  }

  function atualizarCampo(campo, valor) {
    setForm((estadoAtual) => ({
      ...estadoAtual,
      [campo]: valor,
    }));
  }

  function atualizarTipoDocumento(valor) {
    setForm((estadoAtual) => ({
      ...estadoAtual,
      tipoDocumento: valor,
      documento: formatarDocumento(valor, estadoAtual.documento),
    }));
  }

  function atualizarDocumento(valor) {
    setForm((estadoAtual) => ({
      ...estadoAtual,
      documento: formatarDocumento(estadoAtual.tipoDocumento, valor),
    }));
  }

  function limparForm() {
    setForm(obterFormularioInicial());
    setVisitanteSelecionado(null);
    setSenhaAcesso("");
    setObservacaoAcesso("");
    setSenhaAdminExclusao("");
    setErroModal("");
    setErroAcesso("");
    setErroExclusao("");
  }

  function fecharModais() {
    setModalNovoAberto(false);
    setModalEditarAberto(false);
    setModalAcessoAberto(false);
    setModalExclusaoAberto(false);
    setModalInfoStatusAberto(false);
    limparForm();
  }

  function fecharModalInformacoes() {
    setModalInfoStatusAberto(false);
    setVisitanteSelecionado(null);
  }

  function abrirNovoVisitante() {
    limparMensagens();
    setForm(obterFormularioInicial());
    setVisitanteSelecionado(null);
    setModalNovoAberto(true);
  }

  function abrirEditarVisitante(visitante) {
    limparMensagens();

    setVisitanteSelecionado(visitante);
    setForm({
      nome: visitante.nome || "",
      tipoDocumento: visitante.tipo_documento || "CPF",
      documento: formatarDocumento(
        visitante.tipo_documento || "CPF",
        visitante.documento || ""
      ),
      tipoVisitante: visitante.tipo_visitante || "Visitante ocasional",
      motivoVisita: visitante.motivo_visita || "",
      responsavelNome: visitante.responsavel_nome || "Secretaria",
      responsavelTipo: visitante.responsavel_tipo || "Setor interno",
      setor: visitante.setor || "Secretaria Acadêmica",

      entradaPermitidaData:
        extrairData(visitante.entrada_permitida_de) || obterDataHoje(),
      entradaPermitidaHora:
        extrairHora(visitante.entrada_permitida_de) || "08:00",

      saidaPermitidaData:
        extrairData(visitante.saida_permitida_ate) ||
        extrairData(visitante.entrada_permitida_de) ||
        obterDataHoje(),
      saidaPermitidaHora:
        extrairHora(visitante.saida_permitida_ate) || "22:00",

      observacao: visitante.observacao || "",
    });

    setModalEditarAberto(true);
  }

  function abrirGerenciarAcesso(visitante) {
    limparMensagens();

    if (!podeGerenciarAcesso) {
      setMensagemErro("Seu usuário não possui permissão para gerenciar acessos.");
      return;
    }

    setVisitanteSelecionado(visitante);
    setSenhaAcesso("");
    setObservacaoAcesso("");
    setErroAcesso("");
    setModalAcessoAberto(true);
  }

  function abrirInfoStatus(visitante) {
    limparMensagens();
    setVisitanteSelecionado(visitante);
    setModalInfoStatusAberto(true);
  }

  function abrirExclusaoPelaEdicao() {
    if (!podeExcluir) {
      setErroModal("Apenas administrador pode excluir visitantes.");
      return;
    }

    if (!visitanteSelecionado) {
      setErroModal("Selecione um visitante para excluir.");
      return;
    }

    setSenhaAdminExclusao("");
    setErroExclusao("");
    setModalEditarAberto(false);
    setModalExclusaoAberto(true);
  }

  function fecharModalExclusao() {
    setModalExclusaoAberto(false);
    setSenhaAdminExclusao("");
    setErroExclusao("");

    if (visitanteSelecionado) {
      setModalEditarAberto(true);
    }
  }

  function validarFormulario() {
    if (!form.nome.trim()) return "Informe o nome completo do visitante.";
    if (!form.tipoDocumento.trim()) return "Selecione o tipo de documento.";
    if (!form.documento.trim()) return "Informe o documento.";

    if (!documentoValido(form.tipoDocumento, form.documento)) {
      return `Informe um ${form.tipoDocumento} válido.`;
    }

    if (!form.tipoVisitante.trim()) return "Selecione o tipo de visitante.";
    if (!form.motivoVisita.trim()) return "Informe o motivo da visita.";

    if (form.motivoVisita.trim().length < 5) {
      return "Descreva melhor o motivo da visita.";
    }

    if (!form.responsavelNome.trim()) return "Selecione o responsável interno.";
    if (!form.setor.trim()) return "Selecione o setor vinculado.";

    if (!form.entradaPermitidaData) return "Informe a data da entrada permitida.";
    if (!form.entradaPermitidaHora) return "Informe a hora da entrada permitida.";
    if (!form.saidaPermitidaData) return "Informe a data da saída permitida.";
    if (!form.saidaPermitidaHora) return "Informe a hora da saída permitida.";

    const entradaTimestamp = obterTimestampLocal(
      form.entradaPermitidaData,
      form.entradaPermitidaHora
    );

    const saidaTimestamp = obterTimestampLocal(
      form.saidaPermitidaData,
      form.saidaPermitidaHora
    );

    if (!entradaTimestamp || !saidaTimestamp) {
      return "Informe data e hora válidas para entrada e saída.";
    }

    if (saidaTimestamp <= entradaTimestamp) {
      return "A saída permitida precisa ser depois da entrada permitida.";
    }

    return "";
  }

  async function salvarNovoVisitante(event) {
    event.preventDefault();

    const erro = validarFormulario();

    if (erro) {
      setErroModal(erro);
      return;
    }

    try {
      setErroModal("");

      const resposta = await fetch(VISITANTES_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(montarPayloadVisitante(form)),
      });

      await tratarResposta(resposta, "Não foi possível cadastrar o visitante.");

      setMensagemSucesso(`Visitante ${form.nome} cadastrado com sucesso.`);
      fecharModais();
      carregarVisitantes();
    } catch (error) {
      setErroModal(error.message || "Erro ao cadastrar visitante.");
    }
  }

  async function salvarEdicaoVisitante(event) {
    event.preventDefault();

    const erro = validarFormulario();

    if (erro) {
      setErroModal(erro);
      return;
    }

    if (!visitanteSelecionado) {
      setErroModal("Selecione um visitante para editar.");
      return;
    }

    try {
      setErroModal("");

      const resposta = await fetch(
        `${VISITANTES_API}/${visitanteSelecionado.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(montarPayloadVisitante(form)),
        }
      );

      await tratarResposta(resposta, "Não foi possível atualizar o visitante.");

      setMensagemSucesso(`Visitante ${form.nome} atualizado com sucesso.`);
      fecharModais();
      carregarVisitantes();
    } catch (error) {
      setErroModal(error.message || "Erro ao atualizar visitante.");
    }
  }

  async function registrarDecisaoAcesso(novoStatus) {
    if (!visitanteSelecionado) {
      setErroAcesso("Selecione um visitante para gerenciar o acesso.");
      return;
    }

    if (!podeGerenciarAcesso) {
      setErroAcesso("Seu usuário não possui permissão para gerenciar acessos.");
      return;
    }

    if (!senhaAcesso.trim()) {
      setErroAcesso("Informe sua senha para confirmar a decisão.");
      return;
    }

    if (novoStatus === "Negado" && !observacaoAcesso.trim()) {
      setErroAcesso("Informe o motivo da recusa de entrada.");
      return;
    }

    try {
      setErroAcesso("");

      const endpoint =
        novoStatus === "Autorizado"
          ? `${VISITANTES_API}/${visitanteSelecionado.id}/autorizar`
          : `${VISITANTES_API}/${visitanteSelecionado.id}/negar`;

      const resposta = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          usuario_nome: nomeUsuario,
          usuario_email: emailUsuario,
          senha: senhaAcesso,
          observacao:
            observacaoAcesso.trim() ||
            (novoStatus === "Autorizado"
              ? "Entrada autorizada pela secretaria."
              : "Entrada negada pela secretaria."),
        }),
      });

      await tratarResposta(resposta, "Não foi possível registrar a decisão.");

      setMensagemSucesso(
        novoStatus === "Autorizado"
          ? `Entrada de ${visitanteSelecionado.nome} autorizada.`
          : `Entrada de ${visitanteSelecionado.nome} recusada.`
      );

      fecharModais();
      carregarVisitantes();
    } catch (error) {
      setErroAcesso(error.message || "Erro ao registrar decisão.");
    }
  }

  async function registrarEntrada(visitante) {
    try {
      setMensagemErro("");

      const resposta = await fetch(`${VISITANTES_API}/${visitante.id}/entrada`, {
        method: "PATCH",
      });

      await tratarResposta(resposta, "Não foi possível registrar a entrada.");

      setMensagemSucesso(`Entrada de ${visitante.nome} registrada.`);
      setModalInfoStatusAberto(false);
      setVisitanteSelecionado(null);
      carregarVisitantes();
    } catch (error) {
      setMensagemErro(error.message || "Erro ao registrar entrada.");
    }
  }

  async function registrarSaida(visitante) {
    try {
      setMensagemErro("");

      const resposta = await fetch(`${VISITANTES_API}/${visitante.id}/saida`, {
        method: "PATCH",
      });

      await tratarResposta(resposta, "Não foi possível registrar a saída.");

      setMensagemSucesso(`Saída de ${visitante.nome} registrada.`);
      setModalInfoStatusAberto(false);
      setVisitanteSelecionado(null);
      carregarVisitantes();
    } catch (error) {
      setMensagemErro(error.message || "Erro ao registrar saída.");
    }
  }

  async function confirmarExclusaoVisitante(event) {
    event.preventDefault();

    if (!podeExcluir) {
      setErroExclusao("Apenas administrador pode excluir visitantes.");
      return;
    }

    if (!visitanteSelecionado) {
      setErroExclusao("Selecione um visitante para excluir.");
      return;
    }

    if (!senhaAdminExclusao.trim()) {
      setErroExclusao("Informe a senha do administrador.");
      return;
    }

    try {
      setErroExclusao("");

      const resposta = await fetch(
        `${VISITANTES_API}/${visitanteSelecionado.id}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            senha: senhaAdminExclusao,
            usuario_nome: nomeUsuario,
            usuario_email: emailUsuario,
          }),
        }
      );

      await tratarResposta(resposta, "Não foi possível remover o visitante.");

      setMensagemSucesso(`Visitante ${visitanteSelecionado.nome} removido.`);
      fecharModais();
      carregarVisitantes();
    } catch (error) {
      setErroExclusao(error.message || "Erro ao remover visitante.");
    }
  }

  return (
    <main className="secretaria-page visitantes-secretaria-page">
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
        <header className="admin-header secretaria-visitor-header">
          <div>
            <span className="page-kicker">Controle de visitantes</span>
            <h1>Visitantes</h1>
            <p>
              Cadastre, acompanhe, autorize, recuse e registre entradas ou
              saídas temporárias da unidade.
            </p>
          </div>

          <div className="visitor-header-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={voltarSecretaria}
            >
              <FaArrowLeft />
              Voltar
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={abrirNovoVisitante}
            >
              <FaUserPlus />
              Novo visitante
            </button>
          </div>
        </header>

        {mensagemErro && (
          <div className="message-error">
            <FaExclamationTriangle />
            <span>{mensagemErro}</span>

            <button
              type="button"
              onClick={() => setMensagemErro("")}
              aria-label="Fechar mensagem"
              title="Fechar"
            >
              <FaTimes />
            </button>
          </div>
        )}

        {mensagemSucesso && (
          <div className="message-success">
            <FaCheckCircle />
            <span>{mensagemSucesso}</span>

            <button
              type="button"
              onClick={() => setMensagemSucesso("")}
              aria-label="Fechar mensagem"
              title="Fechar"
            >
              <FaTimes />
            </button>
          </div>
        )}

        <section className="content-card">
          <div className="table-header table-header-with-action">
            <div>
              <span>Acessos temporários</span>
              <h2>Visitantes cadastrados</h2>
              <p>
                {carregando
                  ? "Carregando visitantes..."
                  : `${visitantesFiltrados.length} visitante(s) encontrado(s)`}
              </p>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={carregarVisitantes}
              disabled={carregando}
            >
              <FaSyncAlt />
              {carregando ? "Atualizando..." : "Atualizar"}
            </button>
          </div>

          <div className="visitor-toolbar">
            <label>
              <FaSearch />
              <input
                type="text"
                placeholder="Buscar por nome, documento, tipo, setor, motivo ou status"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />
            </label>

            <select
              value={statusFiltro}
              onChange={(event) => setStatusFiltro(event.target.value)}
            >
              <option value="todos">Todos os status</option>
              <option value="Aguardando">Aguardando</option>
              <option value="Autorizado">Autorizados</option>
              <option value="Negado">Negados</option>
              <option value="Entrada registrada">Dentro da unidade</option>
              <option value="Saida registrada">Saída registrada</option>
              <option value="Expirado">Expirados</option>
              <option value="Atrasado">Atrasados</option>
              <option value="Cancelado">Cancelados</option>
            </select>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Visitante</th>
                  <th>Documento</th>
                  <th>Responsável</th>
                  <th>Entrada permitida</th>
                  <th>Saída permitida</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {visitantesFiltrados.map((visitante) => (
                  <tr key={visitante.id}>
                    <td>
                      <strong className="visitor-name">
                        {visitante.nome || "-"}
                      </strong>
                      <small>{visitante.tipo_visitante || "-"}</small>
                    </td>

                    <td>
                      <strong>{visitante.tipo_documento || "-"}</strong>
                      <small>{visitante.documento || "-"}</small>
                    </td>

                    <td>
                      <strong>{visitante.responsavel_nome || "-"}</strong>
                      <small>
                        {visitante.setor || visitante.responsavel_tipo || "-"}
                      </small>
                    </td>

                    <td>{formatarDataHora(visitante.entrada_permitida_de)}</td>

                    <td>{formatarDataHora(visitante.saida_permitida_ate)}</td>

                    <td>
                      <button
                        type="button"
                        className="status-clickable"
                        onClick={() => abrirInfoStatus(visitante)}
                        title="Ver informações do status"
                      >
                        <span className={obterClasseStatus(visitante.status)}>
                          {obterIconeStatus(visitante.status)}
                          {obterStatusExibicao(visitante.status)}
                        </span>
                      </button>
                    </td>

                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          onClick={() => abrirInfoStatus(visitante)}
                          title="Ver informações completas"
                        >
                          <FaInfoCircle />
                          Detalhes
                        </button>

                        <button
                          type="button"
                          onClick={() => abrirEditarVisitante(visitante)}
                        >
                          <FaEdit />
                          Editar
                        </button>

                        <button
                          type="button"
                          className="authorize-action"
                          onClick={() => abrirGerenciarAcesso(visitante)}
                          disabled={!podeGerenciarAcesso}
                          title="Autorizar ou negar"
                        >
                          <FaUserCheck />
                          Decidir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!carregando && visitantesFiltrados.length === 0 && (
              <div className="empty-state">Nenhum visitante encontrado.</div>
            )}

            {carregando && (
              <div className="empty-state">Carregando visitantes...</div>
            )}
          </div>
        </section>
      </section>

      {modalNovoAberto && (
        <div className="modal-backdrop">
          <VisitanteForm
            modo="novo"
            form={form}
            erro={erroModal}
            atualizarCampo={atualizarCampo}
            atualizarTipoDocumento={atualizarTipoDocumento}
            atualizarDocumento={atualizarDocumento}
            onSubmit={salvarNovoVisitante}
            onCancel={fecharModais}
          />
        </div>
      )}

      {modalEditarAberto && visitanteSelecionado && (
        <div className="modal-backdrop">
          <VisitanteForm
            modo="editar"
            form={form}
            erro={erroModal}
            atualizarCampo={atualizarCampo}
            atualizarTipoDocumento={atualizarTipoDocumento}
            atualizarDocumento={atualizarDocumento}
            onSubmit={salvarEdicaoVisitante}
            onCancel={fecharModais}
            onDelete={abrirExclusaoPelaEdicao}
          />
        </div>
      )}

      {modalAcessoAberto && visitanteSelecionado && (
        <div className="modal-backdrop">
          <section className="modal-card">
            <div className="modal-header">
              <div>
                <span>Decisão de acesso</span>
                <h2>{visitanteSelecionado.nome}</h2>
              </div>

              <button type="button" onClick={fecharModais} aria-label="Fechar">
                <FaTimes />
              </button>
            </div>

            <div className="visitor-form compact-form">
              {erroAcesso && (
                <div className="modal-error">
                  <FaExclamationTriangle />
                  <span>{erroAcesso}</span>
                </div>
              )}

              <section className="detail-grid compact-detail">
                <article>
                  <span>Status atual</span>
                  <strong>
                    {obterStatusExibicao(visitanteSelecionado.status)}
                  </strong>
                </article>

                <article>
                  <span>Documento</span>
                  <strong>
                    {visitanteSelecionado.tipo_documento || "-"}{" "}
                    {visitanteSelecionado.documento || "-"}
                  </strong>
                </article>

                <article>
                  <span>Tipo visitante</span>
                  <strong>{visitanteSelecionado.tipo_visitante || "-"}</strong>
                </article>

                <article>
                  <span>Responsável</span>
                  <strong>{visitanteSelecionado.responsavel_nome || "-"}</strong>
                </article>

                <article>
                  <span>Entrada permitida</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.entrada_permitida_de)}
                  </strong>
                </article>

                <article>
                  <span>Saída permitida</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.saida_permitida_ate)}
                  </strong>
                </article>
              </section>

              <label className="field">
                Observação da decisão
                <textarea
                  value={observacaoAcesso}
                  onChange={(event) => setObservacaoAcesso(event.target.value)}
                  placeholder="Informe uma observação. Obrigatório para negar entrada."
                  rows="3"
                />
              </label>

              <label className="field">
                Senha do usuário atual
                <div className="password-confirm-row">
                  <FaLock />

                  <input
                    type="password"
                    value={senhaAcesso}
                    onChange={(event) => setSenhaAcesso(event.target.value)}
                    placeholder="Digite sua senha para confirmar"
                    autoComplete="current-password"
                  />
                </div>
              </label>

              <div className="modal-actions access-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={fecharModais}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="danger-button"
                  onClick={() => registrarDecisaoAcesso("Negado")}
                >
                  <FaBan />
                  Negar entrada
                </button>

                <button
                  type="button"
                  className="success-button"
                  onClick={() => registrarDecisaoAcesso("Autorizado")}
                >
                  <FaUserCheck />
                  Autorizar entrada
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {modalInfoStatusAberto && visitanteSelecionado && (
        <div className="modal-backdrop">
          <section className="modal-card visitor-info-modal">
            <div className="modal-header">
              <div>
                <span>Informações do visitante</span>
                <h2>{visitanteSelecionado.nome}</h2>
              </div>

              <button
                type="button"
                onClick={fecharModalInformacoes}
                aria-label="Fechar"
              >
                <FaTimes />
              </button>
            </div>

            <div className="visitor-form compact-form">
              <section className="detail-grid compact-detail">
                <article>
                  <span>Status</span>
                  <strong>
                    {obterStatusExibicao(visitanteSelecionado.status)}
                  </strong>
                </article>

                <article>
                  <span>Documento</span>
                  <strong>
                    {visitanteSelecionado.tipo_documento || "-"}{" "}
                    {visitanteSelecionado.documento || "-"}
                  </strong>
                </article>

                <article>
                  <span>Tipo de visitante</span>
                  <strong>{visitanteSelecionado.tipo_visitante || "-"}</strong>
                </article>

                <article>
                  <span>Responsável</span>
                  <strong>{visitanteSelecionado.responsavel_nome || "-"}</strong>
                </article>

                <article>
                  <span>Tipo responsável</span>
                  <strong>{visitanteSelecionado.responsavel_tipo || "-"}</strong>
                </article>

                <article>
                  <span>Setor</span>
                  <strong>{visitanteSelecionado.setor || "-"}</strong>
                </article>

                <article>
                  <span>Entrada permitida</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.entrada_permitida_de)}
                  </strong>
                </article>

                <article>
                  <span>Saída permitida</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.saida_permitida_ate)}
                  </strong>
                </article>

                <article>
                  <span>Entrada real</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.entrada_real)}
                  </strong>
                </article>

                <article>
                  <span>Saída real</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.saida_real)}
                  </strong>
                </article>

                <article>
                  <span>Autorizado por</span>
                  <strong>{visitanteSelecionado.autorizado_por || "-"}</strong>
                </article>

                <article>
                  <span>Autorizado em</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.autorizado_em)}
                  </strong>
                </article>

                <article>
                  <span>Negado por</span>
                  <strong>{visitanteSelecionado.negado_por || "-"}</strong>
                </article>

                <article>
                  <span>Negado em</span>
                  <strong>{formatarDataHora(visitanteSelecionado.negado_em)}</strong>
                </article>

                <article>
                  <span>Criado em</span>
                  <strong>{formatarDataHora(visitanteSelecionado.criado_em)}</strong>
                </article>

                <article>
                  <span>Atualizado em</span>
                  <strong>
                    {formatarDataHora(visitanteSelecionado.atualizado_em)}
                  </strong>
                </article>
              </section>

              <section className="info-note-card">
                <FaInfoCircle />

                <div>
                  <span>Motivo / observação</span>
                  <p>
                    {visitanteSelecionado.motivo_negacao ||
                      visitanteSelecionado.observacao ||
                      visitanteSelecionado.motivo_visita ||
                      "Sem observação registrada."}
                  </p>
                </div>
              </section>

              <div className="modal-actions access-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={fecharModalInformacoes}
                >
                  Fechar
                </button>

                <button
                  type="button"
                  className="success-button"
                  onClick={() => registrarEntrada(visitanteSelecionado)}
                  disabled={visitanteSelecionado.status !== "Autorizado"}
                  title={
                    visitanteSelecionado.status === "Autorizado"
                      ? "Registrar entrada real do visitante"
                      : "A entrada só pode ser registrada quando o visitante estiver autorizado"
                  }
                >
                  <FaDoorOpen />
                  Registrar entrada
                </button>

                <button
                  type="button"
                  className="danger-button"
                  onClick={() => registrarSaida(visitanteSelecionado)}
                  disabled={visitanteSelecionado.status !== "Entrada registrada"}
                  title={
                    visitanteSelecionado.status === "Entrada registrada"
                      ? "Registrar saída real do visitante"
                      : "A saída só pode ser registrada depois da entrada"
                  }
                >
                  <FaDoorClosed />
                  Registrar saída
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {modalExclusaoAberto && visitanteSelecionado && (
        <div className="modal-backdrop">
          <section className="delete-modal-card critical-modal">
            <div className="critical-header">
              <div className="critical-icon">
                <FaTrash />
              </div>

              <div>
                <span>Exclusão de visitante</span>
                <h2>Remover visitante</h2>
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
              className="visitor-form compact-form"
              onSubmit={confirmarExclusaoVisitante}
            >
              {erroExclusao && (
                <div className="modal-error">
                  <FaExclamationTriangle />
                  <span>{erroExclusao}</span>
                </div>
              )}

              <section className="critical-warning-card">
                <strong>Visitante selecionado</strong>

                <div className="critical-person">
                  <FaTrash />
                  <span>{visitanteSelecionado.nome}</span>
                </div>

                <p>
                  Esta ação remove o cadastro temporário da listagem de
                  visitantes.
                </p>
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
                  <div className="password-confirm-row">
                    <FaLock />

                    <input
                      type="password"
                      value={senhaAdminExclusao}
                      onChange={(event) =>
                        setSenhaAdminExclusao(event.target.value)
                      }
                      placeholder="Digite sua senha para confirmar"
                      autoComplete="current-password"
                    />
                  </div>
                </label>
              </section>

              <div className="modal-actions critical-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={fecharModalExclusao}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="danger-button"
                  disabled={!senhaAdminExclusao.trim()}
                >
                  <FaTrash />
                  Remover visitante
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default VisitantesSecretaria;
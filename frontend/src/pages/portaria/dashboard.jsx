import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaBan,
  FaCamera,
  FaCheckCircle,
  FaDoorClosed,
  FaDoorOpen,
  FaExclamationTriangle,
  FaIdCard,
  FaInfoCircle,
  FaPlus,
  FaSave,
  FaSearch,
  FaSignOutAlt,
  FaTimes,
  FaTimesCircle,
  FaUserCircle,
  FaUsers,
  FaUserShield,
  FaWifi,
} from "react-icons/fa";

import "./dashboard.css";

const PESSOAS_API = "http://localhost:8000/pessoas";
const PORTARIA_API = "http://localhost:8000/portaria";
const VISITANTES_API = "http://localhost:8000/visitantes";

const INTERVALO_VERIFICACAO_MS = 4000;
const PAUSA_APOS_RESULTADO_MS = 7000;
const TEMPO_NOTIFICACAO_MS = 6000;

const LARGURA_CAPTURA = 640;
const QUALIDADE_JPEG = 0.75;

const FACE_MIN_PROPORCAO = 0.14;
const FACE_MAX_PROPORCAO = 0.78;
const FACE_MAX_DESLOCAMENTO_X = 0.3;
const FACE_MAX_DESLOCAMENTO_Y = 0.32;

const TIPOS_DOCUMENTO_VISITANTE = ["CPF", "RG", "CNH", "RNE", "OUTRO"];

const TIPOS_VISITANTE_PORTARIA = [
  "Visitante ocasional",
  "Responsável por aluno",
  "Familiar de aluno",
];

const RESPONSAVEIS_PORTARIA = [
  "Portaria",
  "Secretaria",
  "Direção",
  "Coordenação",
  "Setor administrativo",
  "Professor responsável",
];

const SETORES_PORTARIA = [
  "Portaria",
  "Secretaria Acadêmica",
  "Diretoria",
  "Coordenação",
  "Administrativo",
  "Laboratórios",
  "Biblioteca",
  "Manutenção",
];

function formatarHora(data) {
  return data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatarData(data) {
  return data.toLocaleDateString("pt-BR");
}

function normalizarTexto(texto) {
  return String(texto || "").trim().toLowerCase();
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
  return String(tipo || "CPF").toUpperCase();
}

function aplicarMascaraDocumento(tipoDocumento, valor) {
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

  if (tipo === "RNE") {
    return somenteLetrasNumeros(valor).slice(0, 12);
  }

  return String(valor || "").slice(0, 30);
}

function documentoVisitanteValido(tipoDocumento, documento) {
  const tipo = normalizarTipoDocumento(tipoDocumento);
  const valor = String(documento || "").trim();

  if (!valor) return false;
  if (tipo === "CPF") return somenteNumeros(valor).length === 11;
  if (tipo === "RG") return somenteNumeros(valor).length >= 8;
  if (tipo === "CNH") return somenteNumeros(valor).length === 11;
  if (tipo === "RNE") return somenteLetrasNumeros(valor).length >= 6;

  return valor.length >= 3;
}

function obterPlaceholderDocumento(tipoDocumento) {
  const tipo = normalizarTipoDocumento(tipoDocumento);

  if (tipo === "CPF") return "000.000.000-00";
  if (tipo === "RG") return "00.000.000-0";
  if (tipo === "CNH") return "00000000000";
  if (tipo === "RNE") return "A12345678";

  return "Digite o documento";
}

function obterDataHoje() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterHoraAtual() {
  const agora = new Date();
  const hora = String(agora.getHours()).padStart(2, "0");
  const minuto = String(agora.getMinutes()).padStart(2, "0");

  return `${hora}:${minuto}`;
}

function obterHoraPadraoSaida() {
  const agora = new Date();
  agora.setHours(agora.getHours() + 2);

  const hora = String(agora.getHours()).padStart(2, "0");
  const minuto = String(agora.getMinutes()).padStart(2, "0");

  return `${hora}:${minuto}`;
}

function obterFormularioVisitanteInicial() {
  return {
    nome: "",
    tipoDocumento: "CPF",
    documento: "",
    tipoVisitante: "Visitante ocasional",
    motivoVisita: "",
    responsavelNome: "Portaria",
    responsavelTipo: "Setor interno",
    setor: "Portaria",
    entradaPermitidaData: obterDataHoje(),
    entradaPermitidaHora: obterHoraAtual(),
    saidaPermitidaData: obterDataHoje(),
    saidaPermitidaHora: obterHoraPadraoSaida(),
    observacao: "",
  };
}

function montarDataHora(data, hora) {
  if (!data || !hora) return null;

  return `${data}T${hora}:00`;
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

function obterTimestampLocal(data, hora) {
  if (!data || !hora) return null;

  const timestamp = new Date(`${data}T${hora}:00`).getTime();

  if (Number.isNaN(timestamp)) return null;

  return timestamp;
}

function obterTimestampDeValor(valor) {
  if (!valor) return null;

  const timestamp = new Date(valor).getTime();

  if (Number.isNaN(timestamp)) return null;

  return timestamp;
}

function normalizarStatusVisitante(status) {
  const valor = String(status || "Aguardando").trim();
  const minusculo = valor.toLowerCase();

  if (minusculo === "saída registrada") return "Saida registrada";
  if (minusculo === "saida registrada") return "Saida registrada";
  if (minusculo === "entrada registrada") return "Entrada registrada";
  if (minusculo === "autorizado") return "Autorizado";
  if (minusculo === "liberado") return "Autorizado";
  if (minusculo === "aguardando") return "Aguardando";
  if (minusculo === "pendente") return "Aguardando";
  if (minusculo === "negado") return "Negado";
  if (minusculo === "recusado") return "Negado";
  if (minusculo === "atrasado") return "Atrasado";
  if (minusculo === "expirado") return "Expirado";
  if (minusculo === "cancelado") return "Cancelado";

  return valor || "Aguardando";
}

function obterStatusVisitante(status) {
  const statusNormalizado = normalizarStatusVisitante(status);

  if (statusNormalizado === "Aguardando") return "Pendente";
  if (statusNormalizado === "Autorizado") return "Liberado";
  if (statusNormalizado === "Entrada registrada") return "Dentro";
  if (statusNormalizado === "Saida registrada") return "Saiu";
  if (statusNormalizado === "Negado") return "Recusado";

  return statusNormalizado || "-";
}

function obterInicioPeriodoVisitante(visitante) {
  return obterTimestampDeValor(visitante?.entrada_permitida_de);
}

function obterFimPeriodoVisitante(visitante) {
  return (
    obterTimestampDeValor(visitante?.saida_permitida_ate) ||
    obterTimestampDeValor(visitante?.entrada_permitida_ate)
  );
}

function visitanteDentroDoPeriodoPermitido(visitante) {
  const agora = Date.now();
  const inicio = obterInicioPeriodoVisitante(visitante);
  const fim = obterFimPeriodoVisitante(visitante);

  if (!inicio || !fim) return false;

  return agora >= inicio && agora <= fim;
}

function visitanteAindaNaoEntrouNoPeriodo(visitante) {
  const agora = Date.now();
  const inicio = obterInicioPeriodoVisitante(visitante);

  if (!inicio) return false;

  return agora < inicio;
}

function visitantePeriodoExpirado(visitante) {
  const agora = Date.now();
  const fim = obterFimPeriodoVisitante(visitante);
  const status = normalizarStatusVisitante(visitante?.status);

  if (!fim) return false;
  if (visitante?.entrada_real || visitante?.saida_real) return false;
  if (status === "Negado" || status === "Cancelado") return false;

  return agora > fim;
}

function visitanteFinalizado(visitante) {
  const status = normalizarStatusVisitante(visitante?.status);

  return (
    Boolean(visitante?.saida_real) ||
    status === "Saida registrada" ||
    status === "Negado" ||
    status === "Cancelado"
  );
}

function podeLiberarEntradaVisitante(visitante) {
  const status = normalizarStatusVisitante(visitante?.status);

  if (!visitante?.id) return false;
  if (visitante?.entrada_real || visitante?.saida_real) return false;
  if (status === "Negado" || status === "Cancelado") return false;
  if (visitantePeriodoExpirado(visitante)) return false;

  return visitanteDentroDoPeriodoPermitido(visitante);
}

function podeRecusarVisitante(visitante) {
  const status = normalizarStatusVisitante(visitante?.status);

  if (!visitante?.id) return false;
  if (visitante?.entrada_real || visitante?.saida_real) return false;
  if (status === "Negado" || status === "Cancelado") return false;
  if (visitantePeriodoExpirado(visitante)) return false;

  return true;
}

function podeRegistrarSaidaVisitante(visitante) {
  const status = normalizarStatusVisitante(visitante?.status);

  return (
    Boolean(visitante?.entrada_real) &&
    !visitante?.saida_real &&
    status === "Entrada registrada"
  );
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
    documento: aplicarMascaraDocumento(form.tipoDocumento, form.documento),
    tipo_documento: normalizarTipoDocumento(form.tipoDocumento),
    tipo_visitante: form.tipoVisitante,
    motivo_visita: form.motivoVisita.trim(),
    responsavel_nome: form.responsavelNome,
    responsavel_tipo: form.responsavelTipo?.trim() || "Setor interno",
    setor: form.setor,
    entrada_permitida_de: entradaPermitida,
    entrada_permitida_ate: saidaPermitida,
    saida_permitida_ate: saidaPermitida,
    observacao:
      form.observacao?.trim() ||
      `Cadastro realizado pela portaria em ${formatarData(
        new Date()
      )} às ${formatarHora(new Date())}.`,
  };
}

function PortariaDashboard() {
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceDetectorRef = useRef(null);
  const timerNotificacaoRef = useRef(null);

  const iniciandoCameraRef = useRef(false);
  const telaFechadaRef = useRef(false);
  const verificandoRef = useRef(false);
  const ultimaVerificacaoRef = useRef(0);
  const pausadoAteRef = useRef(0);

  const [pessoas, setPessoas] = useState([]);
  const [visitantes, setVisitantes] = useState([]);

  const [busca, setBusca] = useState("");
  const [tipoLista, setTipoLista] = useState("pessoas");

  const [cameraAtiva, setCameraAtiva] = useState(false);
  const [cameraConectada, setCameraConectada] = useState(false);
  const [verificandoCamera, setVerificandoCamera] = useState(true);
  const [verificando, setVerificando] = useState(false);
  const [carregandoPessoas, setCarregandoPessoas] = useState(true);
  const [carregandoVisitantes, setCarregandoVisitantes] = useState(true);

  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
  const [notificacao, setNotificacao] = useState(null);

  const [perfilSelecionado, setPerfilSelecionado] = useState(null);
  const [visitanteSelecionado, setVisitanteSelecionado] = useState(null);

  const [visitanteLiberacao, setVisitanteLiberacao] = useState(null);
  const [modalLiberacaoAberto, setModalLiberacaoAberto] = useState(false);
  const [senhaLiberacao, setSenhaLiberacao] = useState("");
  const [erroLiberacao, setErroLiberacao] = useState("");

  const [visitanteRecusa, setVisitanteRecusa] = useState(null);
  const [modalRecusaAberto, setModalRecusaAberto] = useState(false);
  const [senhaRecusa, setSenhaRecusa] = useState("");
  const [motivoRecusa, setMotivoRecusa] = useState("");
  const [erroRecusa, setErroRecusa] = useState("");

  const [acaoVisitanteEmAndamento, setAcaoVisitanteEmAndamento] = useState("");
  const [modalVisitanteAberto, setModalVisitanteAberto] = useState(false);

  const [salvandoVisitante, setSalvandoVisitante] = useState(false);
  const [erroVisitante, setErroVisitante] = useState("");
  const [formVisitante, setFormVisitante] = useState(
    obterFormularioVisitanteInicial
  );

  const [agora, setAgora] = useState(new Date());
  const [mensagemCamera, setMensagemCamera] = useState("Verificando câmera...");

  const usuarioAtual = useMemo(() => {
    const nome = localStorage.getItem("usuarioNome") || "Operador da Portaria";
    const email =
      localStorage.getItem("usuarioEmail") || "portaria@sistema.com";
    const perfil = localStorage.getItem("perfilAcesso") || "Usuário atual";
    const nivel = localStorage.getItem("nivelUsuario") || "";

    return {
      nome,
      email,
      perfil,
      nivel,
    };
  }, []);

  const pessoasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    if (!termo) {
      return pessoas;
    }

    return pessoas.filter((pessoa) => {
      const nome = String(pessoa.nome || "").toLowerCase();
      const ra = String(pessoa.ra || "").toLowerCase();
      const cpf = String(pessoa.cpf || "").toLowerCase();
      const tipo = String(pessoa.tipo_vinculo || "").toLowerCase();
      const unidade = String(pessoa.unidade || "").toLowerCase();

      return (
        nome.includes(termo) ||
        ra.includes(termo) ||
        cpf.includes(termo) ||
        tipo.includes(termo) ||
        unidade.includes(termo)
      );
    });
  }, [pessoas, busca]);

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

      return !termo || camposBusca.includes(termo);
    });
  }, [visitantes, busca]);

  async function verificarCameraConectada() {
    try {
      setVerificandoCamera(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        setCameraConectada(false);
        setMensagemCamera("Navegador sem suporte para detectar câmera.");
        return false;
      }

      const dispositivos = await navigator.mediaDevices.enumerateDevices();

      const cameras = dispositivos.filter(
        (dispositivo) => dispositivo.kind === "videoinput"
      );

      const existeCamera = cameras.length > 0;

      setCameraConectada(existeCamera);

      if (!existeCamera) {
        setMensagemCamera("Nenhuma câmera conectada.");
        pararCamera();
        return false;
      }

      setMensagemCamera("Câmera encontrada.");
      return true;
    } catch {
      setCameraConectada(false);
      setMensagemCamera("Não foi possível verificar a câmera.");
      return false;
    } finally {
      setVerificandoCamera(false);
    }
  }

  function prepararDetectorFacial() {
    try {
      if ("FaceDetector" in window) {
        faceDetectorRef.current = new window.FaceDetector({
          fastMode: true,
          maxDetectedFaces: 2,
        });

        return;
      }

      faceDetectorRef.current = null;
    } catch {
      faceDetectorRef.current = null;
    }
  }

  async function carregarPessoas() {
    try {
      setCarregandoPessoas(true);

      const resposta = await fetch(`${PESSOAS_API}/`);

      if (!resposta.ok) {
        throw new Error("Não foi possível carregar as pessoas.");
      }

      const dados = await resposta.json();

      if (!telaFechadaRef.current) {
        setPessoas(Array.isArray(dados) ? dados : []);
      }
    } catch (error) {
      if (!telaFechadaRef.current) {
        setErro(error.message || "Erro ao carregar pessoas.");
      }
    } finally {
      if (!telaFechadaRef.current) {
        setCarregandoPessoas(false);
      }
    }
  }

  async function carregarVisitantes() {
    try {
      setCarregandoVisitantes(true);

      const resposta = await fetch(VISITANTES_API);

      if (!resposta.ok) {
        throw new Error("Não foi possível carregar os visitantes.");
      }

      let dados = [];

      try {
        dados = await resposta.json();
      } catch {
        dados = [];
      }

      const lista = Array.isArray(dados) ? dados : dados.visitantes || [];

      if (!telaFechadaRef.current) {
        setVisitantes(lista);
      }
    } catch (error) {
      if (!telaFechadaRef.current) {
        setErro(error.message || "Erro ao carregar visitantes.");
        setVisitantes([]);
      }
    } finally {
      if (!telaFechadaRef.current) {
        setCarregandoVisitantes(false);
      }
    }
  }

  function atualizarVisitanteNaTela(visitanteAtualizado) {
    if (!visitanteAtualizado?.id) return;

    setVisitantes((listaAtual) =>
      listaAtual.map((visitante) =>
        String(visitante.id) === String(visitanteAtualizado.id)
          ? { ...visitante, ...visitanteAtualizado }
          : visitante
      )
    );

    setVisitanteSelecionado((visitanteAtual) =>
      String(visitanteAtual?.id) === String(visitanteAtualizado.id)
        ? { ...visitanteAtual, ...visitanteAtualizado }
        : visitanteAtual
    );

    setVisitanteLiberacao((visitanteAtual) =>
      String(visitanteAtual?.id) === String(visitanteAtualizado.id)
        ? { ...visitanteAtual, ...visitanteAtualizado }
        : visitanteAtual
    );

    setVisitanteRecusa((visitanteAtual) =>
      String(visitanteAtual?.id) === String(visitanteAtualizado.id)
        ? { ...visitanteAtual, ...visitanteAtualizado }
        : visitanteAtual
    );
  }

  async function tratarRespostaVisitante(resposta, mensagemPadrao) {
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

  function criarNotificacaoVisitante(visitante, tipoAcao) {
    if (timerNotificacaoRef.current) {
      clearTimeout(timerNotificacaoRef.current);
    }

    const configuracoes = {
      entrada: {
        tipo: "success",
        titulo: "ENTRADA LIBERADA",
        icone: "liberado",
      },
      negar: {
        tipo: "warning",
        titulo: "VISITANTE RECUSADO",
        icone: "bloqueado",
      },
      saida: {
        tipo: "success",
        titulo: "SAÍDA REGISTRADA",
        icone: "liberado",
      },
      cadastro: {
        tipo: "success",
        titulo: "VISITANTE CADASTRADO",
        icone: "liberado",
      },
    };

    const config = configuracoes[tipoAcao];

    if (!config) return;

    setNotificacao({
      tipo: config.tipo,
      titulo: config.titulo,
      icone: config.icone,
      nome: visitante?.nome || "Visitante",
      tipoVinculo: "Visitante",
      pessoa: null,
    });

    timerNotificacaoRef.current = setTimeout(() => {
      if (!telaFechadaRef.current) {
        setNotificacao(null);
      }
    }, TEMPO_NOTIFICACAO_MS);
  }

  function abrirModalLiberacao(visitante) {
    if (!visitante?.id) return;

    if (!podeLiberarEntradaVisitante(visitante)) {
      setErro(
        visitantePeriodoExpirado(visitante)
          ? "O período permitido para entrada já expirou."
          : visitanteAindaNaoEntrouNoPeriodo(visitante)
          ? "A entrada ainda não está dentro do horário permitido."
          : "A entrada só pode ser liberada dentro do período permitido."
      );
      return;
    }

    setErro("");
    setErroLiberacao("");
    setSenhaLiberacao("");
    setVisitanteLiberacao(visitante);
    setModalLiberacaoAberto(true);
  }

  function fecharModalLiberacao() {
    if (acaoVisitanteEmAndamento) return;

    setModalLiberacaoAberto(false);
    setVisitanteLiberacao(null);
    setSenhaLiberacao("");
    setErroLiberacao("");
  }

  async function registrarLiberacaoVisitante() {
    if (!visitanteLiberacao?.id || acaoVisitanteEmAndamento) return;

    if (!podeLiberarEntradaVisitante(visitanteLiberacao)) {
      setErroLiberacao("Este visitante não pode mais ter a entrada liberada.");
      return;
    }

    if (!senhaLiberacao.trim()) {
      setErroLiberacao("Informe a senha para confirmar a autorização.");
      return;
    }

    try {
      setAcaoVisitanteEmAndamento(`entrada-${visitanteLiberacao.id}`);
      setErro("");
      setErroLiberacao("");

      const statusAtual = normalizarStatusVisitante(visitanteLiberacao.status);

      if (statusAtual !== "Autorizado") {
        const respostaAutorizacao = await fetch(
          `${VISITANTES_API}/${visitanteLiberacao.id}/autorizar`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              usuario_nome: usuarioAtual.nome,
              usuario_email: usuarioAtual.email,
              senha: senhaLiberacao.trim(),
              observacao: "Entrada liberada pela portaria.",
            }),
          }
        );

        const visitanteAutorizado = await tratarRespostaVisitante(
          respostaAutorizacao,
          "Não foi possível autorizar o visitante."
        );

        if (visitanteAutorizado?.id) {
          atualizarVisitanteNaTela(visitanteAutorizado);
        }
      }

      const respostaEntrada = await fetch(
        `${VISITANTES_API}/${visitanteLiberacao.id}/entrada`,
        {
          method: "PATCH",
        }
      );

      const dadosEntrada = await tratarRespostaVisitante(
        respostaEntrada,
        "Não foi possível registrar a entrada."
      );

      if (dadosEntrada?.id) {
        atualizarVisitanteNaTela(dadosEntrada);
      }

      await carregarVisitantes();

      criarNotificacaoVisitante(visitanteLiberacao, "entrada");
      setMensagemCamera("Entrada do visitante liberada.");

      setModalLiberacaoAberto(false);
      setVisitanteLiberacao(null);
      setSenhaLiberacao("");
      setErroLiberacao("");
    } catch (error) {
      setErroLiberacao(error.message || "Erro ao liberar entrada.");
    } finally {
      setAcaoVisitanteEmAndamento("");
    }
  }

  function abrirModalRecusa(visitante) {
    if (!visitante?.id) return;

    if (!podeRecusarVisitante(visitante)) {
      setErro(
        visitantePeriodoExpirado(visitante)
          ? "Não é possível recusar. O período permitido já expirou."
          : "Este visitante não pode ser recusado neste momento."
      );
      return;
    }

    setErro("");
    setErroRecusa("");
    setSenhaRecusa("");
    setMotivoRecusa("");
    setVisitanteRecusa(visitante);
    setModalRecusaAberto(true);
  }

  function fecharModalRecusa() {
    if (acaoVisitanteEmAndamento) return;

    setModalRecusaAberto(false);
    setVisitanteRecusa(null);
    setErroRecusa("");
    setSenhaRecusa("");
    setMotivoRecusa("");
  }

  async function registrarRecusaVisitante() {
    if (!visitanteRecusa?.id || acaoVisitanteEmAndamento) return;

    if (!podeRecusarVisitante(visitanteRecusa)) {
      setErroRecusa("Este visitante não pode mais ser recusado.");
      return;
    }

    if (!senhaRecusa.trim()) {
      setErroRecusa("Informe a senha do usuário logado para confirmar.");
      return;
    }

    if (!motivoRecusa.trim()) {
      setErroRecusa("Informe o motivo da recusa de entrada.");
      return;
    }

    try {
      setAcaoVisitanteEmAndamento(`negar-${visitanteRecusa.id}`);
      setErro("");
      setErroRecusa("");

      const resposta = await fetch(
        `${VISITANTES_API}/${visitanteRecusa.id}/negar`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            usuario_nome: usuarioAtual.nome,
            usuario_email: usuarioAtual.email,
            senha: senhaRecusa.trim(),
            observacao: motivoRecusa.trim(),
          }),
        }
      );

      const dados = await tratarRespostaVisitante(
        resposta,
        "Não foi possível recusar o visitante."
      );

      if (dados?.id) {
        atualizarVisitanteNaTela(dados);
      }

      await carregarVisitantes();

      criarNotificacaoVisitante(visitanteRecusa, "negar");
      setMensagemCamera("Visitante recusado pela portaria.");

      setModalRecusaAberto(false);
      setVisitanteRecusa(null);
      setSenhaRecusa("");
      setMotivoRecusa("");
      setErroRecusa("");
    } catch (error) {
      setErroRecusa(error.message || "Erro ao recusar visitante.");
    } finally {
      setAcaoVisitanteEmAndamento("");
    }
  }

  async function executarFluxoVisitante(visitante, acao) {
    if (!visitante?.id || acaoVisitanteEmAndamento) return;

    if (acao === "saida" && !podeRegistrarSaidaVisitante(visitante)) {
      setErro("A saída só pode ser registrada depois da entrada.");
      return;
    }

    if (acao !== "saida") return;

    try {
      setAcaoVisitanteEmAndamento(`saida-${visitante.id}`);
      setErro("");

      const resposta = await fetch(`${VISITANTES_API}/${visitante.id}/saida`, {
        method: "PATCH",
      });

      const dados = await tratarRespostaVisitante(
        resposta,
        "Não foi possível registrar a saída."
      );

      if (dados?.id) {
        atualizarVisitanteNaTela(dados);
      }

      await carregarVisitantes();

      criarNotificacaoVisitante(visitante, "saida");
      setMensagemCamera("Saída do visitante registrada.");
    } catch (error) {
      setErro(error.message || "Erro ao registrar saída.");
    } finally {
      setAcaoVisitanteEmAndamento("");
    }
  }

  function pararCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraAtiva(false);
  }

  async function iniciarCamera() {
    if (iniciandoCameraRef.current) return;

    try {
      iniciandoCameraRef.current = true;

      setErro("");
      setResultado(null);
      setNotificacao(null);
      setMensagemCamera("Iniciando câmera...");

      const existeCamera = await verificarCameraConectada();

      if (!existeCamera) {
        throw new Error("Nenhuma câmera foi encontrada neste dispositivo.");
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Seu navegador não permite acesso à câmera.");
      }

      pararCamera();
      prepararDetectorFacial();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });

      if (telaFechadaRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        try {
          await videoRef.current.play();
        } catch (playError) {
          const mensagem = String(playError?.message || "");

          if (
            playError?.name === "AbortError" ||
            mensagem.includes("interrupted")
          ) {
            return;
          }

          throw playError;
        }
      }

      if (!telaFechadaRef.current) {
        setCameraAtiva(true);
        setMensagemCamera("Aguardando rosto...");
      }
    } catch (error) {
      if (!telaFechadaRef.current) {
        setCameraAtiva(false);
        setErro(
          error.message ||
            "Não foi possível acessar a câmera. Verifique a conexão ou permissão."
        );
        setMensagemCamera("Câmera indisponível.");
      }
    } finally {
      iniciandoCameraRef.current = false;
    }
  }

  async function rostoValidoParaVerificar() {
    if (!cameraAtiva || !videoRef.current) {
      return false;
    }

    if (!faceDetectorRef.current) {
      return true;
    }

    const video = videoRef.current;

    if (!video.videoWidth || !video.videoHeight) {
      setMensagemCamera("Aguardando câmera carregar...");
      return false;
    }

    try {
      const rostos = await faceDetectorRef.current.detect(video);

      if (!rostos || rostos.length === 0) {
        setMensagemCamera("Aguardando rosto...");
        return false;
      }

      if (rostos.length > 1) {
        setMensagemCamera("Mais de um rosto detectado.");

        const dados = {
          status: "NAO_IDENTIFICADO",
          message:
            "Mais de um rosto detectado. Deixe apenas uma pessoa na câmera.",
        };

        setResultado(dados);
        criarNotificacao(dados);

        pausadoAteRef.current = Date.now() + 3000;
        return false;
      }

      const rosto = rostos[0].boundingBox;

      const larguraVideo = video.videoWidth;
      const alturaVideo = video.videoHeight;
      const proporcaoRosto = rosto.width / larguraVideo;

      if (proporcaoRosto < FACE_MIN_PROPORCAO) {
        setMensagemCamera("Aproxime o rosto.");
        return false;
      }

      if (proporcaoRosto > FACE_MAX_PROPORCAO) {
        setMensagemCamera("Afaste um pouco o rosto.");
        return false;
      }

      const centroRostoX = rosto.x + rosto.width / 2;
      const centroRostoY = rosto.y + rosto.height / 2;

      const deslocamentoX =
        Math.abs(centroRostoX - larguraVideo / 2) / larguraVideo;

      const deslocamentoY =
        Math.abs(centroRostoY - alturaVideo / 2) / alturaVideo;

      if (
        deslocamentoX > FACE_MAX_DESLOCAMENTO_X ||
        deslocamentoY > FACE_MAX_DESLOCAMENTO_Y
      ) {
        setMensagemCamera("Centralize o rosto.");
        return false;
      }

      setMensagemCamera("Rosto detectado.");
      return true;
    } catch {
      return true;
    }
  }

  function capturarImagemBase64() {
    if (!videoRef.current || !canvasRef.current) {
      throw new Error("Câmera não encontrada.");
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video.videoWidth || !video.videoHeight) {
      throw new Error("Aguarde a câmera carregar antes de verificar.");
    }

    const proporcao = video.videoHeight / video.videoWidth;
    const altura = Math.round(LARGURA_CAPTURA * proporcao);

    canvas.width = LARGURA_CAPTURA;
    canvas.height = altura;

    const contexto = canvas.getContext("2d");

    if (!contexto) {
      throw new Error("Não foi possível capturar a imagem da câmera.");
    }

    contexto.drawImage(video, 0, 0, LARGURA_CAPTURA, altura);

    return canvas.toDataURL("image/jpeg", QUALIDADE_JPEG);
  }

  function encontrarPessoaDoResultado(dados) {
    if (!dados) return null;

    const idResultado = dados.id || dados.pessoa_id || dados.id_pessoa;

    if (idResultado) {
      const pessoaPorId = pessoas.find(
        (pessoa) => String(pessoa.id) === String(idResultado)
      );

      if (pessoaPorId) {
        return pessoaPorId;
      }
    }

    const nomeResultado = normalizarTexto(dados.nome);

    if (nomeResultado) {
      const pessoaPorNome = pessoas.find(
        (pessoa) => normalizarTexto(pessoa.nome) === nomeResultado
      );

      if (pessoaPorNome) {
        return pessoaPorNome;
      }
    }

    if (dados.nome) {
      return {
        id: dados.id || dados.pessoa_id || "resultado",
        nome: dados.nome,
        tipo_vinculo: dados.tipo_vinculo,
        unidade: dados.unidade,
        ra: dados.ra,
        cpf: dados.cpf,
        acesso: dados.status === "LIBERADO" ? "Liberado" : "Bloqueado",
        biometria: "Cadastrada",
      };
    }

    return null;
  }

  function criarNotificacao(dados) {
    if (timerNotificacaoRef.current) {
      clearTimeout(timerNotificacaoRef.current);
    }

    let tipo = "danger";
    let titulo = "ACESSO NÃO LIBERADO";
    let icone = "bloqueado";

    if (dados?.status === "LIBERADO") {
      tipo = "success";
      titulo = "ACESSO LIBERADO";
      icone = "liberado";
    } else if (dados?.status === "BLOQUEADO") {
      tipo = "warning";
      titulo = "ACESSO BLOQUEADO";
      icone = "bloqueado";
    } else if (dados?.status === "NAO_IDENTIFICADO") {
      tipo = "danger";
      titulo = "NÃO IDENTIFICADO";
      icone = "nao_identificado";
    }

    const pessoaEncontrada = encontrarPessoaDoResultado(dados);

    setNotificacao({
      tipo,
      titulo,
      icone,
      nome: dados?.nome || "Pessoa não identificada",
      tipoVinculo: dados?.tipo_vinculo || pessoaEncontrada?.tipo_vinculo || "",
      pessoa: pessoaEncontrada,
    });

    timerNotificacaoRef.current = setTimeout(() => {
      if (!telaFechadaRef.current) {
        setNotificacao(null);
        setResultado(null);
      }
    }, TEMPO_NOTIFICACAO_MS);
  }

  async function verificarRostoAutomaticamente() {
    if (verificandoRef.current) return;

    const agoraMs = Date.now();

    if (agoraMs < pausadoAteRef.current) {
      return;
    }

    if (agoraMs - ultimaVerificacaoRef.current < INTERVALO_VERIFICACAO_MS) {
      return;
    }

    try {
      const podeVerificar = await rostoValidoParaVerificar();

      if (!podeVerificar) {
        return;
      }

      verificandoRef.current = true;
      ultimaVerificacaoRef.current = agoraMs;

      setVerificando(true);

      const imagemBase64 = capturarImagemBase64();

      const resposta = await fetch(`${PORTARIA_API}/verificar-face`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imagem_base64: imagemBase64,
          dispositivo: "Portaria Principal",
        }),
      });

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        throw new Error(dados.detail || "Não foi possível verificar o rosto.");
      }

      setErro("");
      setResultado(dados);
      setPerfilSelecionado(null);
      setVisitanteSelecionado(null);
      criarNotificacao(dados);

      if (
        dados.status === "LIBERADO" ||
        dados.status === "BLOQUEADO" ||
        dados.status === "NAO_IDENTIFICADO"
      ) {
        pausadoAteRef.current = Date.now() + PAUSA_APOS_RESULTADO_MS;
      }
    } catch {
      /*
        No automático, não mostra erro toda hora.
      */
    } finally {
      verificandoRef.current = false;
      setVerificando(false);
    }
  }

  function abrirPerfilDaNotificacao() {
    if (!notificacao?.pessoa) return;

    setVisitanteSelecionado(null);
    setVisitanteLiberacao(null);
    setVisitanteRecusa(null);
    setPerfilSelecionado(notificacao.pessoa);
    setModalLiberacaoAberto(false);
    setModalRecusaAberto(false);
  }

  function abrirPerfilPessoa(pessoa) {
    setVisitanteSelecionado(null);
    setVisitanteLiberacao(null);
    setVisitanteRecusa(null);
    setPerfilSelecionado(pessoa);
    setModalLiberacaoAberto(false);
    setModalRecusaAberto(false);
  }

  function abrirPerfilVisitante(visitante) {
    setErro("");
    setPerfilSelecionado(null);
    setVisitanteLiberacao(null);
    setVisitanteRecusa(null);
    setVisitanteSelecionado(visitante);
    setModalLiberacaoAberto(false);
    setModalRecusaAberto(false);
  }

  function voltarParaTabela() {
    setPerfilSelecionado(null);
    setVisitanteSelecionado(null);
    setVisitanteLiberacao(null);
    setVisitanteRecusa(null);
    setModalLiberacaoAberto(false);
    setModalRecusaAberto(false);
    setErro("");
  }

  function trocarLista(novaLista) {
    setTipoLista(novaLista);
    setBusca("");
    setPerfilSelecionado(null);
    setVisitanteSelecionado(null);
    setVisitanteLiberacao(null);
    setVisitanteRecusa(null);
    setModalLiberacaoAberto(false);
    setModalRecusaAberto(false);
    setErro("");

    if (novaLista === "visitantes") {
      carregarVisitantes();
    }
  }

  function abrirModalVisitante() {
    setErro("");
    setErroVisitante("");
    setFormVisitante(obterFormularioVisitanteInicial());
    setModalVisitanteAberto(true);
    setTipoLista("visitantes");
    setBusca("");
    setPerfilSelecionado(null);
    setVisitanteSelecionado(null);
    setVisitanteLiberacao(null);
    setVisitanteRecusa(null);
    setModalLiberacaoAberto(false);
    setModalRecusaAberto(false);
  }

  function fecharModalVisitante() {
    if (salvandoVisitante) return;

    setModalVisitanteAberto(false);
    setErroVisitante("");
    setFormVisitante(obterFormularioVisitanteInicial());
  }

  function atualizarCampoVisitante(campo, valor) {
    setFormVisitante((estadoAtual) => ({
      ...estadoAtual,
      [campo]: valor,
    }));
  }

  function atualizarTipoDocumentoVisitante(tipoDocumento) {
    setFormVisitante((estadoAtual) => ({
      ...estadoAtual,
      tipoDocumento,
      documento: aplicarMascaraDocumento(tipoDocumento, estadoAtual.documento),
    }));
  }

  function atualizarDocumentoVisitante(valor) {
    setFormVisitante((estadoAtual) => ({
      ...estadoAtual,
      documento: aplicarMascaraDocumento(estadoAtual.tipoDocumento, valor),
    }));
  }

  function validarFormularioVisitante() {
    if (!formVisitante.nome.trim()) {
      return "Informe o nome completo do visitante.";
    }

    if (!formVisitante.tipoDocumento) {
      return "Selecione o tipo de documento.";
    }

    if (
      !documentoVisitanteValido(
        formVisitante.tipoDocumento,
        formVisitante.documento
      )
    ) {
      return `Informe um ${formVisitante.tipoDocumento} válido.`;
    }

    if (!formVisitante.tipoVisitante) {
      return "Selecione o tipo de visitante.";
    }

    if (!TIPOS_VISITANTE_PORTARIA.includes(formVisitante.tipoVisitante)) {
      return "Tipo de visitante não permitido para cadastro pela portaria.";
    }

    if (!formVisitante.motivoVisita.trim()) {
      return "Informe o motivo da visita.";
    }

    if (formVisitante.motivoVisita.trim().length < 5) {
      return "Descreva melhor o motivo da visita.";
    }

    if (!formVisitante.responsavelNome.trim()) {
      return "Informe o responsável interno.";
    }

    if (!formVisitante.setor.trim()) {
      return "Selecione o setor vinculado.";
    }

    if (
      !formVisitante.entradaPermitidaData ||
      !formVisitante.entradaPermitidaHora
    ) {
      return "Informe data e hora de entrada.";
    }

    if (
      !formVisitante.saidaPermitidaData ||
      !formVisitante.saidaPermitidaHora
    ) {
      return "Informe data e hora de saída.";
    }

    const entrada = obterTimestampLocal(
      formVisitante.entradaPermitidaData,
      formVisitante.entradaPermitidaHora
    );

    const saida = obterTimestampLocal(
      formVisitante.saidaPermitidaData,
      formVisitante.saidaPermitidaHora
    );

    if (!entrada || !saida) {
      return "Informe horários válidos para entrada e saída.";
    }

    if (saida <= entrada) {
      return "A saída permitida precisa ser depois da entrada permitida.";
    }

    return "";
  }

  async function salvarVisitantePortaria(event) {
    event.preventDefault();

    if (salvandoVisitante) return;

    const erroValidacao = validarFormularioVisitante();

    if (erroValidacao) {
      setErroVisitante(erroValidacao);
      return;
    }

    try {
      setSalvandoVisitante(true);
      setErroVisitante("");

      const resposta = await fetch(VISITANTES_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(montarPayloadVisitante(formVisitante)),
      });

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        throw new Error(
          dados.detail || "Não foi possível cadastrar o visitante."
        );
      }

      setModalVisitanteAberto(false);
      setFormVisitante(obterFormularioVisitanteInicial());
      setTipoLista("visitantes");
      setBusca("");

      await carregarVisitantes();

      setErro("");
      setMensagemCamera("Visitante cadastrado pela portaria.");

      criarNotificacaoVisitante(
        {
          nome: formVisitante.nome,
        },
        "cadastro"
      );
    } catch (error) {
      setErroVisitante(error.message || "Erro ao cadastrar visitante.");
    } finally {
      setSalvandoVisitante(false);
    }
  }

  function sair() {
    pararCamera();

    localStorage.removeItem("token");
    localStorage.removeItem("access_token");

    localStorage.removeItem("usuarioEmail");
    localStorage.removeItem("usuarioNome");
    localStorage.removeItem("nivelUsuario");
    localStorage.removeItem("perfilAcesso");

    localStorage.removeItem("usuario_nome");
    localStorage.removeItem("usuario_perfil");

    navigate("/login");
  }

  function renderizarStatusPessoa(pessoa) {
    const biometriaCadastrada = pessoa.biometria === "Cadastrada";
    const acessoLiberado = pessoa.acesso === "Liberado";

    if (!biometriaCadastrada) {
      return <span className="portaria-pill warning">Sem biometria</span>;
    }

    if (!acessoLiberado) {
      return <span className="portaria-pill danger">Bloqueado</span>;
    }

    return <span className="portaria-pill success">Liberado</span>;
  }

  function renderizarStatusVisitante(visitante) {
    const status = normalizarStatusVisitante(visitante?.status);

    if (status === "Negado" || status === "Cancelado") {
      return (
        <span className="portaria-pill danger">
          {obterStatusVisitante(status)}
        </span>
      );
    }

    if (status === "Saida registrada" || visitante?.saida_real) {
      return <span className="portaria-pill neutral">Saiu</span>;
    }

    if (status === "Entrada registrada" || visitante?.entrada_real) {
      return <span className="portaria-pill success">Dentro</span>;
    }

    if (visitantePeriodoExpirado(visitante)) {
      return <span className="portaria-pill danger">Expirado</span>;
    }

    if (visitanteDentroDoPeriodoPermitido(visitante)) {
      return <span className="portaria-pill success">No período</span>;
    }

    if (visitanteAindaNaoEntrouNoPeriodo(visitante)) {
      return <span className="portaria-pill warning">Aguardando</span>;
    }

    return (
      <span className="portaria-pill warning">
        {obterStatusVisitante(status)}
      </span>
    );
  }

  function renderizarIconeNotificacao() {
    if (!notificacao) return null;

    if (notificacao.icone === "liberado") {
      return <FaCheckCircle />;
    }

    if (notificacao.icone === "bloqueado") {
      return <FaExclamationTriangle />;
    }

    return <FaTimesCircle />;
  }

  function renderizarNotificacaoCabecalho() {
    if (!notificacao) {
      return (
        <div className="portaria-header-status neutral">
          <FaWifi />
          <div>
            <strong>
              {verificando
                ? "ANALISANDO ROSTO"
                : cameraAtiva
                ? "AGUARDANDO LEITURA"
                : cameraConectada
                ? "CÂMERA CONECTADA"
                : "CÂMERA NÃO ENCONTRADA"}
            </strong>
            <span>
              {verificandoCamera
                ? "Procurando câmera..."
                : cameraAtiva
                ? "Posicione o rosto em frente à câmera."
                : cameraConectada
                ? "A câmera está pronta para iniciar."
                : mensagemCamera}
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className={`portaria-header-status ${notificacao.tipo}`}>
        {renderizarIconeNotificacao()}

        <div>
          <strong>{notificacao.titulo}</strong>
          <span>
            {notificacao.nome}
            {notificacao.tipoVinculo ? ` • ${notificacao.tipoVinculo}` : ""}
          </span>
        </div>

        {notificacao.pessoa && (
          <button
            type="button"
            className="portaria-profile-button"
            onClick={abrirPerfilDaNotificacao}
          >
            <FaIdCard />
            Perfil
          </button>
        )}
      </div>
    );
  }

  function renderizarPerfilPessoa() {
    if (!perfilSelecionado) return null;

    return (
      <section className="portaria-profile-panel">
        <header className="portaria-profile-header">
          <button
            type="button"
            className="portaria-back-button"
            onClick={voltarParaTabela}
          >
            <FaArrowLeft />
            Voltar
          </button>

          <span>Perfil</span>
        </header>

        <div className="portaria-profile-card">
          <div className="portaria-profile-avatar">
            <FaUserCircle />
          </div>

          <h2>{perfilSelecionado.nome || "Nome não informado"}</h2>

          <p>
            {perfilSelecionado.tipo_vinculo || "Tipo não informado"} •{" "}
            {perfilSelecionado.unidade || "FATEC Carapicuíba"}
          </p>

          <div className="portaria-profile-status">
            {renderizarStatusPessoa(perfilSelecionado)}
          </div>
        </div>

        <div className="portaria-profile-info">
          <div>
            <span>RA</span>
            <strong>{perfilSelecionado.ra || "Não informado"}</strong>
          </div>

          <div>
            <span>CPF</span>
            <strong>{perfilSelecionado.cpf || "Não informado"}</strong>
          </div>

          <div>
            <span>Tipo de vínculo</span>
            <strong>{perfilSelecionado.tipo_vinculo || "Não informado"}</strong>
          </div>

          <div>
            <span>Unidade</span>
            <strong>{perfilSelecionado.unidade || "FATEC Carapicuíba"}</strong>
          </div>

          <div>
            <span>Acesso</span>
            <strong>{perfilSelecionado.acesso || "Não informado"}</strong>
          </div>

          <div>
            <span>Biometria</span>
            <strong>{perfilSelecionado.biometria || "Não informado"}</strong>
          </div>
        </div>
      </section>
    );
  }

  function renderizarAcoesVisitante(visitante) {
    const processando = Boolean(acaoVisitanteEmAndamento);

    if (podeLiberarEntradaVisitante(visitante)) {
      return (
        <div className="portaria-visitor-actions">
          <button
            type="button"
            className="portaria-visitor-action success full"
            onClick={() => abrirModalLiberacao(visitante)}
            disabled={processando}
          >
            <FaDoorOpen />
            {acaoVisitanteEmAndamento === `entrada-${visitante.id}`
              ? "Liberando..."
              : "Liberar entrada"}
          </button>

          <button
            type="button"
            className="portaria-visitor-action danger full"
            onClick={() => abrirModalRecusa(visitante)}
            disabled={processando}
          >
            <FaBan />
            Recusar entrada
          </button>
        </div>
      );
    }

    if (podeRegistrarSaidaVisitante(visitante)) {
      return (
        <div className="portaria-visitor-actions">
          <button
            type="button"
            className="portaria-visitor-action warning full"
            onClick={() => executarFluxoVisitante(visitante, "saida")}
            disabled={processando}
          >
            <FaDoorClosed />
            {acaoVisitanteEmAndamento === `saida-${visitante.id}`
              ? "Registrando..."
              : "Registrar saída"}
          </button>
        </div>
      );
    }

    if (podeRecusarVisitante(visitante)) {
      return (
        <div className="portaria-visitor-actions">
          <button
            type="button"
            className="portaria-visitor-action danger full"
            onClick={() => abrirModalRecusa(visitante)}
            disabled={processando}
          >
            <FaBan />
            Recusar entrada
          </button>
        </div>
      );
    }

    if (visitanteFinalizado(visitante)) {
      return (
        <div className="portaria-visitor-actions-note">
          Acesso finalizado ou indisponível para ação pela portaria.
        </div>
      );
    }

    if (visitantePeriodoExpirado(visitante)) {
      return (
        <div className="portaria-visitor-actions-note">
          Período de acesso expirado.
        </div>
      );
    }

    if (visitanteAindaNaoEntrouNoPeriodo(visitante)) {
      return (
        <div className="portaria-visitor-actions-note">
          Fora do horário permitido para entrada.
        </div>
      );
    }

    return (
      <div className="portaria-visitor-actions-note">
        Ação indisponível para este visitante.
      </div>
    );
  }

  function renderizarPerfilVisitante() {
    if (!visitanteSelecionado) return null;

    const possuiEntradaReal = Boolean(visitanteSelecionado.entrada_real);
    const possuiSaidaReal = Boolean(visitanteSelecionado.saida_real);
    const observacaoVisitante =
      visitanteSelecionado.motivo_negacao || visitanteSelecionado.observacao;

    return (
      <section className="portaria-profile-panel">
        <header className="portaria-profile-header">
          <button
            type="button"
            className="portaria-back-button"
            onClick={voltarParaTabela}
          >
            <FaArrowLeft />
            Voltar
          </button>

          <span>Gerenciar visitante</span>
        </header>

        {erro && (
          <div className="portaria-form-error">
            <FaExclamationTriangle />
            <span>{erro}</span>
          </div>
        )}

        <div className="portaria-profile-card">
          <div className="portaria-profile-avatar visitante-avatar">
            <FaUserShield />
          </div>

          <h2>{visitanteSelecionado.nome || "Nome não informado"}</h2>

          <p>
            {visitanteSelecionado.setor || "Setor não informado"} •{" "}
            {visitanteSelecionado.responsavel_nome ||
              "Responsável não informado"}
          </p>

          <div className="portaria-profile-status">
            {renderizarStatusVisitante(visitanteSelecionado)}
          </div>

          {renderizarAcoesVisitante(visitanteSelecionado)}
        </div>

        <div className="portaria-profile-info">
          <div>
            <span>Documento</span>
            <strong>
              {visitanteSelecionado.tipo_documento || "-"}{" "}
              {visitanteSelecionado.documento || "Não informado"}
            </strong>
          </div>

          <div>
            <span>Tipo de visitante</span>
            <strong>
              {visitanteSelecionado.tipo_visitante || "Não informado"}
            </strong>
          </div>

          <div>
            <span>Responsável</span>
            <strong>
              {visitanteSelecionado.responsavel_nome || "Não informado"}
            </strong>
          </div>

          <div>
            <span>Setor</span>
            <strong>{visitanteSelecionado.setor || "Não informado"}</strong>
          </div>

          <div>
            <span>Motivo da visita</span>
            <strong>
              {visitanteSelecionado.motivo_visita || "Não informado"}
            </strong>
          </div>

          <div>
            <span>Entrada permitida</span>
            <strong>
              {formatarDataHora(visitanteSelecionado.entrada_permitida_de)}
            </strong>
          </div>

          <div>
            <span>Saída permitida</span>
            <strong>
              {formatarDataHora(visitanteSelecionado.saida_permitida_ate)}
            </strong>
          </div>

          {visitanteSelecionado.autorizado_por && (
            <div>
              <span>Liberado por</span>
              <strong>{visitanteSelecionado.autorizado_por}</strong>
            </div>
          )}

          {visitanteSelecionado.autorizado_em && (
            <div>
              <span>Liberado em</span>
              <strong>
                {formatarDataHora(visitanteSelecionado.autorizado_em)}
              </strong>
            </div>
          )}

          {visitanteSelecionado.negado_por && (
            <div>
              <span>Recusado por</span>
              <strong>{visitanteSelecionado.negado_por}</strong>
            </div>
          )}

          {visitanteSelecionado.negado_em && (
            <div>
              <span>Recusado em</span>
              <strong>{formatarDataHora(visitanteSelecionado.negado_em)}</strong>
            </div>
          )}

          {possuiEntradaReal && (
            <div>
              <span>Entrada real</span>
              <strong>{formatarDataHora(visitanteSelecionado.entrada_real)}</strong>
            </div>
          )}

          {possuiSaidaReal && (
            <div>
              <span>Saída real</span>
              <strong>{formatarDataHora(visitanteSelecionado.saida_real)}</strong>
            </div>
          )}

          {observacaoVisitante && (
            <div>
              <span>Observação</span>
              <strong>{observacaoVisitante}</strong>
            </div>
          )}
        </div>
      </section>
    );
  }

  function renderizarTabelaPessoas() {
    return (
      <div className="portaria-table-wrapper">
        <table className="portaria-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tipo</th>
              <th>Identificador</th>
              <th>Status</th>
              <th>Perfil</th>
            </tr>
          </thead>

          <tbody>
            {carregandoPessoas ? (
              <tr>
                <td colSpan="5" className="portaria-empty">
                  Carregando pessoas...
                </td>
              </tr>
            ) : pessoasFiltradas.length === 0 ? (
              <tr>
                <td colSpan="5" className="portaria-empty">
                  Nenhuma pessoa encontrada.
                </td>
              </tr>
            ) : (
              pessoasFiltradas.map((pessoa) => (
                <tr key={pessoa.id}>
                  <td>
                    <strong>{pessoa.nome}</strong>
                    <small>{pessoa.unidade || "FATEC Carapicuíba"}</small>
                  </td>

                  <td>{pessoa.tipo_vinculo || "-"}</td>

                  <td>{pessoa.ra || pessoa.cpf || "-"}</td>

                  <td>{renderizarStatusPessoa(pessoa)}</td>

                  <td>
                    <button
                      type="button"
                      className="portaria-table-profile-button"
                      onClick={() => abrirPerfilPessoa(pessoa)}
                    >
                      <FaIdCard />
                      Ver
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  function renderizarTabelaVisitantes() {
    return (
      <div className="portaria-table-wrapper">
        <table className="portaria-table portaria-visitantes-table">
          <thead>
            <tr>
              <th>Visitante</th>
              <th>Documento</th>
              <th>Entrada</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {carregandoVisitantes ? (
              <tr>
                <td colSpan="5" className="portaria-empty">
                  Carregando visitantes...
                </td>
              </tr>
            ) : visitantesFiltrados.length === 0 ? (
              <tr>
                <td colSpan="5" className="portaria-empty">
                  Nenhum visitante encontrado.
                </td>
              </tr>
            ) : (
              visitantesFiltrados.map((visitante) => (
                <tr key={visitante.id}>
                  <td>
                    <strong>{visitante.nome || "-"}</strong>
                    <small>
                      {visitante.motivo_visita || "Sem motivo informado"}
                    </small>
                  </td>

                  <td>
                    <strong>{visitante.tipo_documento || "-"}</strong>
                    <small>{visitante.documento || "-"}</small>
                  </td>

                  <td>
                    <strong>
                      {formatarDataHora(visitante.entrada_permitida_de)}
                    </strong>
                    <small>
                      Até: {formatarDataHora(visitante.saida_permitida_ate)}
                    </small>
                  </td>

                  <td>{renderizarStatusVisitante(visitante)}</td>

                  <td>
                    <div className="portaria-table-actions">
                      {podeLiberarEntradaVisitante(visitante) && (
                        <button
                          type="button"
                          className="portaria-table-action-button"
                          onClick={() => abrirModalLiberacao(visitante)}
                          disabled={Boolean(acaoVisitanteEmAndamento)}
                        >
                          <FaDoorOpen />
                          Liberar
                        </button>
                      )}

                      {podeRecusarVisitante(visitante) &&
                        !podeLiberarEntradaVisitante(visitante) && (
                          <button
                            type="button"
                            className="portaria-table-action-button"
                            onClick={() => abrirModalRecusa(visitante)}
                            disabled={Boolean(acaoVisitanteEmAndamento)}
                          >
                            <FaBan />
                            Recusar
                          </button>
                        )}

                      <button
                        type="button"
                        className="portaria-table-profile-button"
                        onClick={() => abrirPerfilVisitante(visitante)}
                      >
                        <FaInfoCircle />
                        Perfil
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  function renderizarModalCadastroVisitante() {
    if (!modalVisitanteAberto) return null;

    return (
      <div className="portaria-modal-backdrop">
        <section className="portaria-modal-card portaria-visitor-modal">
          <header className="portaria-modal-header">
            <div>
              <span>Cadastro pela portaria</span>
              <h2>Novo visitante</h2>
              <p>
                Cadastre apenas visitantes operacionais. Tipos institucionais,
                palestrantes, convidados e eventos devem ser cadastrados pela
                Secretaria.
              </p>
            </div>

            <button
              type="button"
              onClick={fecharModalVisitante}
              aria-label="Fechar"
              disabled={salvandoVisitante}
            >
              <FaTimes />
            </button>
          </header>

          <form
            className="portaria-visitor-form"
            onSubmit={salvarVisitantePortaria}
          >
            {erroVisitante && (
              <div className="portaria-form-error">
                <FaExclamationTriangle />
                <span>{erroVisitante}</span>
              </div>
            )}

            <div className="portaria-form-grid">
              <label className="portaria-field portaria-field-large">
                Nome completo
                <input
                  type="text"
                  value={formVisitante.nome}
                  onChange={(event) =>
                    atualizarCampoVisitante("nome", event.target.value)
                  }
                  placeholder="Nome do visitante"
                  autoComplete="off"
                />
              </label>

              <label className="portaria-field">
                Tipo de documento
                <select
                  value={formVisitante.tipoDocumento}
                  onChange={(event) =>
                    atualizarTipoDocumentoVisitante(event.target.value)
                  }
                >
                  {TIPOS_DOCUMENTO_VISITANTE.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="portaria-field">
                Documento
                <input
                  type="text"
                  value={formVisitante.documento}
                  onChange={(event) =>
                    atualizarDocumentoVisitante(event.target.value)
                  }
                  placeholder={obterPlaceholderDocumento(
                    formVisitante.tipoDocumento
                  )}
                  autoComplete="off"
                />
              </label>

              <label className="portaria-field portaria-field-large">
                Tipo de visitante
                <select
                  value={formVisitante.tipoVisitante}
                  onChange={(event) =>
                    atualizarCampoVisitante("tipoVisitante", event.target.value)
                  }
                >
                  {TIPOS_VISITANTE_PORTARIA.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="portaria-field portaria-field-full">
                Motivo da visita
                <textarea
                  value={formVisitante.motivoVisita}
                  onChange={(event) =>
                    atualizarCampoVisitante("motivoVisita", event.target.value)
                  }
                  placeholder="Ex: Entrega, manutenção, atendimento administrativo..."
                  rows="2"
                />
              </label>

              <label className="portaria-field">
                Responsável interno
                <select
                  value={formVisitante.responsavelNome}
                  onChange={(event) =>
                    atualizarCampoVisitante(
                      "responsavelNome",
                      event.target.value
                    )
                  }
                >
                  {RESPONSAVEIS_PORTARIA.map((responsavel) => (
                    <option key={responsavel} value={responsavel}>
                      {responsavel}
                    </option>
                  ))}
                </select>
              </label>

              <label className="portaria-field">
                Setor
                <select
                  value={formVisitante.setor}
                  onChange={(event) =>
                    atualizarCampoVisitante("setor", event.target.value)
                  }
                >
                  {SETORES_PORTARIA.map((setor) => (
                    <option key={setor} value={setor}>
                      {setor}
                    </option>
                  ))}
                </select>
              </label>

              <label className="portaria-field">
                Data da entrada
                <input
                  type="date"
                  value={formVisitante.entradaPermitidaData}
                  onChange={(event) =>
                    atualizarCampoVisitante(
                      "entradaPermitidaData",
                      event.target.value
                    )
                  }
                />
              </label>

              <label className="portaria-field">
                Hora da entrada
                <input
                  type="time"
                  value={formVisitante.entradaPermitidaHora}
                  onChange={(event) =>
                    atualizarCampoVisitante(
                      "entradaPermitidaHora",
                      event.target.value
                    )
                  }
                />
              </label>

              <label className="portaria-field">
                Data da saída
                <input
                  type="date"
                  value={formVisitante.saidaPermitidaData}
                  onChange={(event) =>
                    atualizarCampoVisitante(
                      "saidaPermitidaData",
                      event.target.value
                    )
                  }
                />
              </label>

              <label className="portaria-field">
                Hora da saída
                <input
                  type="time"
                  value={formVisitante.saidaPermitidaHora}
                  onChange={(event) =>
                    atualizarCampoVisitante(
                      "saidaPermitidaHora",
                      event.target.value
                    )
                  }
                />
              </label>

              <label className="portaria-field portaria-field-full">
                Observação
                <textarea
                  value={formVisitante.observacao}
                  onChange={(event) =>
                    atualizarCampoVisitante("observacao", event.target.value)
                  }
                  placeholder="Opcional"
                  rows="2"
                />
              </label>
            </div>

            <div className="portaria-modal-actions">
              <button
                type="button"
                className="portaria-modal-secondary"
                onClick={fecharModalVisitante}
                disabled={salvandoVisitante}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="portaria-modal-primary"
                disabled={salvandoVisitante}
              >
                <FaSave />
                {salvandoVisitante ? "Salvando..." : "Salvar visitante"}
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  function renderizarModalLiberacaoVisitante() {
    if (!modalLiberacaoAberto || !visitanteLiberacao) return null;

    const processando = Boolean(acaoVisitanteEmAndamento);

    return (
      <div className="portaria-modal-backdrop">
        <section className="portaria-modal-card portaria-visitor-modal">
          <header className="portaria-modal-header">
            <div>
              <span>Liberação de entrada</span>
              <h2>{visitanteLiberacao.nome || "Visitante"}</h2>
              <p>Confirme a liberação da entrada com a senha do usuário logado.</p>
            </div>

            <button
              type="button"
              onClick={fecharModalLiberacao}
              aria-label="Fechar"
              disabled={processando}
            >
              <FaTimes />
            </button>
          </header>

          <div className="portaria-visitor-form">
            {erroLiberacao && (
              <div className="portaria-form-error">
                <FaExclamationTriangle />
                <span>{erroLiberacao}</span>
              </div>
            )}

            <div className="portaria-profile-info">
              <div>
                <span>Status atual</span>
                <strong>{obterStatusVisitante(visitanteLiberacao.status)}</strong>
              </div>

              <div>
                <span>Documento</span>
                <strong>
                  {visitanteLiberacao.tipo_documento || "-"}{" "}
                  {visitanteLiberacao.documento || "-"}
                </strong>
              </div>

              <div>
                <span>Entrada permitida</span>
                <strong>
                  {formatarDataHora(visitanteLiberacao.entrada_permitida_de)}
                </strong>
              </div>

              <div>
                <span>Saída permitida</span>
                <strong>
                  {formatarDataHora(visitanteLiberacao.saida_permitida_ate)}
                </strong>
              </div>
            </div>

            <div className="portaria-form-grid">
              <label className="portaria-field portaria-field-full">
                Senha do usuário logado
                <input
                  type="password"
                  value={senhaLiberacao}
                  onChange={(event) => setSenhaLiberacao(event.target.value)}
                  placeholder="Digite sua senha para liberar a entrada"
                  autoComplete="current-password"
                  disabled={processando}
                />
              </label>
            </div>

            <div className="portaria-modal-actions">
              <button
                type="button"
                className="portaria-modal-secondary"
                onClick={fecharModalLiberacao}
                disabled={processando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="portaria-visitor-action success"
                onClick={registrarLiberacaoVisitante}
                disabled={processando}
              >
                <FaDoorOpen />
                {acaoVisitanteEmAndamento === `entrada-${visitanteLiberacao.id}`
                  ? "Liberando..."
                  : "Confirmar liberação"}
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  function renderizarModalRecusaVisitante() {
    if (!modalRecusaAberto || !visitanteRecusa) return null;

    const processando = Boolean(acaoVisitanteEmAndamento);

    return (
      <div className="portaria-modal-backdrop">
        <section className="portaria-modal-card portaria-visitor-modal">
          <header className="portaria-modal-header">
            <div>
              <span>Recusa de entrada</span>
              <h2>{visitanteRecusa.nome || "Visitante"}</h2>
              <p>Informe o motivo da recusa e confirme com a senha do usuário.</p>
            </div>

            <button
              type="button"
              onClick={fecharModalRecusa}
              aria-label="Fechar"
              disabled={processando}
            >
              <FaTimes />
            </button>
          </header>

          <div className="portaria-visitor-form">
            {erroRecusa && (
              <div className="portaria-form-error">
                <FaExclamationTriangle />
                <span>{erroRecusa}</span>
              </div>
            )}

            <div className="portaria-profile-info">
              <div>
                <span>Status atual</span>
                <strong>{obterStatusVisitante(visitanteRecusa.status)}</strong>
              </div>

              <div>
                <span>Documento</span>
                <strong>
                  {visitanteRecusa.tipo_documento || "-"}{" "}
                  {visitanteRecusa.documento || "-"}
                </strong>
              </div>

              <div>
                <span>Responsável</span>
                <strong>{visitanteRecusa.responsavel_nome || "-"}</strong>
              </div>

              <div>
                <span>Entrada permitida</span>
                <strong>
                  {formatarDataHora(visitanteRecusa.entrada_permitida_de)}
                </strong>
              </div>
            </div>

            <div className="portaria-form-grid">
              <label className="portaria-field portaria-field-full">
                Motivo da recusa
                <textarea
                  value={motivoRecusa}
                  onChange={(event) => setMotivoRecusa(event.target.value)}
                  placeholder="Ex: visitante sem autorização do responsável."
                  rows="3"
                  disabled={processando}
                />
              </label>

              <label className="portaria-field portaria-field-full">
                Senha do usuário logado
                <input
                  type="password"
                  value={senhaRecusa}
                  onChange={(event) => setSenhaRecusa(event.target.value)}
                  placeholder="Digite sua senha para confirmar"
                  autoComplete="current-password"
                  disabled={processando}
                />
              </label>
            </div>

            <div className="portaria-modal-actions">
              <button
                type="button"
                className="portaria-modal-secondary"
                onClick={fecharModalRecusa}
                disabled={processando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="portaria-visitor-action danger"
                onClick={registrarRecusaVisitante}
                disabled={processando}
              >
                <FaBan />
                {acaoVisitanteEmAndamento === `negar-${visitanteRecusa.id}`
                  ? "Recusando..."
                  : "Confirmar recusa"}
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  useEffect(() => {
    telaFechadaRef.current = false;

    carregarPessoas();
    carregarVisitantes();

    async function iniciarSistemaCamera() {
      const existeCamera = await verificarCameraConectada();

      if (existeCamera) {
        iniciarCamera();
      }
    }

    iniciarSistemaCamera();

    const timer = setInterval(() => {
      setAgora(new Date());
    }, 1000);

    function aoMudarDispositivo() {
      verificarCameraConectada().then((existeCamera) => {
        if (!existeCamera) {
          pararCamera();
        }

        if (existeCamera && !iniciandoCameraRef.current) {
          iniciarCamera();
        }
      });
    }

    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener("devicechange", aoMudarDispositivo);
    }

    return () => {
      telaFechadaRef.current = true;

      clearInterval(timer);

      if (timerNotificacaoRef.current) {
        clearTimeout(timerNotificacaoRef.current);
      }

      if (navigator.mediaDevices?.removeEventListener) {
        navigator.mediaDevices.removeEventListener(
          "devicechange",
          aoMudarDispositivo
        );
      }

      pararCamera();
    };
  }, []);

  useEffect(() => {
    if (!cameraAtiva) return;

    const intervalo = setInterval(() => {
      if (telaFechadaRef.current) return;
      if (verificandoRef.current) return;

      verificarRostoAutomaticamente();
    }, INTERVALO_VERIFICACAO_MS);

    return () => clearInterval(intervalo);
  }, [cameraAtiva]);

  return (
    <main className="portaria-page">
      <header className="portaria-main-header">
        <div className="portaria-user-area">
          <div className="portaria-current-user">
            <div className="profile-avatar">
              {usuarioAtual.nome.charAt(0).toUpperCase()}
            </div>

            <div>
              <span>Usuário atual</span>
              <strong>{usuarioAtual.nome}</strong>
              <small>{usuarioAtual.email}</small>
            </div>
          </div>

          <button type="button" className="portaria-exit-button" onClick={sair}>
            <FaSignOutAlt />
            Sair
          </button>
        </div>

        {renderizarNotificacaoCabecalho()}

        <div className="portaria-header-right">
          <div className="portaria-clock">
            <strong>{formatarHora(agora)}</strong>
            <span>{formatarData(agora)}</span>
          </div>
        </div>
      </header>

      <section className="portaria-layout">
        <section className="portaria-camera-panel">
          <section className="portaria-camera-box">
            <video
              ref={videoRef}
              className="portaria-video"
              autoPlay
              muted
              playsInline
            />

            {!cameraAtiva && (
              <div className="portaria-camera-placeholder">
                <FaCamera />

                <strong>
                  {verificandoCamera
                    ? "Verificando câmera..."
                    : cameraConectada
                    ? "Câmera pronta"
                    : "Nenhuma câmera conectada"}
                </strong>

                <p>
                  {cameraConectada
                    ? "Aguarde o sistema iniciar a validação."
                    : "Conecte uma câmera ao computador e permita o acesso no navegador."}
                </p>

                {cameraConectada && (
                  <button
                    type="button"
                    className="portaria-camera-start-button"
                    onClick={iniciarCamera}
                    disabled={verificando}
                  >
                    Iniciar câmera
                  </button>
                )}
              </div>
            )}

            <canvas ref={canvasRef} hidden />
          </section>
        </section>

        <aside className="portaria-list-panel">
          {perfilSelecionado ? (
            renderizarPerfilPessoa()
          ) : visitanteSelecionado ? (
            renderizarPerfilVisitante()
          ) : (
            <>
              <header className="portaria-list-header">
                <div>
                  <span>Controle de acesso</span>
                  <h2>
                    {tipoLista === "pessoas"
                      ? "Pessoas autorizadas"
                      : "Visitantes"}
                  </h2>
                </div>

                <strong>
                  {tipoLista === "pessoas"
                    ? pessoasFiltradas.length
                    : visitantesFiltrados.length}
                </strong>
              </header>

              {erro && (
                <div className="portaria-form-error">
                  <FaExclamationTriangle />
                  <span>{erro}</span>
                </div>
              )}

              <div className="portaria-list-tabs">
                <button
                  type="button"
                  className={tipoLista === "pessoas" ? "active" : ""}
                  onClick={() => trocarLista("pessoas")}
                >
                  <FaUsers />
                  Pessoas
                </button>

                <button
                  type="button"
                  className={tipoLista === "visitantes" ? "active" : ""}
                  onClick={() => trocarLista("visitantes")}
                >
                  <FaUserShield />
                  Visitantes
                </button>
              </div>

              {tipoLista === "visitantes" && (
                <button
                  type="button"
                  className="portaria-new-visitor-button"
                  onClick={abrirModalVisitante}
                >
                  <FaPlus />
                  Novo visitante
                </button>
              )}

              <div className="portaria-search">
                <FaSearch />
                <input
                  type="text"
                  placeholder={
                    tipoLista === "pessoas"
                      ? "Buscar por nome, RA, CPF ou tipo..."
                      : "Buscar por nome, documento, responsável ou status..."
                  }
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                />
              </div>

              {tipoLista === "pessoas"
                ? renderizarTabelaPessoas()
                : renderizarTabelaVisitantes()}
            </>
          )}
        </aside>
      </section>

      {renderizarModalCadastroVisitante()}
      {renderizarModalLiberacaoVisitante()}
      {renderizarModalRecusaVisitante()}
    </main>
  );
}

export default PortariaDashboard;
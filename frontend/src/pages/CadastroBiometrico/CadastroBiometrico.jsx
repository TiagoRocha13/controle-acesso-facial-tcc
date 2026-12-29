import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaCamera,
  FaCheckCircle,
  FaExclamationTriangle,
  FaRedo,
  FaSave,
} from "react-icons/fa";

import "./CadastroBiometrico.css";

const PESSOAS_API = "http://localhost:8000/pessoas";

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

function CadastroBiometrico() {
  const navigate = useNavigate();
  const { id } = useParams();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const telaFechadaRef = useRef(false);
  const iniciandoCameraRef = useRef(false);

  const [registro, setRegistro] = useState(null);
  const [imagemCapturada, setImagemCapturada] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [cameraAtiva, setCameraAtiva] = useState(false);
  const [capturando, setCapturando] = useState(false);
  const [validando, setValidando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [avisoQualidade, setAvisoQualidade] = useState("");

  const [imagemAprovada, setImagemAprovada] = useState(false);
  const [retornoValidacao, setRetornoValidacao] = useState(null);
  const [retornoCadastro, setRetornoCadastro] = useState(null);

  const [agora, setAgora] = useState(new Date());

  const nomePessoa = registro?.nome || "Usuário não informado";
  const unidadePessoa = registro?.unidade || "FATEC Carapicuíba";
  const tipoPessoa = registro?.tipo_vinculo || "Tipo não informado";
  const identificadorPessoa =
    registro?.ra || registro?.cpf || "Identificador não informado";

  const statusLeitura = erro
    ? "Erro"
    : salvando
    ? "Salvando"
    : validando
    ? "Validando"
    : sucesso
    ? "Cadastrada"
    : imagemCapturada && imagemAprovada
    ? "Aprovada"
    : imagemCapturada && !imagemAprovada
    ? "Reprovada"
    : cameraAtiva
    ? "Câmera ativa"
    : "Câmera desligada";

  async function carregarRegistro() {
    try {
      setCarregando(true);
      setErro("");

      const resposta = await fetch(`${PESSOAS_API}/${id}`);

      if (!resposta.ok) {
        throw new Error("Registro não encontrado.");
      }

      const dados = await resposta.json();

      if (!telaFechadaRef.current) {
        setRegistro(dados);
      }
    } catch (error) {
      if (!telaFechadaRef.current) {
        setErro(error.message || "Não foi possível carregar o registro.");
      }
    } finally {
      if (!telaFechadaRef.current) {
        setCarregando(false);
      }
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
      setSucesso("");
      setAvisoQualidade("");
      setImagemCapturada("");
      setImagemAprovada(false);
      setRetornoValidacao(null);
      setRetornoCadastro(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Câmera indisponível.");
      }

      pararCamera();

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
      }
    } catch (error) {
      if (!telaFechadaRef.current) {
        setCameraAtiva(false);
        setErro(error.message || "Não foi possível acessar a câmera.");
      }
    } finally {
      iniciandoCameraRef.current = false;
    }
  }

  async function validarImagemNoBackend(imagemBase64) {
    const resposta = await fetch(`${PESSOAS_API}/${id}/biometria/validar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        imagem_base64: imagemBase64,
        atualizar_embedding: false,
        salvar_foto: false,
      }),
    });

    let dados = {};

    try {
      dados = await resposta.json();
    } catch {
      dados = {};
    }

    if (!resposta.ok) {
      return {
        aprovado: false,
        dados,
        mensagem: dados.detail || dados.message || "Imagem reprovada.",
      };
    }

    if (dados.aprovado === false) {
      return {
        aprovado: false,
        dados,
        mensagem: dados.mensagem || dados.message || "Imagem reprovada.",
      };
    }

    return {
      aprovado: true,
      dados,
      mensagem: dados.mensagem || dados.message || "Imagem aprovada.",
    };
  }

  async function capturarFace() {
    if (!videoRef.current || !canvasRef.current) {
      setErro("Câmera não encontrada.");
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video.videoWidth || !video.videoHeight) {
      setErro("Aguarde a câmera.");
      return;
    }

    try {
      setCapturando(true);
      setValidando(false);
      setErro("");
      setSucesso("");
      setAvisoQualidade("");
      setImagemAprovada(false);
      setRetornoValidacao(null);
      setRetornoCadastro(null);

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const contexto = canvas.getContext("2d");

      if (!contexto) {
        throw new Error("Falha na captura.");
      }

      contexto.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imagemBase64 = canvas.toDataURL("image/jpeg", 0.9);

      setImagemCapturada(imagemBase64);
      pararCamera();

      setCapturando(false);
      setValidando(true);
      setAvisoQualidade("Validando imagem...");

      const resultado = await validarImagemNoBackend(imagemBase64);

      if (telaFechadaRef.current) return;

      setRetornoValidacao(resultado.dados);
      setImagemAprovada(resultado.aprovado);

      if (!resultado.aprovado) {
        setSucesso("");
        setAvisoQualidade(resultado.mensagem);
        return;
      }

      setAvisoQualidade("");
      setSucesso(resultado.mensagem);
    } catch (error) {
      if (!telaFechadaRef.current) {
        setErro(error.message || "Falha na validação.");
        setImagemAprovada(false);
      }
    } finally {
      if (!telaFechadaRef.current) {
        setCapturando(false);
        setValidando(false);
      }
    }
  }

  async function cadastrarFace() {
    if (!imagemCapturada) {
      setErro("Capture uma imagem.");
      return;
    }

    if (!imagemAprovada) {
      setErro("Imagem reprovada.");
      return;
    }

    try {
      setSalvando(true);
      setErro("");
      setSucesso("");
      setAvisoQualidade("");
      setRetornoCadastro(null);

      const resposta = await fetch(`${PESSOAS_API}/${id}/biometria`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imagem_base64: imagemCapturada,
          atualizar_embedding: true,
          salvar_foto: false,
        }),
      });

      let dados = {};

      try {
        dados = await resposta.json();
      } catch {
        dados = {};
      }

      if (!resposta.ok) {
        const mensagem = dados.detail || dados.message || "Erro ao salvar biometria.";

        setImagemAprovada(false);
        setRetornoCadastro(dados);
        setAvisoQualidade(mensagem);
        return;
      }

      setRetornoCadastro(dados);
      setSucesso(dados.message || "Biometria cadastrada.");

      await carregarRegistro();

      setTimeout(() => {
        if (!telaFechadaRef.current) {
          navigate("/secretaria");
        }
      }, 1000);
    } catch (error) {
      setErro(error.message || "Erro ao salvar biometria.");
    } finally {
      setSalvando(false);
    }
  }

  function voltar() {
    telaFechadaRef.current = true;
    pararCamera();
    navigate("/secretaria");
  }

  useEffect(() => {
    telaFechadaRef.current = false;

    carregarRegistro();
    iniciarCamera();

    const timer = setInterval(() => {
      setAgora(new Date());
    }, 1000);

    return () => {
      telaFechadaRef.current = true;
      clearInterval(timer);
      pararCamera();
    };
  }, [id]);

  return (
    <main className="biometria-page">
      <section className="leitor-layout">
        <aside className="leitor-left">
          <div className="clock-box">
            <strong>{formatarData(agora)}</strong>
            <h2>{formatarHora(agora)}</h2>
          </div>

          <div className="status-box">
            <strong>Câmera:</strong>
            <span className={cameraAtiva ? "status-ok" : "status-off"}>
              {cameraAtiva ? "Conectada" : "Desconectada"}
            </span>
          </div>
        </aside>

        <section className="leitor-main">
          <header className="leitor-person-header">
            <div>
              <span>Cadastro biométrico</span>
              <h1>{carregando ? "Carregando pessoa..." : nomePessoa}</h1>
              <p>
                {tipoPessoa} • {unidadePessoa}
              </p>
              <small>{identificadorPessoa}</small>
            </div>

            <strong
              className={
                erro
                  ? "leitor-status error"
                  : sucesso
                  ? "leitor-status success"
                  : avisoQualidade && imagemCapturada && !imagemAprovada
                  ? "leitor-status warning"
                  : imagemCapturada && imagemAprovada
                  ? "leitor-status success"
                  : "leitor-status neutral"
              }
            >
              {statusLeitura}
            </strong>
          </header>

          <section className="camera-stage">
            {!imagemCapturada && (
              <video
                ref={videoRef}
                className="camera-video"
                autoPlay
                muted
                playsInline
              />
            )}

            {imagemCapturada && (
              <img
                src={imagemCapturada}
                alt="Face capturada"
                className="camera-preview"
              />
            )}

            {!cameraAtiva && !imagemCapturada && (
              <div className="camera-placeholder">
                <FaCamera />
                <strong>Câmera desligada</strong>
                <p>Permita o acesso à câmera.</p>
              </div>
            )}

            <canvas ref={canvasRef} hidden />
          </section>

          {(erro || sucesso || avisoQualidade) && (
            <div
              className={
                erro
                  ? "reader-alert error"
                  : avisoQualidade && !imagemAprovada
                  ? "reader-alert warning"
                  : "reader-alert success"
              }
            >
              {erro || avisoQualidade ? (
                <FaExclamationTriangle />
              ) : (
                <FaCheckCircle />
              )}

              <span>{erro || avisoQualidade || sucesso}</span>
            </div>
          )}
        </section>

        <aside className="leitor-right">
          <button type="button" className="back-action" onClick={voltar}>
            <FaArrowLeft />
            Voltar
          </button>

          <div className="reader-actions">
            {!cameraAtiva && !imagemCapturada && (
              <button
                type="button"
                className="green-action"
                onClick={iniciarCamera}
                disabled={salvando || capturando || validando}
              >
                <FaCamera />
                Iniciar
              </button>
            )}

            {cameraAtiva && !imagemCapturada && (
              <button
                type="button"
                className="green-action"
                onClick={capturarFace}
                disabled={salvando || capturando || validando}
              >
                <FaCamera />
                {capturando ? "Capturando..." : "Capturar"}
              </button>
            )}

            {imagemCapturada && (
              <>
                <button
                  type="button"
                  className="outline-action"
                  onClick={iniciarCamera}
                  disabled={salvando || capturando || validando}
                >
                  <FaRedo />
                  Refazer
                </button>

                <button
                  type="button"
                  className="green-action"
                  onClick={cadastrarFace}
                  disabled={
                    salvando ||
                    capturando ||
                    validando ||
                    !imagemAprovada
                  }
                  title={
                    !imagemAprovada
                      ? "Imagem reprovada."
                      : "Salvar biometria"
                  }
                >
                  <FaSave />
                  {salvando ? "Salvando..." : "Salvar"}
                </button>
              </>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}

export default CadastroBiometrico;
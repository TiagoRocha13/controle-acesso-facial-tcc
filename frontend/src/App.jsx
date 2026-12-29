import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

/* Autenticação */
import Login from "./pages/autenticacao/login/login";
import Cadastro from "./pages/autenticacao/cadastro/cadastro";
import RecuperarSenha from "./pages/autenticacao/recuperar-senha/recuperar-senha";
import RedefinirSenha from "./pages/autenticacao/redefinir-senha/redefinir-senha";
import ValidarCodigoSenha from "./pages/autenticacao/validar-codigo-senha/validar-codigo-senha";

/* Administrador */
import DashboardAdministrador from "./pages/administrador/dashboard/dashboard";
import UsuariosSistema from "./pages/administrador/usuarios-sistema/usuarios-sistema";
import PessoasAutorizadasAdmin from "./pages/administrador/pessoas-autorizadas/pessoas-autorizadas";
import Visitantes from "./pages/administrador/visitantes/visitantes";
import Relatorios from "./pages/administrador/relatorios/relatorios";

/* Secretaria */
import DashboardSecretaria from "./pages/secretaria/dashboard/dashboard";
import VisitantesSecretaria from "./pages/secretaria/visitantes/visitantes";

/* Biometria */
import CadastroBiometrico from "./pages/CadastroBiometrico/CadastroBiometrico";

/* Portaria */
import DashboardPortaria from "./pages/portaria/dashboard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Autenticação */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/recuperar-senha" element={<RecuperarSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="/validar-codigo-senha" element={<ValidarCodigoSenha />} />

        {/* Administrador */}
        <Route path="/administrador" element={<DashboardAdministrador />} />

        <Route
          path="/administrador/usuarios-sistema"
          element={<UsuariosSistema />}
        />

        <Route
          path="/administrador/pessoas-autorizadas"
          element={<PessoasAutorizadasAdmin />}
        />

        <Route
          path="/administrador/visitantes"
          element={<Visitantes />}
        />

        <Route
          path="/administrador/relatorios"
          element={<Relatorios />}
        />

        {/* Secretaria */}
        <Route path="/secretaria" element={<DashboardSecretaria />} />

        <Route
          path="/secretaria/visitantes"
          element={<VisitantesSecretaria />}
        />

        {/* Cadastro biométrico facial */}
        <Route
          path="/secretaria/cadastro-biometrico/:id"
          element={<CadastroBiometrico />}
        />

        {/* Portaria */}
        <Route path="/portaria" element={<DashboardPortaria />} />

        {/* Rota inválida */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
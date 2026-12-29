import { useLocation, useNavigate } from "react-router-dom";
import {
  FaClipboardCheck,
  FaLayerGroup,
  FaSignOutAlt,
  FaUserCheck,
  FaUserCog,
  FaUsers,
} from "react-icons/fa";

import logo from "../../assets/logo.png";
import "./AdminSidebar.css";

const menuPrincipal = [
  {
    label: "Painel",
    rota: "/administrador",
    icon: <FaLayerGroup />,
  },
  {
    label: "Pessoas Autorizadas",
    rota: "/administrador/pessoas-autorizadas",
    icon: <FaUsers />,
  },
  {
    label: "Visitantes",
    rota: "/administrador/visitantes",
    icon: <FaUserCheck />,
  },
  {
    label: "Usuários do sistema",
    rota: "/administrador/usuarios-sistema",
    icon: <FaUserCog />,
  },
  {
    label: "Relatórios",
    rota: "/administrador/relatorios",
    icon: <FaClipboardCheck />,
  },
];

function AdminSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const nomeUsuario =
    localStorage.getItem("usuarioNome") || "Administrador Geral";

  const emailUsuario =
    localStorage.getItem("usuarioEmail") || "admin@sistema.com";

  const sair = () => {
    localStorage.removeItem("usuarioEmail");
    localStorage.removeItem("usuarioNome");
    localStorage.removeItem("nivelUsuario");
    localStorage.removeItem("perfilAcesso");

    navigate("/login");
  };

  const verificarItemAtivo = (rota) => {
    return location.pathname === rota;
  };

  return (
    <aside className="admin-sidebar">
      <div className="sidebar-header">
        <img src={logo} alt="Centro Paula Souza" />

        <div>
          <strong>Controle de Acesso</strong>
          <span>Administração Geral</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuPrincipal.map((item) => (
          <button
            key={item.label}
            type="button"
            className={
              verificarItemAtivo(item.rota) ? "nav-item active" : "nav-item"
            }
            onClick={() => navigate(item.rota)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-profile">
          <div className="profile-avatar">
            {nomeUsuario.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{nomeUsuario}</strong>
            <span>{emailUsuario}</span>
          </div>
        </div>

        <button type="button" className="logout-button" onClick={sair}>
          <FaSignOutAlt />
          Sair
        </button>
      </div>
    </aside>
  );
}

export default AdminSidebar;
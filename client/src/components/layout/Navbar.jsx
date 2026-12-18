import { CheckSquare, LogOut, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Navbar({ onNewTask }) {
  const { user, logout } = useAuth();
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || 'U';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <CheckSquare size={18} />
          </div>
          <span>TaskFlow AI</span>
        </div>

        <div className="navbar-user">
          <button type="button" className="btn btn-primary btn-sm" onClick={onNewTask}>
            <Plus size={16} />
            New Task
          </button>

          <div className="user-pill" title={user?.email}>
            <div className="user-avatar">{initial}</div>
            <span className="user-name">{user?.name}</span>
          </div>

          <button type="button" className="btn btn-ghost btn-sm" onClick={logout} title="Sign out">
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}


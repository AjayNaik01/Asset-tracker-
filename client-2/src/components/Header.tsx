import React from 'react';
import { LogOut } from 'lucide-react';

interface HeaderProps {
  title?: string;
  onLogout: () => void;
}

import { useAppSelector } from '../store/hooks';

export const Header: React.FC<HeaderProps> = ({ title, onLogout }) => {
  const { user } = useAppSelector((state) => state.auth);
  const userName = user?.name || 'User Account';
  const userRole = user?.role || 'staff';

  return (
    <header className="header">
      <div className="header-search mobile-only">
        <h2 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--accent-brand)', opacity: 0.8 }}>{title}</h2>
      </div>

      <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginLeft: 'auto' }}>

        <div className="user-profile-box" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: '700', color: 'var(--text-main)' }}>{userName}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }} className="text-role">{userRole}</div>
          </div>
          <button
            onClick={onLogout}
            title="Sign Out"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-secondary)',
              color: 'var(--accent-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

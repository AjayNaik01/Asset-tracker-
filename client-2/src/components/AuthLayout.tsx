import React from 'react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="auth-container" style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: 'var(--bg-page)',
      padding: '1rem'
    }}>
      <div className="auth-card card" style={{ 
        maxWidth: '440px', 
        width: '100%', 
        padding: '2.5rem 2rem',
        textAlign: 'center'
      }}>
        <div style={{ marginBottom: '1.25rem' }}>
          <img src="/logo.png" alt="Asset Tracker Logo" style={{ width: '64px', height: '64px', borderRadius: '12px' }} />
        </div>
        <div className="sidebar-header" style={{ justifyContent: 'center', marginBottom: '1.5rem', marginTop: '0', fontSize: '1.5rem' }}>
          <span>Asset Tracker</span>
        </div>
        {children}
      </div>
    </div>
  );
};

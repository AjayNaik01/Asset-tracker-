import React from 'react';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { BottomNav } from '../components/BottomNav';
import { useLocation } from 'react-router-dom';

interface DashboardLayoutProps {
  children: React.ReactNode;
  onLogout: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, onLogout }) => {
  const location = useLocation();
  const pathName = location.pathname.split('/')[1] || 'Dashboard';
  const displayTitle = pathName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-wrapper">
        <Header title={displayTitle} onLogout={onLogout} />
        <main className="main-content" style={{ position: 'relative' }}>
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
};

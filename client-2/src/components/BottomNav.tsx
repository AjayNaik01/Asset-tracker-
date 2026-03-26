import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Users,
  Package,
  Maximize,
  FileText,
  MapPin
} from 'lucide-react';

import { useAppSelector } from '../store/hooks';

export const BottomNav: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const permissions: string[] = user?.permissions || [];

  const menuItems = [
    { icon: <Users className="bottom-nav-icon" />, label: 'Users', path: '/users', permission: 'VIEW_USER' },
    { icon: <Package className="bottom-nav-icon" />, label: 'Assets', path: '/assets', permission: 'VIEW_ASSET' },
    { icon: <MapPin className="bottom-nav-icon" />, label: 'Locations', path: '/locations', permission: 'VIEW_LOCATION' },
    { icon: <FileText className="bottom-nav-icon" />, label: 'Reports', path: '/reports', permission: 'VIEW_REPORT' },
  ];

  const visibleItems = menuItems.filter(item => permissions.includes(item.permission));

  return (
    <nav className="bottom-nav">
      {visibleItems.some(i => i.path === '/users') && (
        <NavLink to="/users" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Users className="bottom-nav-icon" />
          <span>Users</span>
        </NavLink>
      )}

      {visibleItems.some(i => i.path === '/assets') && (
        <NavLink to="/assets" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Package className="bottom-nav-icon" />
          <span>Assets</span>
        </NavLink>
      )}

      {permissions.includes('SCAN_ASSET') && (
        <NavLink to="/scan" className="bottom-nav-item">
          <div className="scan-btn-mobile">
            <Maximize size={24} />
          </div>
        </NavLink>
      )}

      {visibleItems.some(i => i.path === '/locations') && (
        <NavLink to="/locations" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <MapPin className="bottom-nav-icon" />
          <span>Locations</span>
        </NavLink>
      )}

      {visibleItems.some(i => i.path === '/reports') && (
        <NavLink to="/reports" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{
              position: 'absolute',
              top: '-5px',
              right: '-5px',
              background: '#ef4444',
              color: 'white',
              fontSize: '0.6rem',
              padding: '1px 4px',
              borderRadius: '10px',
              border: '2px solid var(--bg-surface)',
              fontWeight: '700',
              zIndex: 10
            }}>
              3
            </span>
            <FileText className="bottom-nav-icon" />
          </div>
          <span>Reports</span>
        </NavLink>
      )}
    </nav>
  );
};

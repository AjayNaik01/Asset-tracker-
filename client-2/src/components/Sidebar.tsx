import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Users,
  Package,
  MapPin,
  FileText,
  Maximize,
} from 'lucide-react';

import { useAppSelector } from '../store/hooks';

export const Sidebar: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const permissions: string[] = user?.permissions || [];

  const allItems = [
    { icon: <Maximize size={20} />, label: 'Scan Asset', path: '/scan', permission: 'SCAN_ASSET' },
    { icon: <Package size={20} />, label: 'Assets', path: '/assets', permission: 'VIEW_ASSET' },
    { icon: <Users size={20} />, label: 'Users', path: '/users', permission: 'VIEW_USER' },
    { icon: <MapPin size={20} />, label: 'Locations', path: '/locations', permission: 'VIEW_LOCATION' },
    { icon: <FileText size={20} />, label: 'Reports', path: '/reports', permission: 'VIEW_REPORT' },
  ];

  const menuItems = allItems.filter(item => permissions.includes(item.permission));

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <span>Asset Tracker</span>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item, index) => (
          <NavLink
            key={index}
            to={item.path}
            className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

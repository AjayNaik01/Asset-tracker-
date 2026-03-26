import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { toast } from 'react-toastify';
import {
  FileDown,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  UserPlus,
  Edit2,
  Trash2
} from 'lucide-react';

interface UserMember {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

import { useAppSelector } from '../store/hooks';
import { authService } from '../services/authService';

export const Users: React.FC = () => {
  const { user: currentUser, token } = useAppSelector((state) => state.auth);
  const permissions: string[] = currentUser?.permissions || [];
  const canCreate = permissions.includes('CREATE_USER');
  const canEdit = permissions.includes('EDIT_USER');
  const canDelete = permissions.includes('DELETE_USER');
  const canAssignRole = permissions.includes('ASSIGN_ROLE');
  const canToggleStatus = permissions.includes('TOGGLE_USER_STATUS');
  const [users, setUsers] = useState<UserMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff'
  });
  const [editingUser, setEditingUser] = useState<UserMember | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await authService.getUsers(token || '');
      const filteredUsers = (data.data || []).filter((u: any) =>
        u.email !== 'admin@ats.com' && u._id !== (currentUser?._id || currentUser?._id)
      );

      setUsers(filteredUsers);
      setTotalPages(data.pages || 1);
      setTotalUsers(data.total || 0);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, currentPage]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await authService.updateUserRole(token || '', userId, newRole);
      setUsers(users.map(u => u._id === userId ? { ...u, role: newRole } : u));
      toast.success('User role updated successfully');
    } catch (err) {
      toast.error('Failed to update user role');
    }
  };

  const handleStatusToggle = async (userId: string, currentStatus: boolean) => {
    try {
      await authService.updateUserStatus(token || '', userId, !currentStatus);
      setUsers(users.map(u => u._id === userId ? { ...u, isActive: !currentStatus } : u));
      toast.success(`User ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
    } catch (err) {
      toast.error('Failed to update user status');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await authService.deleteUser(token || '', userId);
      toast.success('User deleted successfully');
      fetchUsers();
    } catch (err) {
      toast.error('Failed to delete user');
    }
  };

  const handleEditClick = (user: UserMember) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '', 
      role: user.role
    });
    setIsModalOpen(true);
  };

  const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      if (editingUser) {
        await authService.updateUser(token || '', editingUser._id, formData);
        toast.success('User updated successfully');
      } else {
        await authService.createUser(token || '', formData);
        toast.success('User created successfully');
      }
      setIsModalOpen(false);
      setEditingUser(null);
      setFormData({ name: '', email: '', password: '', role: 'staff' });
      fetchUsers();
    } catch (err: any) {
      toast.error(err.error || 'Operation failed');
    } finally {
      setModalLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="page-container animate-in">
      {/* Action Header */}
      <div className="flex-between mb-8">
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '710', marginBottom: '0.25rem' }}>Users Management</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Total: {totalUsers} Active Members</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-secondary desktop-only" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-main)',
            backgroundColor: 'white',
            fontWeight: '600',
            cursor: 'pointer'
          }}>
            <FileDown size={18} />
            Export
          </button>
          {canCreate && (
            <button
              className="btn-primary"
              style={{ padding: '0.75rem 1.25rem' }}
              onClick={() => {
                setEditingUser(null);
                setFormData({ name: '', email: '', password: '', role: 'staff' });
                setIsModalOpen(true);
              }}
            >
              <Plus size={18} />
              <span className="desktop-only">Add New User</span>
              <span className="mobile-only">Add</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="card mb-6" style={{ padding: '1rem', border: 'none' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by name or email..."
              style={{
                width: '100%',
                padding: '0.75rem 1rem 0.75rem 2.5rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                outline: 'none',
                backgroundColor: 'var(--bg-page)',
                fontSize: '0.875rem'
              }}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th className="desktop-only">ID</th>
                <th>User Details</th>
                <th className="desktop-only">Joined</th>
                <th style={{ width: '150px' }}>Role</th>
                <th style={{ width: '150px' }}>Status</th>
                <th style={{ width: '60px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <div className="flex-center" style={{ gap: '0.5rem' }}>
                      <div className="spinner"></div>
                      Loading users data...
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No users found matching your search.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id}>
                    <td className="desktop-only" data-label="ID" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      #{user._id.slice(-6).toUpperCase()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '600', color: 'var(--text-main)' }}>{user.name}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</span>
                      </div>
                    </td>
                    <td className="desktop-only" data-label="Joined" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td data-label="Role" style={{ width: '150px' }}>
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                        disabled={!canAssignRole}
                        style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-page)',
                          fontSize: '0.875rem',
                          color: 'var(--text-main)',
                          cursor: canAssignRole ? 'pointer' : 'not-allowed',
                          outline: 'none',
                          width: '120px',
                          opacity: canAssignRole ? 1 : 0.6
                        }}
                      >
                        <option value="admin">Admin</option>
                        <option value="manager">Manager</option>
                        <option value="staff">Staff</option>
                      </select>
                    </td>
                    <td data-label="Status" style={{ width: '150px' }}>
                      <label className="switch" style={{ opacity: canToggleStatus ? 1 : 0.6, cursor: canToggleStatus ? 'pointer' : 'not-allowed' }}>
                        <input
                          type="checkbox"
                          checked={user.isActive}
                          disabled={!canToggleStatus}
                          onChange={() => handleStatusToggle(user._id, user.isActive)}
                        />
                        <span className="slider"></span>
                      </label>
                    </td>
                    <td data-label="Action">
                      <div style={{ display: 'flex', gap: '0.50rem' }}>
                        {canEdit && (
                          <button 
                            onClick={() => handleEditClick(user)}
                            style={{ background: 'var(--accent-secondary)', border: 'none', cursor: 'pointer', color: 'var(--accent-brand)', padding: '0.5rem', borderRadius: 'var(--radius-sm)', display: 'flex' }}
                          >
                            <Edit2 size={16} />
                          </button>
                        )}
                        {canDelete && (
                          <button 
                            onClick={() => handleDeleteUser(user._id)}
                            style={{ background: '#fee2e2', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '0.5rem', borderRadius: 'var(--radius-sm)', display: 'flex' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding: '1.25rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Showing <span style={{ fontWeight: '600', color: 'var(--text-main)' }}>{users.length}</span> results
          </div>
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <ChevronLeft size={18} />
            </button>

            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i + 1}
                className={`pagination-btn ${currentPage === i + 1 ? 'active' : ''}`}
                onClick={() => handlePageChange(i + 1)}
              >
                {i + 1}
              </button>
            ))}

            <button
              className="pagination-btn"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Add User Modal */}
      {isModalOpen && ReactDOM.createPortal(
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(20, 27, 46, 0.6)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1.25rem'
        }}>
          <div className="card animate-in" style={{
            width: '100%',
            maxWidth: '500px',
            padding: 0,
            overflow: 'hidden',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.5rem',
              borderBottom: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--accent-secondary)',
                  color: 'var(--accent-brand)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <UserPlus size={20} />
                </div>
                 <div>
                   <h2 style={{ fontSize: '1.25rem', fontWeight: '700' }}>{editingUser ? 'Edit User' : 'Add New User'}</h2>
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{editingUser ? 'Modify user account details' : 'Create a new team member account'}</p>
                 </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitUser} style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                   <label className="required-label" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem' }}>Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      outline: 'none',
                      backgroundColor: 'var(--bg-page)',
                      fontSize: '0.875rem'
                    }}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                   <label className="required-label" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem' }}>Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      outline: 'none',
                      backgroundColor: 'var(--bg-page)',
                      fontSize: '0.875rem'
                    }}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div>
                   <label className={editingUser ? "" : "required-label"} style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem' }}>Password</label>
                  <input
                    type="password"
                     placeholder={editingUser ? "Leave blank to keep current" : "Minimum 6 characters"}
                     required={!editingUser}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      outline: 'none',
                      backgroundColor: 'var(--bg-page)',
                      fontSize: '0.875rem'
                    }}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>

                <div>
                   <label className="required-label" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem' }}>Access Role</label>
                  <select
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      outline: 'none',
                      backgroundColor: 'var(--bg-page)',
                      fontSize: '0.875rem',
                      cursor: 'pointer'
                    }}
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="staff">Staff - Basic access</option>
                    <option value="manager">Manager - Inventory control</option>
                    <option value="admin">Admin - Full system access</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'white',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="btn-primary"
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    justifyContent: 'center',
                    fontWeight: '600'
                  }}
                >
                   {modalLoading ? (editingUser ? 'Updating...' : 'Creating...') : (editingUser ? 'Save Changes' : 'Create User')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

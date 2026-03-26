import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { toast } from 'react-toastify';
import {
  Building2, Plus, Trash2, Search, ChevronDown, ChevronRight,
  MapPin, X, Edit2, Layers, DoorOpen, Building
} from 'lucide-react';
import { useAppSelector } from '../store/hooks';
import { locationService } from '../services/locationService';

export interface LocationNode {
  _id: string;
  name: string;
  type: string;
  parentId: string | null;
  children?: LocationNode[];
  buildingName?: string;
}

/* ─── Type colour palette (uses CSS vars as fallback) ─────────────────────── */
const TYPE_META: Record<string, { color: string; bg: string; label: string }> = {
  campus: { color: '#6366f1', bg: 'rgba(99,102,241,0.10)', label: 'Campus' },
  building: { color: '#0ea5e9', bg: 'rgba(14,165,233,0.10)', label: 'Building' },
  floor: { color: '#10b981', bg: 'rgba(16,185,129,0.10)', label: 'Floor' },
  zone: { color: '#f59e0b', bg: 'rgba(245,158,11,0.10)', label: 'Zone' },
  room: { color: '#ec4899', bg: 'rgba(236,72,153,0.10)', label: 'Room' },
  'desk / station': { color: '#8b5cf6', bg: 'rgba(139,92,246,0.10)', label: 'Desk / Station' },
  'storage closet': { color: '#64748b', bg: 'rgba(100,116,139,0.10)', label: 'Storage Closet' },
  'other (custom)': { color: '#94a3b8', bg: 'rgba(148,163,184,0.10)', label: 'Other' },
};

const HIERARCHY = [
  'Campus',
  'Building',
  'Floor',
  'Zone',
  'Room',
  'Desk / Station',
  'Storage closet',
  'Other (custom)'
];

const getMeta = (type = '') =>
  TYPE_META[type.toLowerCase()] ?? { color: 'var(--accent-brand)', bg: 'rgba(99,102,241,0.08)', label: type || 'Node' };

export const Locations: React.FC = () => {
  const { user, token } = useAppSelector((state) => state.auth);
  const permissions: string[] = user?.permissions || [];
  const canCreate = permissions.includes('CREATE_LOCATION');
  const canEdit = permissions.includes('EDIT_LOCATION');
  const canDelete = permissions.includes('DELETE_LOCATION');
  const canManage = canEdit || canDelete;

  const [locations, setLocations] = useState<LocationNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<{ name: string; type: string; parentId: string | null }>({
    name: '', type: 'Building', parentId: null,
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [locationToDelete, setLocationToDelete] = useState<LocationNode | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  /* ─── Data ─────────────────────────────────────────────────────────────── */
  const fetchLocations = async () => {
    setLoading(true);
    try {
      const data = await locationService.getLocations(token || '');
      setLocations(Array.isArray(data) ? data : []);
    } catch { toast.error('Failed to load locations'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLocations(); }, []);

  const tree = useMemo(() => {
    const map = new Map<string, LocationNode>();
    const roots: LocationNode[] = [];
    const nodes = locations.map(l => ({ ...l, children: [] }));
    nodes.forEach(n => map.set(n._id, n));
    nodes.forEach(n => {
      if (n.parentId && map.has(n.parentId)) map.get(n.parentId)!.children!.push(n);
      else roots.push(n);
    });
    return roots;
  }, [locations]);

  const toggleExpand = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  /* ─── CRUD ─────────────────────────────────────────────────────────────── */
  const openCreateRoot = () => {
    setEditingId(null);
    setFormData({ name: '', type: 'Campus', parentId: null });
    setIsModalOpen(true);
  };

  const openAddChild = (parent: LocationNode) => {
    setEditingId(null);
    const parentIdx = HIERARCHY.indexOf(parent.type);
    const nextType = parentIdx !== -1 && parentIdx < HIERARCHY.length - 2
      ? HIERARCHY[parentIdx + 1]
      : 'Other (custom)';

    setFormData({ name: '', type: nextType, parentId: parent._id });
    setExpandedIds(prev => new Set(prev).add(parent._id));
    setIsModalOpen(true);
  };

  const openEdit = (loc: LocationNode) => {
    setEditingId(loc._id);
    setFormData({ name: loc.name, type: loc.type, parentId: loc.parentId });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { toast.error('Name is required'); return; }
    const trimmedName = formData.name.trim();
    const isDuplicate = locations.some(
      loc => loc.name.trim().toLowerCase() === trimmedName.toLowerCase()
        && loc.parentId === formData.parentId
        && loc._id !== editingId,
    );
    if (isDuplicate) { toast.error(`A location named "${trimmedName}" already exists here`); return; }

    setModalLoading(true);
    try {
      if (editingId) {
        await locationService.updateLocation(token || '', editingId, formData);
        toast.success('Location updated!');
      } else {
        await locationService.createLocation(token || '', formData);
        toast.success('Location created!');
      }
      setIsModalOpen(false);
      fetchLocations();
    } catch (error: any) {
      toast.error(error.error || 'Operation failed');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = (loc: LocationNode) => {
    setLocationToDelete(loc);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!locationToDelete) return;
    setIsDeleting(true);
    try {
      await locationService.deleteLocation(token || '', locationToDelete._id);
      toast.success('Location and sub-nodes deleted');
      setIsDeleteModalOpen(false);
      fetchLocations();
    } catch (error: any) {
      toast.error(error.error || 'Delete failed');
    } finally {
      setIsDeleting(false);
      setLocationToDelete(null);
    }
  };

  const getTypeIcon = (type = '', size = 15) => {
    switch (type.toLowerCase()) {
      case 'campus': return <MapPin size={size} />;
      case 'building': return <Building2 size={size} />;
      case 'floor': return <Layers size={size} />;
      case 'zone': return <Building size={size} />;
      case 'room': return <DoorOpen size={size} />;
      case 'desk / station': return <MapPin size={size} />;
      case 'storage closet': return <Building size={size} />;
      default: return <MapPin size={size} />;
    }
  };

  /* ─── Search helpers ───────────────────────────────────────────────────── */
  const hasMatchingDescendant = (node: LocationNode): boolean => {
    if (node.name.toLowerCase().includes(searchTerm.toLowerCase())) return true;
    return (node.children || []).some(hasMatchingDescendant);
  };

  const renderTree = (nodes: LocationNode[], level = 0) => {
    const visible = nodes.filter(loc => {
      if (!searchTerm) return true;
      return hasMatchingDescendant(loc);
    });

    return visible.map((loc, idx) => {
      const children = loc.children || [];
      const hasChildren = children.length > 0;
      const isOpen = expandedIds.has(loc._id) || searchTerm.length > 0;
      const meta = getMeta(loc.type);
      const isLastNode = idx === visible.length - 1;

      return (
        <div key={loc._id} style={{ position: 'relative' }}>
          {/* Vertical connector line */}
          {level > 0 && (
            <div style={{
              position: 'absolute', left: -20, top: 0, bottom: isLastNode ? '50%' : 0,
              width: 1, background: 'var(--border-color)', zIndex: 0,
            }} />
          )}
          {/* Horizontal elbow */}
          {level > 0 && (
            <div style={{
              position: 'absolute', left: -20, top: '50%', width: 14, height: 1,
              background: 'var(--border-color)', zIndex: 0,
            }} />
          )}

          <div
            className="loc-node"
            onClick={(e) => hasChildren ? toggleExpand(loc._id, e) : undefined}
            style={{
              position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center',
              gap: '0.6rem', marginBottom: '0.35rem', padding: '0.5rem 0.65rem 0.5rem 0.55rem',
              borderRadius: 10, border: `1px solid var(--border-color)`, background: 'var(--bg-surface)',
              cursor: hasChildren ? 'pointer' : 'default', transition: 'box-shadow 0.18s, border-color 0.18s',
              overflow: 'hidden',
            }}
          >
            <div style={{
              position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
              borderRadius: '10px 0 0 10px', background: meta.color, opacity: 0.85,
            }} />

            <div style={{
              width: 20, height: 20, marginLeft: 4, display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: 'var(--text-muted)', flexShrink: 0,
            }}>
              {hasChildren ? (isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />) : <div style={{ width: 13 }} />}
            </div>

            <div style={{
              width: 30, height: 30, borderRadius: 8, background: meta.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: meta.color, flexShrink: 0,
            }}>
              {getTypeIcon(loc.type, 14)}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{
                  fontWeight: 600, fontSize: level === 0 ? '0.92rem' : '0.865rem',
                  color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden',
                  textOverflow: 'ellipsis', maxWidth: '22ch',
                }}>
                  {loc.name || loc.buildingName || 'Unnamed Location'}
                </span>
                <span className="badge-role" style={{
                  fontSize: '0.625rem', fontWeight: 800, letterSpacing: '0.04em',
                  padding: '0.15rem 0.6rem', height: 'fit-content', background: meta.bg,
                  color: meta.color, border: `1px solid ${meta.color}33`,
                  textTransform: 'uppercase', borderRadius: '1rem', minWidth: 'unset'
                }}>
                  {meta.label}
                </span>
                {hasChildren && (
                  <span style={{
                    fontSize: '0.625rem', fontWeight: 800, padding: '0.15rem 0.5rem',
                    borderRadius: '1rem', background: 'var(--bg-page)', color: 'var(--text-muted)',
                    border: '1px solid var(--border-color)',
                  }}>
                    {children.length} SUB
                  </span>
                )}
              </div>
            </div>

            {(canCreate || canManage) && (
              <div className="loc-actions" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                {canCreate && <button type="button" onClick={() => openAddChild(loc)} title="Add child" style={actionBtn()}><Plus size={12} /></button>}
                {canEdit && <button type="button" onClick={() => openEdit(loc)} title="Edit" style={actionBtn(meta.color)}><Edit2 size={12} /></button>}
                {canDelete && <button type="button" onClick={() => handleDelete(loc)} title="Delete" style={actionBtn('#ef4444')}><Trash2 size={12} /></button>}
              </div>
            )}
          </div>

          {isOpen && hasChildren && (
            <div style={{ paddingLeft: 34, marginBottom: 2, position: 'relative' }}>
              {renderTree(children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const actionBtn = (color = 'var(--text-muted)'): React.CSSProperties => ({
    width: 26, height: 26, borderRadius: 7, display: 'flex', alignItems: 'center',
    justifyContent: 'center', border: '1px solid var(--border-color)',
    background: 'var(--bg-page)', color, cursor: 'pointer', flexShrink: 0,
    transition: 'opacity 0.15s',
  });

  return (
    <>
      <style>{`
        .loc-node:hover { box-shadow: 0 2px 10px rgba(0,0,0,0.07); border-color: rgba(99,102,241,0.25) !important; }
        .loc-actions { opacity: 0; transition: opacity 0.15s; }
        .loc-node:hover .loc-actions { opacity: 1; }
        @media (max-width: 600px) { .loc-actions { opacity: 1; } }
      `}</style>

      <div className="page-container animate-in">
        <div className="flex-between mb-8">
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '710', marginBottom: '0.25rem' }}>Location</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{locations.length} Core Nodes in Hierarchy</p>
          </div>
          {canCreate && (
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn-primary" onClick={openCreateRoot}><Plus size={18} /> Add Root Location</button>
            </div>
          )}
        </div>

        <div className="card mb-6" style={{ padding: '1rem', border: 'none' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text" placeholder="Search locations architecture..."
              style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', outline: 'none', backgroundColor: 'var(--bg-page)', fontSize: '0.875rem' }}
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
          {Object.entries(TYPE_META).map(([key, m]) => (
            <span key={key} className="badge-role" style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem',
              fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '2rem',
              background: m.bg, color: m.color, border: `1px solid ${m.color}33`,
              textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: 'unset'
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: m.color }} />
              {m.label}
            </span>
          ))}
        </div>

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', border: '2px solid var(--border-color)', borderTopColor: 'var(--accent-brand)', animation: 'spin 0.8s linear infinite', margin: '0 auto 0.75rem' }} />
            Loading location architecture…
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : tree.length === 0 && !searchTerm ? (
          <div style={{ padding: '3rem 2rem', textAlign: 'center', border: '1.5px dashed var(--border-color)', borderRadius: 14, background: 'var(--bg-surface)' }}>
            <MapPin size={32} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }} />
            <p style={{ fontWeight: 700, color: 'var(--text-main)', margin: '0 0 0.4rem' }}>Your workspace is empty</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', margin: '0 0 1.25rem' }}>Start by adding a root location like a Campus or Building.</p>
            {canCreate && <button onClick={openCreateRoot} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem', borderRadius: 9, fontSize: '0.82rem' }}><Plus size={14} /> Create Initial Location</button>}
          </div>
        ) : (
          <div className="card" style={{ padding: '1.25rem', overflow: 'hidden' }}>
            {renderTree(tree)}
            {tree.length > 0 && searchTerm && tree.filter(hasMatchingDescendant).length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1.5rem 0' }}>No locations match your search.</p>
            )}
          </div>
        )}
      </div>

      {isModalOpen && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(255, 255, 255, 0.4)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="card animate-in" style={{ background: 'white', borderRadius: '1.25rem', width: '100%', maxWidth: 420, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: getMeta(formData.type).bg, color: getMeta(formData.type).color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{getTypeIcon(formData.type, 15)}</div>
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{editingId ? 'Edit Location' : formData.parentId ? 'Add Sub-Location' : 'New Root Location'}</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Location Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData(f => ({ ...f, type: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', backgroundColor: 'var(--bg-page)', cursor: 'pointer' }}
                >
                  {/* If root, show all. If child, show only hierarchical successors + Other */}
                  {!formData.parentId ? (
                    HIERARCHY.map(t => <option key={t} value={t}>{t}</option>)
                  ) : (() => {
                    const parentNode = locations.find(l => l._id === formData.parentId);
                    const parentIdx = parentNode ? HIERARCHY.indexOf(parentNode.type) : -1;
                    const allowedTypes = HIERARCHY.filter((_, idx) => idx > parentIdx);
                    // Always allow "Other (custom)" even if not in HIERARCHY slice or forced at end
                    if (!allowedTypes.includes('Other (custom)')) allowedTypes.push('Other (custom)');

                    return allowedTypes.map(t => <option key={t} value={t}>{t}</option>);
                  })()}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Name</label>
                <input placeholder={`e.g. ${formData.type} A`} value={formData.name} onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))} className="form-input" style={{ width: '100%', backgroundColor: 'var(--bg-page)' }} />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.5rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                <button type="submit" disabled={modalLoading} className="btn-primary" style={{ flex: 1.5, justifyContent: 'center' }}>{modalLoading ? 'Saving…' : editingId ? 'Update Node' : `Save ${formData.type}`}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {isDeleteModalOpen && locationToDelete && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(20, 27, 46, 0.4)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div className="card animate-in" style={{ width: '100%', maxWidth: 400, padding: '2rem', textAlign: 'center', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}><Trash2 size={24} /></div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Confirm Delete</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Are you sure you want to delete <strong style={{ color: 'var(--text-main)' }}>"{locationToDelete.name}"</strong>?
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setIsDeleteModalOpen(false)} disabled={isDeleting} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
              <button onClick={confirmDelete} disabled={isDeleting} className="btn-primary" style={{ flex: 1, background: '#ef4444', justifyContent: 'center' }}>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
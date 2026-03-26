import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { toast } from 'react-toastify';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Plus, Search, ChevronLeft, ChevronRight,
  Package, X, MapPin, Tag, Hash, Layout, ShieldAlert, Edit2, Info, Trash2, QrCode
} from 'lucide-react';
import { useAppSelector } from '../store/hooks';
import { assetService } from '../services/assetService';
import { locationService } from '../services/locationService';
import { AssetHistory } from '../components/AssetHistory';
import type { Asset, Location } from '../types';
import type { RootState } from '../store';

export const Assets: React.FC = () => {
  const { user, token } = useAppSelector((state: RootState) => state.auth);
  const permissions: string[] = user?.permissions || [];
  const canCreate = permissions.includes('CREATE_ASSET');
  const canEdit = permissions.includes('EDIT_ASSET');
  const canDelete = permissions.includes('DELETE_ASSET');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAssets, setTotalAssets] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showPrintStep, setShowPrintStep] = useState(false);
  const [newAsset, setNewAsset] = useState<Asset | null>(null);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<'details' | 'history'>('details');
  const [modalLoading, setModalLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    model: '',
    serialNo: '',
    category: '',
    location: '',
    status: 'available'
  });
  const [qrModalAsset, setQrModalAsset] = useState<Asset | null>(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const data = await assetService.getAssets(token || '', {
        page: currentPage,
        limit: 10,
        search: searchTerm
      });
      setAssets(data.assets || []);
      setTotalPages(data.totalPages || 1);
      setTotalAssets(data.count || 0);
    } catch (_error) {
      toast.error('Failed to load assets');
    } finally {
      setLoading(false);
    }
  }, [token, currentPage, searchTerm]);

  const fetchLocations = useCallback(async () => {
    try {
      const data = await locationService.getLocations(token || '');
      setLocations(data);
    } catch (_err) {
      // Silently fail or log for debug
    }
  }, [token]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchAssets();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchAssets]);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available': return 'badge-active';
      case 'in use': return 'badge-role';
      case 'maintenance': return 'badge-inactive';
      default: return '';
    }
  };

  const getLocationPath = (locId: string): string => {
    const loc = locations.find(l => l._id === locId);
    if (!loc) return 'Unknown';
    let path = loc.name;
    let current = loc;
    let depth = 0;
    while (current.parentId && depth < 8) {
      const parent = locations.find(l => l._id === current.parentId);
      if (parent) { path = `${parent.name} > ${path}`; current = parent; }
      else break;
      depth++;
    }
    return path;
  };

  const getLocId = (loc: Asset['location']): string => {
    if (!loc) return '';
    return typeof loc === 'string' ? loc : loc._id;
  };

  const truncate = (str: string, max = 35) => {
    if (!str) return '';
    return str.length > max ? str.substring(0, max) + '...' : str;
  };

  const openAddModal = () => {
    setEditingAssetId(null);
    setFormData({ name: '', model: '', serialNo: '', category: '', location: '', status: 'available' });
    setShowPrintStep(false);
    setNewAsset(null);
    setNewAsset(null);
    setModalTab('details');
    setIsModalOpen(true);
  };

  const openEditModal = (asset: Asset) => {
    setEditingAssetId(asset._id);
    setModalTab('details');
    setFormData({
      name: asset.name,
      model: asset.model || '',
      serialNo: asset.serialNo || '',
      category: asset.category || '',
      location: getLocId(asset.location),
      status: asset.status || 'available'
    });
    setShowPrintStep(false);
    setIsModalOpen(true);
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      const data = editingAssetId
        ? await assetService.updateAsset(token || '', editingAssetId, formData)
        : await assetService.createAsset(token || '', formData);

      if (!editingAssetId) {
        setNewAsset(data);
        setShowPrintStep(true);
      } else {
        toast.success('Asset updated!');
        setIsModalOpen(false);
      }
      fetchAssets();
    } catch (error: unknown) {
      const errorMessage = (error as { error?: string })?.error || 'Failed to save';
      toast.error(errorMessage);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCompleteRegistration = () => {
    toast.success('Asset labeled and registered!');
    setIsModalOpen(false);
    setShowPrintStep(false);
    setNewAsset(null);
  };

  const handleDeleteAsset = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return;
    try {
      await assetService.deleteAsset(token || '', id);
      toast.success('Asset deleted');
      fetchAssets();
    } catch (err) {
      toast.error('Failed to delete asset');
    }
  };

  return (
    <div className="page-container animate-in">
      <div className="flex-between mb-8">
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '710', marginBottom: '0.25rem' }}>Asset Inventory</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{totalAssets} Core Assets Tracked</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {canCreate && <button className="btn-primary" onClick={openAddModal}><Plus size={18} /> Add Asset</button>}
        </div>
      </div>

      {/* Search Bar */}
      <div className="card mb-6" style={{ padding: '1rem', border: 'none' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text" placeholder="Search Inventory (Basic Schema enabled)..."
            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', outline: 'none', backgroundColor: 'var(--bg-page)', fontSize: '0.875rem' }}
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Asset Identity</th>
                <th className="desktop-only">Serial No</th>
                <th>Location</th>
                <th className="desktop-only">Category</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>Loading Inventory...</td></tr>
              ) : assets.map((asset) => (
                <tr key={asset._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: 'var(--bg-page)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-brand)' }}>
                        <Package size={20} />
                      </div>
                      <div>
                        <div style={{ fontWeight: '600' }}>{asset.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{asset.model || 'Standard'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="desktop-only" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{asset.serialNo || '-'}</td>
                  <td>
                    <div
                      style={{ fontSize: '0.875rem', color: 'var(--text-main)', cursor: 'help' }}
                      title={asset.location ? getLocationPath(getLocId(asset.location)) : 'Unassigned'}
                    >
                      {asset.location ? truncate(getLocationPath(getLocId(asset.location)), 30) : 'Unassigned'}
                    </div>
                  </td>
                  <td className="desktop-only"><span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', background: 'var(--bg-page)', border: '1px solid var(--border-color)', borderRadius: '1rem' }}>{asset.category || 'GENERAL'}</span></td>
                  <td><span className={`badge ${getStatusClass(asset.status)}`}>{asset.status.toUpperCase()}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => setQrModalAsset(asset)} style={{ background: 'none', border: 'none', color: 'var(--accent-brand)', cursor: 'pointer' }} title="View QR Code"><QrCode size={16} /></button>
                      {canEdit && <button onClick={() => openEditModal(asset)} style={{ background: 'none', border: 'none', color: 'var(--accent-brand)', cursor: 'pointer' }}><Edit2 size={16} /></button>}
                      {canDelete && <button onClick={() => handleDeleteAsset(asset._id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination bar... */}
        <div style={{ padding: '1.25rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Page <span style={{ fontWeight: '600' }}>{currentPage}</span> of {totalPages}</div>
          <div className="pagination">
            <button className="pagination-btn" disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)}><ChevronLeft size={18} /></button>
            <button className="pagination-btn" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>


      {/* Asset Modal (Register Step 1 & Print Step 2) - Powered by Portal */}
      {isModalOpen && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="animate-in" style={{ background: 'white', borderRadius: '1.25rem', width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)' }}>

            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Package size={22} color="var(--accent-brand)" />
                <h2 style={{ fontSize: '1.125rem', fontWeight: '800', margin: 0 }}>
                  {showPrintStep ? 'Step 2: Print Label' : (editingAssetId ? 'Edit Asset' : 'Step 1: Register Asset')}
                </h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            {/* Tab Navigation for Edit Modal */}
            {editingAssetId && !showPrintStep && (
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: '#fcfcfc' }}>
                <button onClick={() => setModalTab('details')} style={{ flex: 1, padding: '0.75rem', border: 'none', background: 'none', borderBottom: modalTab === 'details' ? '2px solid var(--accent-brand)' : 'none', fontWeight: '700', fontSize: '0.75rem', color: modalTab === 'details' ? 'var(--accent-brand)' : 'var(--text-muted)', cursor: 'pointer' }}>DETAILS</button>
                <button onClick={() => setModalTab('history')} style={{ flex: 1, padding: '0.75rem', border: 'none', background: 'none', borderBottom: modalTab === 'history' ? '2px solid var(--accent-brand)' : 'none', fontWeight: '700', fontSize: '0.75rem', color: modalTab === 'history' ? 'var(--accent-brand)' : 'var(--text-muted)', cursor: 'pointer' }}>HISTORY</button>
              </div>
            )}

            {/* Step 1: Registration Form */}
            {!showPrintStep ? (
              modalTab === 'details' ? (
                <form onSubmit={handleSaveAsset} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label className="label-basic"><Tag size={12} /> NAME*</label>
                  <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="form-input" style={{ width: '100%' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label className="label-basic"><Layout size={12} /> MODEL</label>
                    <input type="text" value={formData.model} onChange={e => setFormData({ ...formData, model: e.target.value })} className="form-input" style={{ width: '100%' }} />
                  </div>
                  <div>
                    <label className="label-basic"><Hash size={12} /> SERIAL NO</label>
                    <input type="text" value={formData.serialNo} onChange={e => setFormData({ ...formData, serialNo: e.target.value })} className="form-input" style={{ width: '100%' }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label className="label-basic"><Info size={12} /> CATEGORY</label>
                    <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="form-input" style={{ width: '100%' }}>
                      <option value="">Select Category...</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Furniture">Furniture</option>
                      <option value="Tools">Tools</option>
                      <option value="Inventory">Inventory</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-basic"><MapPin size={12} /> LOCATION*</label>
                    <select required value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} className="form-input" style={{ width: '100%' }}>
                      <option value="">Select Location...</option>
                      {locations.map(loc => <option key={loc._id} value={loc._id}>{getLocationPath(loc._id)}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label className="label-basic"><ShieldAlert size={12} /> STATUS</label>
                    <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} className="form-input" style={{ width: '100%' }}>
                      <option value="available">Available</option>
                      <option value="in use">In Use</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                  <button type="submit" disabled={modalLoading} className="btn-primary" style={{ flex: 1.5, padding: '0.75rem', justifyContent: 'center' }}>
                    {modalLoading ? 'Saving...' : (editingAssetId ? 'Update Asset' : 'Generate & Continue')}
                  </button>
                </div>
              </form>
              ) : (
                <AssetHistory id={editingAssetId || ''} token={token || ''} locations={locations} />
              )
            ) : (
              /* Step 2: Print & Confirm Label */
              <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <div id="printable-label" style={{ padding: '1.5rem', border: '2px dashed var(--border-color)', borderRadius: '1rem', background: '#fff', marginBottom: '2rem' }}>
                  <div style={{ fontWeight: '800', fontSize: '1rem', marginBottom: '0.5rem' }}>{newAsset?.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>SN: {newAsset?.serialNo || '---'}</div>
                  <div style={{ padding: '1rem', background: '#fff', border: '1px solid var(--border-color)', borderRadius: '0.75rem', marginBottom: '1rem' }}>
                    <QRCodeCanvas
                      value={newAsset ? `${window.location.origin}/scan?qr=${newAsset.qrCode}` : ''}
                      size={150}
                      level="H"
                      includeMargin={false}
                    />
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: '800', marginTop: '1rem', color: 'var(--accent-brand)' }}>{newAsset?.qrCode}</div>
                </div>

                <div style={{ marginBottom: '2rem' }}>
                  <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Label ready for printing.</p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Print this label and stick it to the physical asset.</p>
                </div>

                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <button onClick={() => window.print()} className="btn-secondary" style={{ width: '100%', justifyContent: 'center', padding: '1rem', fontSize: '1rem' }}>Print Label</button>
                  <button onClick={handleCompleteRegistration} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '1rem', fontSize: '1rem' }}>Finish Registration</button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* QR Code Viewer Modal */}
      {qrModalAsset && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="animate-in" style={{ background: 'white', borderRadius: '1.25rem', width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <QrCode size={22} color="var(--accent-brand)" />
                <h2 style={{ fontSize: '1.125rem', fontWeight: '800', margin: 0 }}>Asset Label</h2>
              </div>
              <button onClick={() => setQrModalAsset(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', textAlign: 'center' }}>
              <div style={{ padding: '1.5rem', background: '#f8fafc', borderRadius: '1.5rem', border: '2px solid var(--accent-secondary)' }}>
                <QRCodeCanvas
                  value={`${window.location.origin}/scan?qr=${qrModalAsset.qrCode}`}
                  size={180}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div>
                <div style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>{qrModalAsset.name}</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '0.25rem' }}>{qrModalAsset.qrCode}</div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', width: '100%' }}>
                <button onClick={() => setQrModalAsset(null)} className="btn-secondary" style={{ flex: 1 }}>Close</button>
                <button onClick={() => window.print()} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Print Label</button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      <style>{`
        .label-basic { display: flex; align-items: center; gap: 0.4rem; font-size: 0.7rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; margin-bottom: 0.4rem; }
      `}</style>
    </div>
  );
};

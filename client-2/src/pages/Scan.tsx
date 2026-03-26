import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { toast } from 'react-toastify';
import {
  RefreshCcw, MapPin, CheckCircle2, Info, Package, User, Clock, ArrowRightLeft, LogOut, LogIn
} from 'lucide-react';
import { useAppSelector } from '../store/hooks';
import { assetService } from '../services/assetService';
import { locationService } from '../services/locationService';
import { AssetHistory } from '../components/AssetHistory';

import type { Asset, Location, User as UserType, Transaction } from '../types';
import type { RootState } from '../store';

interface ScannedAsset extends Asset {
  lastTransaction?: Transaction;
}

export const Scan: React.FC = () => {
  const { user, token } = useAppSelector((state: RootState) => state.auth);
  const permissions = user?.permissions || [];
  const isStaffOnly = !permissions.includes('EDIT_ASSET') && permissions.includes('SCAN_ASSET');

  const [asset, setAsset] = useState<ScannedAsset | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState<'action' | 'details' | 'history'>('action');
  
  // Action state
  const [actionMode, setActionMode] = useState<'move' | 'checkout' | 'checkin' | 'view'>('view');
  const [newLocationId, setNewLocationId] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [notes, setNotes] = useState('');
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isMounted = useRef(false);

  const fetchLocations = useCallback(async () => {
    try {
      const data = await locationService.getLocations(token || '');
      setLocations(data);
    } catch (_err) { }
  }, [token]);

  const fetchUsers = useCallback(async () => {
    try {
      const { authService } = await import('../services/authService');
      const data = await authService.getUsers(token || '');
      setUsers(data.data || []);
    } catch (_err) { }
  }, [token]);

  const fetchAsset = useCallback(async (qrCode: string) => {
    try {
      setUpdating(true);
      const data = await assetService.scanAsset(token || '', qrCode);
      setAsset(data);
      setNewLocationId(typeof data.location === 'string' ? data.location : data.location?._id || '');
      setNewStatus(data.status);
      setAssigneeId(typeof data.assignedTo === 'string' ? data.assignedTo : data.assignedTo?._id || '');
      
      // Auto-set mode based on status
      if (data.status === 'available') setActionMode('checkout');
      else if (data.status === 'in use') setActionMode('checkin');
      else setActionMode('move');
      
      setActiveTab('action');
    } catch (_err) {
      toast.error('Asset not found');
    } finally {
      setUpdating(false);
    }
  }, [token]);

  useEffect(() => {
    isMounted.current = true;
    fetchLocations();
    fetchUsers();

    const params = new URLSearchParams(window.location.search);
    const initialQr = params.get('qr');
    if (initialQr) fetchAsset(initialQr);

    const startScanner = async () => {
      if (!isMounted.current) return;
      if (scannerRef.current) return;

      try {
        const htm5Qr = new Html5Qrcode("qr-reader");
        scannerRef.current = htm5Qr;

        await htm5Qr.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          (data) => {
            let qrId = data;
            try {
              const url = new URL(data);
              qrId = url.searchParams.get('qr') || data;
            } catch (_e) {
              // Not a URL, use raw data
            }
            fetchAsset(qrId);
          },
          undefined
        );
      } catch (err) {
        console.error("Scanner start error", err);
      }
    };

    const stopScanner = async () => {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          scannerRef.current = null;
        } catch (err) {
          console.error("Scanner stop error", err);
        }
      }
    };

    const timeoutId = setTimeout(startScanner, 100);

    const handleFocusBlur = () => {
      if (document.hidden || !document.hasFocus()) {
        stopScanner();
      } else {
        // Delay slightly on focus to ensure the video container is active
        setTimeout(startScanner, 100);
      }
    };

    document.addEventListener("visibilitychange", handleFocusBlur);
    window.addEventListener("focus", handleFocusBlur);
    window.addEventListener("blur", handleFocusBlur);

    return () => {
      isMounted.current = false;
      clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleFocusBlur);
      window.removeEventListener("focus", handleFocusBlur);
      window.removeEventListener("blur", handleFocusBlur);
      stopScanner();
    };
  }, [fetchAsset, fetchLocations]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // We don't need a running scanner to scan a file
    const html5Qr = new Html5Qrcode("qr-reader");
    try {
      const result = await html5Qr.scanFileV2(file, false);
      let qrId = result.decodedText;
      try {
        const url = new URL(qrId);
        qrId = url.searchParams.get('qr') || qrId;
      } catch (_e) {
        // Not a URL
      }
      fetchAsset(qrId);
    } catch (_err) {
      toast.error("No QR code found in this image.");
    } finally {
      html5Qr.clear();
    }
  };

  const handleUpdate = async () => {
    if (!asset || updating) return;
    setUpdating(true);
    try {
      const payload: any = {
        location: newLocationId,
        status: newStatus,
        assignedTo: assigneeId,
        transactionNotes: notes
      };

      // Adjust status based on mode if needed
      if (actionMode === 'checkout') payload.status = 'in use';
      if (actionMode === 'checkin') payload.status = 'available';

      await assetService.updateAsset(token || '', asset._id, payload);
      toast.success(`${actionMode.toUpperCase()} successful!`);
      
      // Refresh scanned asset state
      const refreshed = await assetService.scanAsset(token || '', asset.qrCode);
      setAsset(refreshed);
      setActionMode('view');
      setNotes('');
    } catch (err) {
      toast.error('Transaction failed');
    } finally {
      setUpdating(false);
    }
  };

  const getLocationPath = (locId: string): string => {
    const loc = locations.find(l => l._id === locId);
    if (!loc) return 'Unknown';
    let path = loc.name;
    let current = loc;
    let depth = 0;
    while (current.parentId && depth < 5) {
      const parent = locations.find(l => l._id === current.parentId);
      if (parent) { path = `${parent.name} > ${path}`; current = parent; }
      else break;
      depth++;
    }
    return path;
  };

  const getLocId = (loc: any) => typeof loc === 'string' ? loc : loc?._id;

  return (
    <div className="animate-in" style={{ maxWidth: '600px', margin: '0 auto', paddingBottom: '5rem' }}>
      <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.025em' }}>Asset Movement Scan</h1>
      </div>

      {!asset ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card" style={{ padding: '0', overflow: 'hidden', border: '2px solid var(--accent-brand)', position: 'relative', minHeight: '380px', backgroundColor: '#000' }}>
            <div id="qr-reader" style={{ width: '100%', minHeight: '340px' }} />
            <div style={{ position: 'absolute', bottom: 0, width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', color: 'white', fontSize: '0.7rem', textAlign: 'center' }}>
               Align barcode or QR code within frame
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <input type="file" id="qr-file-input" accept="image/*" onChange={handleFileSelect} style={{ display: 'none' }} />
            <button onClick={() => document.getElementById('qr-file-input')?.click()} className="btn-secondary" style={{ width: '100%' }}>
               Upload Label Image
            </button>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="card mb-6" style={{ padding: '0', overflow: 'hidden' }}>
            {/* Scanned Header */}
            <div style={{ backgroundColor: 'var(--accent-brand)', color: 'white', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ width: 44, height: 44, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Package size={24} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.125rem', fontWeight: '800' }}>{asset.name}</h2>
                    <p style={{ opacity: 0.9, fontSize: '0.75rem', fontFamily: 'monospace' }}>{asset.qrCode} | {asset.serialNo || 'NO-SN'}</p>
                  </div>
                </div>
                <button onClick={() => setAsset(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 36, height: 36, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <RefreshCcw size={18} />
                </button>
              </div>
            </div>

            {/* Tabs Navigation */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-page)' }}>
               <button onClick={() => setActiveTab('action')} style={{ flex: 1, padding: '1rem', border: 'none', background: 'none', borderBottom: activeTab === 'action' ? '2px solid var(--accent-brand)' : 'none', fontWeight: '800', fontSize: '0.75rem', color: activeTab === 'action' ? 'var(--accent-brand)' : 'var(--text-muted)', cursor: 'pointer' }}>ACTIONS</button>
               <button onClick={() => setActiveTab('details')} style={{ flex: 1, padding: '1rem', border: 'none', background: 'none', borderBottom: activeTab === 'details' ? '2px solid var(--accent-brand)' : 'none', fontWeight: '800', fontSize: '0.75rem', color: activeTab === 'details' ? 'var(--accent-brand)' : 'var(--text-muted)', cursor: 'pointer' }}>DETAILS</button>
               {!isStaffOnly && <button onClick={() => setActiveTab('history')} style={{ flex: 1, padding: '1rem', border: 'none', background: 'none', borderBottom: activeTab === 'history' ? '2px solid var(--accent-brand)' : 'none', fontWeight: '800', fontSize: '0.75rem', color: activeTab === 'history' ? 'var(--accent-brand)' : 'var(--text-muted)', cursor: 'pointer' }}>HISTORY</button>}
            </div>

            {/* Tab: Actions */}
            {activeTab === 'action' && (
              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                   <button onClick={() => { setActionMode('checkout'); setNewStatus('in use'); }} style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', background: actionMode === 'checkout' ? 'var(--accent-secondary)' : 'white', cursor: 'pointer' }}>
                      <LogOut size={18} color={actionMode === 'checkout' ? 'var(--accent-brand)' : 'var(--text-muted)'} />
                      <span style={{ fontSize: '0.6rem', fontWeight: '800' }}>CHECK OUT</span>
                   </button>
                   <button onClick={() => { setActionMode('checkin'); setNewStatus('available'); }} style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', background: actionMode === 'checkin' ? 'var(--accent-secondary)' : 'white', cursor: 'pointer' }}>
                      <LogIn size={18} color={actionMode === 'checkin' ? 'var(--accent-brand)' : 'var(--text-muted)'} />
                      <span style={{ fontSize: '0.6rem', fontWeight: '800' }}>CHECK IN</span>
                   </button>
                   <button onClick={() => setActionMode('move')} style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', background: actionMode === 'move' ? 'var(--accent-secondary)' : 'white', cursor: 'pointer' }}>
                      <ArrowRightLeft size={18} color={actionMode === 'move' ? 'var(--accent-brand)' : 'var(--text-muted)'} />
                      <span style={{ fontSize: '0.6rem', fontWeight: '800' }}>MOVE</span>
                   </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>DESTINATION LOCATION</label>
                    <select className="form-input" value={newLocationId} onChange={(e) => setNewLocationId(e.target.value)} style={{ width: '100%' }}>
                      {locations.map(loc => <option key={loc._id} value={loc._id}>{getLocationPath(loc._id)}</option>)}
                    </select>
                  </div>

                  {actionMode === 'checkout' && (
                    <div>
                      <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>ASSIGN TO USER</label>
                      <select className="form-input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} style={{ width: '100%' }}>
                         <option value="">Select Staff Member...</option>
                         {users.map(u => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                      </select>
                    </div>
                  )}

                  <div>
                    <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>TRANSACTION NOTES</label>
                    <textarea 
                      placeholder="Reason for move, condition report, etc..." 
                      className="form-input" 
                      value={notes} 
                      onChange={e => setNotes(e.target.value)} 
                      style={{ width: '100%', height: '80px', resize: 'none' }}
                    />
                  </div>

                  <button className="btn-primary" onClick={handleUpdate} disabled={updating} style={{ width: '100%', padding: '1rem', justifyContent: 'center', backgroundColor: actionMode === 'checkout' ? '#ef4444' : (actionMode === 'checkin' ? '#10b981' : 'var(--accent-brand)') }}>
                    {updating ? 'Processing...' : `CONFIRM ${actionMode.toUpperCase()}`}
                    {!updating && <CheckCircle2 size={20} style={{ marginLeft: '0.5rem' }} />}
                  </button>
                </div>
              </div>
            )}

            {/* Tab: Details */}
            {activeTab === 'details' && (
              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                   <div className="detail-box">
                      <span className="detail-label"><Info size={10} /> IDENTITY</span>
                      <div className="detail-val">{asset.category}</div>
                   </div>
                   <div className="detail-box">
                      <span className="detail-label"><Clock size={10} /> STATUS</span>
                      <div className={`badge ${asset.status === 'available' ? 'badge-active' : 'badge-role'}`}>{asset.status.toUpperCase()}</div>
                   </div>
                </div>

                <div className="detail-box">
                   <span className="detail-label"><MapPin size={10} /> CURRENT LOCATION</span>
                   <div className="detail-val">{getLocationPath(getLocId(asset.location))}</div>
                </div>

                {asset.assignedTo && (
                  <div className="detail-box" style={{ background: 'var(--accent-secondary)', border: '1px solid var(--accent-brand)' }}>
                     <span className="detail-label" style={{ color: 'var(--accent-brand)' }}><User size={10} /> CURRENT CUSTODIAN</span>
                     <div className="detail-val" style={{ fontWeight: '800' }}>{typeof asset.assignedTo === 'object' ? asset.assignedTo.name : 'Unknown'}</div>
                  </div>
                )}

                {asset.lastTransaction && (
                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                     <label style={{ fontSize: '0.6rem', fontWeight: '800', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>LAST MOVEMENT METADATA</label>
                     <div style={{ fontSize: '0.75rem', padding: '0.75rem', background: '#f8fafc', borderRadius: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                           <span style={{ fontWeight: '700' }}>Type: {asset.lastTransaction.type.toUpperCase()}</span>
                           <span style={{ color: 'var(--text-muted)' }}>{new Date(asset.lastTransaction.createdAt).toLocaleString()}</span>
                        </div>
                        <div style={{ color: 'var(--text-muted)' }}>By: {typeof asset.lastTransaction.user === 'object' ? asset.lastTransaction.user.name : 'System'}</div>
                        {asset.lastTransaction.notes && <div style={{ fontStyle: 'italic', marginTop: '0.2rem' }}>"{asset.lastTransaction.notes}"</div>}
                     </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab: History */}
            {activeTab === 'history' && (
               <AssetHistory id={asset._id} token={token || ''} locations={locations} />
            )}
          </div>
        </div>
      )}

      <style>{`
        .detail-box { padding: 0.75rem; background: var(--bg-page); border: 1px solid var(--border-color); borderRadius: 0.75rem; }
        .detail-label { display: flex; align-items: center; gap: 0.3rem; font-size: 0.6rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; margin-bottom: 0.2rem; }
        .detail-val { font-size: 0.875rem; fontWeight: 600; color: var(--text-main); }
        #qr-reader { width: 100% !important; height: 100% !important; }
        #qr-reader video { width: 100% !important; height: 100% !important; object-fit: cover !important; }
      `}</style>
    </div>
  );
};

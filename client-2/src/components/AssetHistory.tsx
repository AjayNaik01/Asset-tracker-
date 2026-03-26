import React, { useState, useEffect } from 'react';
import { assetService } from '../services/assetService';
import type { Transaction, Location } from '../types';

interface Props {
  id: string;
  token: string;
  locations: Location[];
}

export const AssetHistory: React.FC<Props> = ({ id, token, locations }) => {
  const [history, setHistory] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await assetService.getAssetHistory(token, id);
        setHistory(data);
      } catch (_e) { } finally { setLoading(false); }
    };
    fetchHistory();
  }, [id, token]);

  const getLocationName = (loc: any) => {
    if (typeof loc === 'string') {
        return locations.find(l => l._id === loc)?.name || 'Unknown';
    }
    return loc?.name || 'Unknown';
  };

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading History...</div>;

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '400px', overflowY: 'auto' }}>
       <h3 style={{ fontSize: '0.9rem', fontWeight: '800', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>MOVEMENT HISTORY</h3>
       {history.length === 0 ? (
         <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem' }}>No historical records for this asset.</div>
       ) : history.map((tx, idx) => (
         <div key={tx._id} style={{ display: 'flex', gap: '1rem', position: 'relative', paddingLeft: '1.5rem' }}>
            {idx !== history.length - 1 && <div style={{ position: 'absolute', left: 4, top: 20, bottom: -10, width: 2, background: 'var(--border-color)' }} />}
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: tx.type === 'check-out' ? '#ef4444' : (tx.type === 'check-in' ? '#10b981' : 'var(--accent-brand)'), position: 'absolute', left: 0, top: 6 }} />
            <div style={{ flex: 1 }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                  <span style={{ fontWeight: '800', fontSize: '0.75rem', color: 'var(--text-main)' }}>{tx.type.toUpperCase()}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(tx.createdAt).toLocaleDateString()}</span>
               </div>
               <div style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>
                  {tx.type === 'move' ? (
                     <span>{getLocationName(tx.fromLocation)} → {getLocationName(tx.toLocation)}</span>
                  ) : tx.type === 'check-out' ? (
                     <span>Issued to {typeof tx.assignee === 'object' ? tx.assignee.name : 'Unknown'} at {getLocationName(tx.toLocation)}</span>
                  ) : (
                     <span>Returned to {getLocationName(tx.toLocation)}</span>
                  )}
               </div>
               <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>By: {typeof tx.user === 'object' ? tx.user.name : 'System'}</div>
               {tx.notes && <div style={{ fontSize: '0.7rem', fontStyle: 'italic', marginTop: '0.4rem', paddingLeft: '0.5rem', borderLeft: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>"{tx.notes}"</div>}
            </div>
         </div>
       ))}
    </div>
  );
};

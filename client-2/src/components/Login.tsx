import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAppDispatch } from '../store/hooks';
import { loginSuccess } from '../store/slices/authSlice';
import { authService } from '../services/authService';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const dispatch = useAppDispatch();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = await authService.login({ email, password });
      dispatch(loginSuccess({ user: data.user, token: data.token }));
      toast.success(`Welcome back, ${data.user.name || 'User'}!`);
    } catch (err: any) {
      toast.error(err.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: '710', marginBottom: '0.25rem' }}>Sign In</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>Enter your credentials to access the system</p>
      
      <form onSubmit={handleSubmit} style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.375rem', color: 'var(--text-main)' }}>Email Address</label>
          <input 
            type="email" 
            placeholder="name@example.com" 
            className="form-input" 
            style={{ 
              width: '100%', 
              padding: '0.75rem 1.125rem', 
              borderRadius: 'var(--radius-md)', 
              border: '1px solid var(--border-color)', 
              outline: 'none',
              backgroundColor: 'var(--bg-page)',
              transition: 'all 0.2s',
              fontSize: '0.875rem'
            }}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.375rem', color: 'var(--text-main)' }}>Password</label>
          <div style={{ position: 'relative' }}>
            <input 
              type={showPassword ? 'text' : 'password'} 
              placeholder="********" 
              className="form-input" 
              style={{ 
                width: '100%', 
                padding: '0.75rem 1.125rem', 
                paddingRight: '3rem',
                borderRadius: 'var(--radius-md)', 
                border: '1px solid var(--border-color)', 
                outline: 'none',
                backgroundColor: 'var(--bg-page)',
                transition: 'all 0.2s',
                fontSize: '0.875rem'
              }}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                padding: '4px'
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        
        <div style={{ textAlign: 'right', marginTop: '-0.25rem' }}>
          <a href="#" style={{ fontSize: '0.8125rem', color: 'var(--accent-brand)', textDecoration: 'none', fontWeight: '500' }}>Forgot password?</a>
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className="btn-primary" 
          style={{ 
            width: '100%', 
            padding: '0.875rem', 
            justifyContent: 'center', 
            marginTop: '0.5rem',
            fontSize: '0.9375rem',
            fontWeight: '600'
          }}
        >
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
};

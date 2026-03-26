import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AuthLayout } from './components/AuthLayout';
import { Login } from './components/Login';
import { Users } from './pages/Users';
import { Assets } from './pages/Assets';
import { Locations } from './pages/Locations';
import { Scan } from './pages/Scan';
import { useState, useEffect } from 'react';

const DummyPage = ({ title }: { title: string }) => (
  <div className="card" style={{ padding: '2rem' }}>
    <h2 style={{ marginBottom: '1rem' }}>{title}</h2>
  </div>
);
import { useAppSelector, useAppDispatch } from './store/hooks';
import { logout } from './store/slices/authSlice';

function App() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 480);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 480);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <Router>
      <ToastContainer
        position={isMobile ? 'bottom-center' : 'top-right'}
        autoClose={2500}
        hideProgressBar={isMobile}
        newestOnTop
        closeButton={isMobile ? false : undefined}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss={false}
        draggable
        pauseOnHover={!isMobile}
        theme="light"
        toastStyle={isMobile ? {
          fontSize: '0.8rem',
          padding: '0.5rem 0.9rem',
          borderRadius: '2rem',
          minHeight: 'unset',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
        } : {}}
      />
      <Routes>
        {!isAuthenticated ? (
          /* Public Routes */
          <>
            <Route path="/login" element={<AuthLayout><Login /></AuthLayout>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          /* Protected Routes */
          <>
            <Route path="/" element={<Navigate to={user?.role === 'staff' ? "/scan" : "/assets"} replace />} />
            <Route path="/login" element={<Navigate to={user?.role === 'staff' ? "/scan" : "/assets"} replace />} />

            <Route path="/users" element={
              <DashboardLayout onLogout={handleLogout}>
                <Users />
              </DashboardLayout>
            } />

            <Route path="/assets" element={
              <DashboardLayout onLogout={handleLogout}>
                <Assets />
              </DashboardLayout>
            } />

            <Route path="/scan" element={
              <DashboardLayout onLogout={handleLogout}>
                <Scan />
              </DashboardLayout>
            } />

            <Route path="/locations" element={
              <DashboardLayout onLogout={handleLogout}>
                <Locations />
              </DashboardLayout>
            } />

            <Route path="*" element={
              <DashboardLayout onLogout={handleLogout}>
                <DummyPage title="Coming Soon" />
              </DashboardLayout>
            } />
          </>
        )}
      </Routes>
    </Router>
  );
}

export default App;

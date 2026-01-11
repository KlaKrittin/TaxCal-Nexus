import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import TaxForm from './components/TaxForm';
import Login from './components/Login';
import Register from './components/Register';
import TransactionTracker from './components/TransactionTracker';
import SavingsGoals from './components/SavingsGoals';
import './index.css';

// Simple wrapper to check authentication
const PrivateRoute = ({ children }) => {
    const user = JSON.parse(localStorage.getItem('user'));
    return user ? children : <Navigate to="/login" />;
};

const Navigation = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));

    useEffect(() => {
        const checkUser = () => setUser(JSON.parse(localStorage.getItem('user')));
        window.addEventListener('storage', checkUser);
        // Custom event for immediate updates within same tab
        window.addEventListener('user-login', checkUser);

        return () => {
            window.removeEventListener('storage', checkUser);
            window.removeEventListener('user-login', checkUser);
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('user');
        setUser(null);
        navigate('/login');
    }

    return (
        <nav style={{
            padding: '1rem 2rem',
            background: 'white',
            boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '2rem'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: '32px', height: '32px', background: 'hsl(var(--primary))', borderRadius: '8px', display: 'grid', placeItems: 'center', color: 'white', fontWeight: 800 }}>T</div>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'hsl(var(--text-main))' }}>TaxCal Nexus</span>
                </Link>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                {user ? (
                    <>
                        <div style={{ display: 'flex', gap: '1.5rem' }}>
                            <Link to="/tracker" style={{ color: 'hsl(var(--text-main))', textDecoration: 'none', fontWeight: 500, fontSize: '0.95rem' }}>Transaction</Link>
                            <Link to="/goals" style={{ color: 'hsl(var(--text-main))', textDecoration: 'none', fontWeight: 500, fontSize: '0.95rem' }}>Goals</Link>
                            <Link to="/tax" style={{ color: 'hsl(var(--text-main))', textDecoration: 'none', fontWeight: 500, fontSize: '0.95rem' }}>Tax Calculator</Link>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingLeft: '1.5rem', borderLeft: '1px solid hsl(var(--border))' }}>
                            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user.username}</span>
                            <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'hsl(var(--text-scnd))', cursor: 'pointer', fontWeight: 500, fontSize: '0.9rem' }}>Logout</button>
                        </div>
                    </>
                ) : (
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <Link to="/login" className="btn" style={{ color: 'hsl(var(--text-main))', background: 'transparent' }}>Login</Link>
                        <Link to="/register" className="btn btn-primary">Register</Link>
                    </div>
                )}
            </div>
        </nav>
    )
}

function App() {
    return (
        <Router>
            <div className="app-container" style={{ minHeight: '100vh', background: '#ffffff' }}>
                <Navigation />

                <main style={{ maxWidth: '1800px', margin: '0 auto', padding: '0 0.75rem 0.5rem' }}>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/" element={
                            <PrivateRoute>
                                <Navigate to="/tracker" replace />
                            </PrivateRoute>
                        } />
                        <Route path="/tax" element={
                            <PrivateRoute>
                                <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                                    <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
                                        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'hsl(var(--primary))', marginBottom: '1rem' }}>
                                            TaxCal Nexus
                                        </h1>
                                        <p style={{ color: 'hsl(var(--text-scnd))', fontSize: '1.1rem' }}>
                                            Calculate your Personal Income Tax easily and accurately.
                                        </p>
                                    </header>
                                    <TaxForm />
                                </div>
                            </PrivateRoute>
                        } />
                        <Route path="/tracker" element={
                            <PrivateRoute>
                                <TransactionTracker />
                            </PrivateRoute>
                        } />
                        <Route path="/goals" element={
                            <PrivateRoute>
                                <SavingsGoals />
                            </PrivateRoute>
                        } />
                    </Routes>
                </main>

                <footer style={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    textAlign: 'center',
                    padding: '0.75rem',
                    color: 'hsl(var(--text-scnd))',
                    fontSize: '0.875rem',
                    background: 'transparent',
                    pointerEvents: 'none'
                }}>
                    &copy; {new Date().getFullYear()} TaxCal Nexus. Secure & Private.
                </footer>
            </div>
        </Router>
    )
}

export default App

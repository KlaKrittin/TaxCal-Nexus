import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthBackground from './AuthBackground';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Simple "auth" by saving to localStorage
            localStorage.setItem('user', JSON.stringify(data));

            setSuccess('Login successful');
            setTimeout(() => {
                // Navigate then reload to ensure full state reset as requested
                navigate('/');
                window.location.reload();
            }, 1200);
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="auth-page">
            <AuthBackground />
            {success && (
                <div className="modal-overlay">
                    <div className="modal-card">
                        <h3 style={{ margin: 0 }}>Login successful</h3>
                        <p style={{ marginTop: '0.5rem', color: 'hsl(var(--text-scnd))' }}>Redirecting you now...</p>
                    </div>
                </div>
            )}
            <div className="card auth-card">
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'hsl(var(--primary))', margin: 0 }}>Welcome</h2>
                    <p style={{ color: 'hsl(var(--text-scnd))', marginTop: '0.5rem' }}>Please enter your details to sign in.</p>
                </div>

                {error && (
                    <div style={{
                        padding: '0.75rem',
                        background: '#fee2e2',
                        color: '#991b1b',
                        borderRadius: 'var(--radius-md)',
                        marginBottom: '1.5rem',
                        fontSize: '0.875rem',
                        textAlign: 'center'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin}>
                    <div className="input-group">
                        <label>Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            placeholder="Enter your username"
                        />
                    </div>
                    <div className="input-group">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="••••••••"
                        />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem', marginTop: '1rem' }}>
                        Sign In
                    </button>
                </form>

                <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.9rem', color: 'hsl(var(--text-scnd))' }}>
                    Don't have an account? <Link to="/register" style={{ color: 'hsl(var(--primary))', fontWeight: 600, textDecoration: 'none' }}>Create account</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;

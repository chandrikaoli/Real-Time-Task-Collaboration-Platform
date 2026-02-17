import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth as authApi } from '../api';

export default function Login() {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fn = isSignup ? authApi.signup : authApi.login;
      const payload = isSignup ? { email, password, name } : { email, password };
      const { data } = await fn(payload);
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.error
        || (err.code === 'ERR_NETWORK' || !err.response
          ? 'Cannot reach server. Is the backend running on http://localhost:3001?'
          : err.message || 'Request failed');
      setError(msg);
    }
  };

  return (
    <div className="auth-page">
      <h1>{isSignup ? 'Sign up' : 'Log in'}</h1>
      <form onSubmit={handleSubmit}>
        {isSignup && (
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p style={{ color: 'red', fontSize: '0.9rem' }}>{error}</p>}
        <button type="submit" className="btn">
          {isSignup ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
        {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsSignup(!isSignup)}>
          {isSignup ? 'Log in' : 'Sign up'}
        </button>
      </p>
    </div>
  );
}

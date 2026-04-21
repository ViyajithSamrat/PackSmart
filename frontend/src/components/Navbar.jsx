import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function Navbar() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path) => location.pathname === path;

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
      transition: 'all 0.3s',
      background: scrolled ? 'rgba(3,3,15,0.92)' : 'transparent',
      backdropFilter: scrolled ? 'blur(20px)' : 'none',
      WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
      borderBottom: scrolled ? '1px solid rgba(99,102,241,0.1)' : '1px solid transparent',
      boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,0.4)' : 'none',
    }}>
      <div style={{
        maxWidth: 1180, margin: '0 auto',
        padding: '0 24px',
        height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {/* Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              borderRadius: 10,
              transform: 'rotate(6deg)',
              opacity: 0.5,
            }} />
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(135deg,#818cf8,#7c3aed)',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.1rem',
              boxShadow: '0 0 14px rgba(99,102,241,0.4)',
            }}>
              🧳
            </div>
          </div>
          <div>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800, fontSize: '1.15rem', background: 'linear-gradient(120deg,#818cf8,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              PackSmart
            </div>
            <div style={{ fontSize: '0.6rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.12em', lineHeight: 1 }}>
              AI-Optimized Packing
            </div>
          </div>
        </Link>

        {/* Nav links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {[
            { to: '/',          label: '📊 Dashboard' },
            { to: '/algorithm', label: '🧠 Algorithm' },
          ].map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              style={{
                padding: '7px 16px',
                borderRadius: 9,
                fontSize: '0.875rem',
                fontWeight: 600,
                textDecoration: 'none',
                transition: 'all 0.2s',
                ...(isActive(to)
                  ? { background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' }
                  : { background: 'transparent', color: '#64748b', border: '1px solid transparent' }
                ),
              }}
              onMouseEnter={e => { if (!isActive(to)) { e.currentTarget.style.color = '#e2e8f0'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}}
              onMouseLeave={e => { if (!isActive(to)) { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.background = 'transparent'; }}}
            >
              {label}
            </Link>
          ))}

          <Link
            to="/trip/new"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 18px',
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.875rem',
              borderRadius: 10,
              textDecoration: 'none',
              border: 'none',
              transition: 'all 0.2s',
              boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
              marginLeft: 6,
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(99,102,241,0.45)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(99,102,241,0.3)'; }}
          >
            + New Trip
          </Link>
        </div>
      </div>
    </nav>
  );
}

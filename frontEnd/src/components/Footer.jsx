import React from 'react';

function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid var(--surface-border)',
      padding: '2rem',
      textAlign: 'center',
      color: 'var(--text-muted)',
      marginTop: 'auto',
      background: 'rgba(255, 255, 255, 0.7)'
    }}>
      <p>© {new Date().getFullYear()} AquaFix. Resolving civic issues together.</p>
    </footer>
  );
}

export default Footer;

import React from 'react';
import logoImg from '../../img/logo.png';

interface AuthLayoutProps {
  titleId: string;
  title: string;
  subtitle: string;
  nodeId?: string;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  titleId,
  title,
  subtitle,
  nodeId,
  children,
}) => {
  return (
    <main className="login-page" data-node-id={nodeId}>
      <div className="ambient-glow ambient-glow--top" aria-hidden="true" />
      <div className="ambient-glow ambient-glow--bottom" aria-hidden="true" />

      <section className="auth-card" aria-labelledby={titleId}>
        <header className="brand-header">
          <div className="brand" aria-label="Hola Café">
            <span className="logo-frame">
              <img src={logoImg} alt="Hola Café" />
            </span>
            <span className="connection-status" aria-label="Conexión activa">
              <span />
            </span>
          </div>

          <div className="heading-copy">
            <h1 id={titleId}>{title}</h1>
            <p>{subtitle}</p>
          </div>
        </header>

        {children}
      </section>
    </main>
  );
};

import React from 'react';
import { Link } from '@remix-run/react';

export default function Navigation() {
  return (
    <nav className="navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <Link to="/" className="nav-logo">
            Lean Business App
          </Link>
        </div>
        
        <div className="nav-menu">
          <Link to="/" className="nav-link">
            首页
          </Link>
          <Link to="/discount-config" className="nav-link">
            折扣配置
          </Link>
        </div>
      </div>
    </nav>
  );
}

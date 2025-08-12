import React from 'react';
import { Link } from '@remix-run/react';
import styles from './_index.css';

export default function Index() {
  return (
    <div className="home">
      <div className="hero">
        <div className="hero-content">
          <h1>Lean Business App</h1>
          <p>智能折扣管理系统</p>
          <div className="hero-actions">
            <Link to="/discount-config" className="btn btn-primary">
              配置折扣
            </Link>
            <Link to="/discount-config" className="btn btn-secondary">
              查看文档
            </Link>
          </div>
        </div>
      </div>

      <div className="features">
        <div className="container">
          <h2>主要功能</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🎯</div>
              <h3>智能折扣配置</h3>
              <p>可视化配置折扣规则，支持订单折扣和商品折扣</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🛒</div>
              <h3>购物车测试</h3>
              <p>实时测试折扣效果，模拟真实购物场景</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>多货币支持</h3>
              <p>支持美元、人民币、欧元等多种货币</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h3>实时预览</h3>
              <p>配置完成后立即生效，无需等待部署</p>
            </div>
          </div>
        </div>
      </div>

      <div className="cta">
        <div className="container">
          <h2>开始使用</h2>
          <p>立即配置你的第一个折扣规则</p>
          <Link to="/discount-config" className="btn btn-primary btn-large">
            开始配置
          </Link>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

const Header = ({ activeView, onSwitchView }) => (
  <header className="ms-header">
    <div className="ms-container ms-header__inner">
      <div className="ms-brand">
        <img src="/svasc-logo.jpg" alt="Shree Venkateshwara Arts and Science College logo" />
        <div>
          <strong>SHREE VENKATESHWARA</strong>
          <span>Arts &amp; Science (Co-Education) College · {MARUTHAM_CONFIG.festName}</span>
        </div>
      </div>

      <nav className="ms-nav" aria-label="Standalone package navigation">
        <button
          type="button"
          className={`ms-nav__btn ${activeView === 'register' ? 'is-active' : ''}`}
          onClick={() => onSwitchView('register')}
        >
          Registration Form
        </button>
        <button
          type="button"
          className={`ms-nav__btn ${activeView === 'admin' ? 'is-active' : ''}`}
          onClick={() => onSwitchView('admin')}
        >
          Admin View
        </button>
      </nav>
    </div>
  </header>
);

export default Header;

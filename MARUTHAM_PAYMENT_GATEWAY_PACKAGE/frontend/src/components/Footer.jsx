import React from 'react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

const Footer = () => (
  <footer className="ms-footer">
    <div className="ms-container ms-footer__inner">
      <p>
        <strong>{MARUTHAM_CONFIG.festName}</strong> — {MARUTHAM_CONFIG.collegeName}
      </p>
      <small>
        Standalone Bank Payment Gateway Integration Package · Live payment credentials pending confirmation
      </small>
    </div>
  </footer>
);

export default Footer;

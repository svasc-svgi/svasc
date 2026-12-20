import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import './MaruthamPopup.css';

const SESSION_KEY = 'svasc_marutham_popup_dismissed';

const MaruthamPopup = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return undefined;
    } catch {}
    const timer = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  const handleOpenMarutham = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {}
    setOpen(false);
    navigate('/marutham');
  };

  if (!open) return null;

  return (
    <div
      className="marutham-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Marutham – Vibrance 27 Official Event Announcement"
      onClick={handleClose}
    >
      <div className="marutham-popup-dialog" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="marutham-popup-close"
          onClick={handleClose}
          aria-label="Close Marutham announcement"
        >
          <X size={20} strokeWidth={2} />
        </button>

        <div
          className="marutham-popup-poster-link"
          role="button"
          tabIndex={0}
          onClick={handleOpenMarutham}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenMarutham();
            }
          }}
          aria-label="Open Marutham – Vibrance 27 event page"
        >
          <img
            src={MARUTHAM_CONFIG.posterImage}
            alt="Marutham – National Level Inter-Collegiate Meet 2027 official announcement poster"
            className="marutham-popup-poster"
            loading="eager"
          />
        </div>

        <div className="marutham-popup-footer">
          <button
            type="button"
            className="marutham-popup-cta"
            onClick={handleOpenMarutham}
          >
            REGISTER NOW
          </button>
        </div>
      </div>
    </div>
  );
};

export default MaruthamPopup;

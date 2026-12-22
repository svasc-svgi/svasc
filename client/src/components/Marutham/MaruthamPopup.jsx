import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import './MaruthamPopup.css';

const MaruthamPopup = () => {
  // Open immediately on every genuine Home Page mount so it appears well within 1 second.
  // No localStorage, sessionStorage, cookies, or first-visit suppression.
  const [open, setOpen] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const navigate = useNavigate();

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  const handleImageError = useCallback(() => {
    setImgFailed(true);
    setOpen(false);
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
    setOpen(false);
    navigate('/marutham');
  };

  if (!open || imgFailed) return null;

  return (
    <div
      className="marutham-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Marutham – Vibrance 2K27 Official Advertisement"
      onClick={handleClose}
    >
      <div className="marutham-popup-dialog" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="marutham-popup-close"
          onClick={handleClose}
          aria-label="Close Marutham advertisement"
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
            alt="Marutham – Vibrance 2K27 National Level Intercollegiate Meet 2027 official advertisement"
            className="marutham-popup-poster"
            width={1122}
            height={1402}
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            onError={handleImageError}
          />
        </div>
      </div>
    </div>
  );
};

export default MaruthamPopup;

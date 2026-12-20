import React, { useEffect } from 'react';
import { X, Clock, Users, Tag } from 'lucide-react';

const EventDetailModal = ({ event, onClose, onRegister, imageFailed }) => {
  useEffect(() => {
    if (!event) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [event, onClose]);

  if (!event) return null;

  return (
    <div
      className="mv-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mv-sheet-title"
      onClick={onClose}
    >
      <div className="mv-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="mv-sheet__handle" aria-hidden="true" />
        <div className="mv-sheet__header">
          <div>
            <span className="mv-sheet__cat">{event.category}</span>
            <h3 id="mv-sheet-title" className="mv-sheet__title">
              {event.name}
            </h3>
          </div>
          <button
            type="button"
            className="mv-sheet__close"
            onClick={onClose}
            aria-label={`Close ${event.name} details`}
          >
            <X size={20} />
          </button>
        </div>

        <div className="mv-sheet__body">
          {!imageFailed && event.image && (
            <img
              src={event.image}
              alt={`${event.name} competition`}
              className="mv-sheet__img"
            />
          )}

          <div className="mv-sheet__meta">
            <span>
              <Users size={16} aria-hidden="true" />
              <strong>Team:</strong> {event.teamSizeLabel}
            </span>
            <span>
              <Clock size={16} aria-hidden="true" />
              <strong>Duration:</strong> {event.duration}
            </span>
            <span>
              <Tag size={16} aria-hidden="true" />
              <strong>Theme:</strong> {event.theme}
            </span>
          </div>

          {event.confirmNote && (
            <p className="mv-confirm-note">{event.confirmNote}</p>
          )}

          {Array.isArray(event.rules) && event.rules.length > 0 && (
            <div className="mv-sheet__section">
              <h4>Rules</h4>
              <ul>
                {event.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(event.whatToBring) && event.whatToBring.length > 0 && (
            <div className="mv-sheet__section">
              <h4>What to Bring</h4>
              <ul>
                {event.whatToBring.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(event.judging) && event.judging.length > 0 && (
            <div className="mv-sheet__section">
              <h4>Judging</h4>
              <ul>
                {event.judging.map((j, i) => (
                  <li key={i}>{j}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mv-sheet__footer">
          <button
            type="button"
            className="mv-btn mv-btn--primary mv-btn--full"
            onClick={() => {
              onClose();
              onRegister(event.id);
            }}
          >
            Register for this Event
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventDetailModal;

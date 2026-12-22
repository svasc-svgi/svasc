import React, { useState, useMemo } from 'react';
import { Check, AlertCircle, Users, Clock, X } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

const EventSelector = ({
  events,
  selectedEventIds,
  onToggleEvent,
  limitError,
  fieldError,
  maxEvents = 3,
}) => {
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    if (category === 'All') return events;
    return events.filter((e) => e.category === category);
  }, [events, category]);

  const atLimit = selectedEventIds.length >= maxEvents;

  return (
    <div className="ms-section-block">
      <div className="ms-block-head">
        <div>
          <h3>3. Event Selection (Maximum {maxEvents} Events)</h3>
          <p>Choose 1 to {maxEvents} competitions. Remove any selected event to pick another.</p>
        </div>
        <span
          className={`ms-count-badge ${atLimit ? 'is-full' : ''}`}
          aria-live="polite"
        >
          {selectedEventIds.length} / {maxEvents} Events Selected
        </span>
      </div>

      {/* Category Filter */}
      <div className="ms-chips" role="tablist" aria-label="Filter competitions">
        {MARUTHAM_CONFIG.categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={category === cat}
            className={`ms-chip ${category === cat ? 'is-active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Selected chips strip for fast removal */}
      {selectedEventIds.length > 0 && (
        <div className="ms-selected-strip" aria-label="Currently selected events">
          {selectedEventIds.map((id) => {
            const ev = events.find((e) => e.id === id);
            return (
              <span key={id} className="ms-selected-pill">
                {ev?.name || id}
                <button
                  type="button"
                  aria-label={`Remove ${ev?.name || id}`}
                  onClick={() => onToggleEvent(id)}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {(limitError || fieldError) && (
        <div className="ms-alert ms-alert--error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{limitError || fieldError}</span>
        </div>
      )}

      {/* Event cards — aria-disabled used when at limit so clicks still surface the exact warning message */}
      <div className="ms-events-grid">
        {filtered.map((ev) => {
          const isSelected = selectedEventIds.includes(ev.id);
          const isBlocked = atLimit && !isSelected;
          return (
            <button
              key={ev.id}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              aria-disabled={isBlocked}
              className={`ms-event-card ${isSelected ? 'is-selected' : ''} ${
                isBlocked ? 'is-limit-locked' : ''
              }`}
              onClick={() => onToggleEvent(ev.id)}
            >
              <span className="ms-event-card__check" aria-hidden="true">
                {isSelected && <Check size={14} strokeWidth={3} />}
              </span>
              <span className="ms-event-card__body">
                <small className="ms-event-card__cat">{ev.category}</small>
                <strong>{ev.name}</strong>
                <span className="ms-event-card__meta">
                  <span><Users size={12} aria-hidden="true" /> {ev.teamSizeLabel}</span>
                  <span><Clock size={12} aria-hidden="true" /> {ev.duration}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default EventSelector;

import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import defaultEvents from '../data/maruthamEvents.json';
import { getMaruthamEvents } from '../services/maruthamService';
import MaruthamRegistrationForm from '../components/Marutham/MaruthamRegistrationForm';
import './Marutham.css';

const MaruthamRegister = () => {
  const [searchParams] = useSearchParams();
  const preselectedEventId = searchParams.get('event') || '';
  const [events, setEvents] = useState(defaultEvents);

  useEffect(() => {
    let active = true;
    getMaruthamEvents()
      .then((res) => {
        if (active && Array.isArray(res?.data?.events) && res.data.events.length > 0) {
          setEvents(res.data.events);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <div className="mv-page" style={{ paddingBottom: 0 }}>
      <section className="mv-subhero">
        <div className="mv-container">
          <Link to="/marutham" className="mv-back-link">
            <ArrowLeft size={16} aria-hidden="true" /> Back to {MARUTHAM_CONFIG.festName}
          </Link>
          <h1>Student Registration</h1>
          <p>
            {MARUTHAM_CONFIG.festName} · {MARUTHAM_CONFIG.dateDisplay} · Fee: ₹{MARUTHAM_CONFIG.feePerParticipant} per unique participant (up to {MARUTHAM_CONFIG.maxEventsPerParticipant} events each)
          </p>
        </div>
      </section>

      <section className="mv-reg-section">
        <div className="mv-container" style={{ maxWidth: 960 }}>
          <MaruthamRegistrationForm
            events={events}
            preselectedEventId={preselectedEventId}
          />
        </div>
      </section>
    </div>
  );
};

export default MaruthamRegister;

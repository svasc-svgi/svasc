import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getHomeEvents } from '../../services/homeService';
import { getEventsGrid, getEventsMarquee } from '../../services/eventService';
import { formatEventDateSafe } from '../../utils/dateUtils';
import './SvascEvents.css';
import eventImg1 from '../../assets/learning.jpg';
import eventImg2 from '../../assets/dance.jpg';
import eventImg3 from '../../assets/campus1.jpg';
import eventImg4 from '../../assets/sports1.jpg';

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

const resolveEventImg = (img) => {
    if (!img || typeof img !== 'string') return '';
    const trimmed = img.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) return trimmed;
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
        return `${BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
    }
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const fallbackEvents = [
    {
        author: "SVASC",
        date: "Oct. 15, 2026 • Thursday",
        title: "National Tech Seminar",
        subtitle: "Innovation & AI",
        description: "Exploring future technologies, artificial intelligence innovations and career pathways in modern computer science.",
        image: eventImg1,
        link: "/events"
    },
    {
        author: "SVASC",
        date: "Nov. 02, 2026 • Monday",
        title: "Annual Cultural Fest",
        subtitle: "Art & Harmony",
        description: "A vibrant multi-day festival celebrating student creativity, dance performances, fine arts and musical talents.",
        image: eventImg2,
        link: "/events"
    },
    {
        author: "SVASC",
        date: "Nov. 18, 2026 • Wednesday",
        title: "Campus Placement Drive",
        subtitle: "Career Pathways",
        description: "Top corporate partners visit SVASC to recruit talented graduates across arts, science and commerce streams.",
        image: eventImg3,
        link: "/events",
        alt: true
    },
    {
        author: "SVASC",
        date: "Dec. 05, 2026 • Saturday",
        title: "Inter-College Sports Meet",
        subtitle: "Athletic Excellence",
        description: "High-energy athletic competitions fostering teamwork, physical fitness and true sportsmanship among participants.",
        image: eventImg4,
        link: "/events",
        alt: true
    }
];

// Helper: format date safely without timezone shifts (never fabricates missing dates)
const formatEventDate = (dateStr) => formatEventDateSafe(dateStr, true);

const cleanCommaBeforeAnd = (str) => (typeof str === 'string' ? str.replace(/,\s+and\b/gi, ' and') : str);

// Helper: normalize a raw event item into the card shape
const normalizeEvent = (item, idx) => {
    const imgUrl = resolveEventImg(item.image);
    const rawDate = item.date || [item.day, item.month, item.year].filter(Boolean).join(' ').trim();
    return {
        _id: item._id || `event-${idx}`,
        title: cleanCommaBeforeAnd(item.title || 'Event'),
        subtitle: cleanCommaBeforeAnd(item.subtitle || rawDate || 'Campus Event'),
        date: rawDate,
        description: cleanCommaBeforeAnd(item.description || item.desc || ''),
        image: imgUrl,
        author: item.author || 'SVASC',
        link: item.exploreUrl || item.link || item.url || '/events',
        alt: false // will be re-assigned after slicing
    };
};

// Helper: extract array safely from various API response shapes
const extractList = (raw) => {
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    if (Array.isArray(raw?.data?.data)) return raw.data.data;
    return [];
};

const EVENTS_CACHE_KEY = 'svasc_cached_home_events_v2';

const SvascEvents = () => {
    const [events, setEvents] = useState(() => {
        try {
            localStorage.removeItem('svasc_cached_home_events');
            const cached = localStorage.getItem(EVENTS_CACHE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed.map(ev => ({
                        ...ev,
                        title: cleanCommaBeforeAnd(ev.title),
                        subtitle: cleanCommaBeforeAnd(ev.subtitle),
                        description: cleanCommaBeforeAnd(ev.description)
                    }));
                }
            }
        } catch (e) {
            // Fall back
        }
        return fallbackEvents;
    });

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                // Fetch from all 3 sources in parallel — same as Events.jsx
                const [homeRes, gridRes, marqueeRes] = await Promise.allSettled([
                    getHomeEvents(),
                    getEventsGrid(),
                    getEventsMarquee()
                ]);

                // Collect events from each source (deduplicate by title)
                const seen = new Set();
                const merged = [];

                const addAll = (raw) => {
                    extractList(raw).forEach((item, idx) => {
                        const key = (item.title || '').trim().toLowerCase();
                        if (key && !seen.has(key)) {
                            seen.add(key);
                            merged.push(normalizeEvent(item, merged.length));
                        }
                    });
                };

                if (homeRes.status === 'fulfilled') addAll(homeRes.value);
                if (gridRes.status === 'fulfilled') addAll(gridRes.value);
                if (marqueeRes.status === 'fulfilled') addAll(marqueeRes.value);

                if (merged.length > 0) {
                    // Take the latest 4 and assign alt layout to cards 3 & 4
                    const latest4 = merged.slice(0, 4).map((ev, idx) => ({
                        ...ev,
                        alt: idx >= 2
                    }));
                    setEvents(latest4);
                    try {
                        localStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(latest4));
                    } catch (e) { }
                }
            } catch (error) {
                console.error('Error fetching events:', error);
            }
        };

        fetchEvents();
    }, []);

    return (
        <div id="svasc-events-section">
            <div className="section-header">
                <h2 className="events-main-heading">SVASC Events</h2>
                <p className="events-sub-heading">Expert Insights and Success Celebrations</p>
            </div>

            <div className="blog-card-grid">
                {events.map((event, index) => {
                    const displayDate = formatEventDate(event.date) || event.date;
                    return (
                        <div className={`blog-card ${event.alt ? 'alt' : ''}`} key={event._id || index}>
                            <div className="meta">
                                <div className="photo" style={{ backgroundImage: `url(${event.image})` }}></div>
                                <div className="details">
                                    <ul>
                                        {event.author && <li className="author"><a href={event.link || '#'}>{event.author}</a></li>}
                                        {displayDate && <li className="date">{displayDate}</li>}
                                    </ul>
                                </div>
                            </div>
                            <div className="description">
                                {displayDate && (
                                    <div className="date-badge">
                                        <i className="fa fa-calendar"></i>
                                        <span>{displayDate}</span>
                                    </div>
                                )}
                                <h3>{event.title}</h3>
                                <h4>{event.subtitle}</h4>
                                <p>{event.description}</p>
                                <p className="read-more"><Link to="/events">Read More</Link></p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default SvascEvents;

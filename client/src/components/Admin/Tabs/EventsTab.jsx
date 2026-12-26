import React, { useState, useEffect, useCallback } from 'react';
import HeroForm from '../HeroForm';
import CrudManager from '../CrudManager';
import { FormInput, FileUploader, FormGroup } from '../FormInput';
import { uploadDirectToCloudinary } from '../../../utils/cloudinaryDirectUpload';
import {
  getEventsGridAdmin,
  createEventGrid,
  updateEventGrid,
  toggleEventGridPublish,
  deleteEventGrid,
  getEventsMarquee,
  createEventMarquee,
  updateEventMarquee,
  deleteEventMarquee,
} from '../../../services/eventService';
import { MARUTHAM_CONFIG } from '../../../config/maruthamConfig';
import styles from '../CrudManager.module.css';

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

const resolvePreviewUrl = (val) => {
  if (!val) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
      return trimmed;
    }
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
      return `${BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
    }
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
  return null;
};

const statusBadgeStyle = (published) => ({
  display: 'inline-block',
  padding: '3px 9px',
  borderRadius: '999px',
  fontSize: '0.72rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  background: published ? '#dcfce7' : '#fef3c7',
  color: published ? '#166534' : '#92400e',
  border: `1px solid ${published ? '#86efac' : '#fcd34d'}`,
});

const EventsTab = () => {
  const [gridEvents, setGridEvents] = useState([]);
  const [marqueeEvents, setMarqueeEvents] = useState([]);
  const [gridProgress, setGridProgress] = useState(0);
  const [isUploadingGrid, setIsUploadingGrid] = useState(false);
  const [marqueeProgress, setMarqueeProgress] = useState(0);
  const [isUploadingMarquee, setIsUploadingMarquee] = useState(false);
  const [creatingSeed, setCreatingSeed] = useState(false);
  const [bannerNotice, setBannerNotice] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [gRes, mRes] = await Promise.allSettled([
        getEventsGridAdmin(),
        getEventsMarquee(),
      ]);
      if (gRes.status === 'fulfilled') {
        const val = gRes.value;
        setGridEvents(val?.data ?? (Array.isArray(val) ? val : []));
      }
      if (mRes.status === 'fulfilled') {
        const val = mRes.value;
        setMarqueeEvents(val?.data ?? (Array.isArray(val) ? val : []));
      }
    } catch (err) {
      console.error('Error loading events data', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const hasMaruthamEvent = gridEvents.some((ev) => ev.eventSection === 'marutham');

  const handleSeedMaruthamEvent = async () => {
    if (creatingSeed || hasMaruthamEvent) return;
    setCreatingSeed(true);
    setBannerNotice('');
    try {
      await createEventGrid({
        title: 'MARUTHAM – National Level Inter-College Meet',
        subtitle: 'Vibrance 27',
        slug: 'marutham-national-level-inter-college-meet',
        date: MARUTHAM_CONFIG.dateDisplay,
        venue: MARUTHAM_CONFIG.organiserLine,
        description: MARUTHAM_CONFIG.aboutParagraph,
        image: MARUTHAM_CONFIG.posterImage,
        status: 'Upcoming',
        eventSection: 'marutham',
        featuredOnHome: true,
        isUpcoming: true,
        isPublished: true,
        exploreUrl: '/marutham',
        registrationUrl: '/marutham/register',
        order: 0,
        spanTwoCols: false,
      });
      await loadData();
      setBannerNotice('Canonical MARUTHAM event record created and published for both Home and Events pages.');
    } catch (err) {
      alert(err.message || 'Could not create MARUTHAM event record.');
    } finally {
      setCreatingSeed(false);
    }
  };

  const handleSaveGrid = async (formData, id) => {
    let imageUrl = typeof formData.image === 'string' ? formData.image.trim() : '';

    if (formData.image instanceof File) {
      setIsUploadingGrid(true);
      setGridProgress(0);
      try {
        imageUrl = await uploadDirectToCloudinary(
          formData.image,
          'svasc/events/grid',
          (pct) => setGridProgress(pct)
        );
      } finally {
        setIsUploadingGrid(false);
      }
    } else if (formData.imageUrl && String(formData.imageUrl).trim()) {
      imageUrl = String(formData.imageUrl).trim();
    }

    if (!imageUrl) {
      throw new Error('Please upload an event image/poster or enter an image URL.');
    }

    const payload = {
      title: (formData.title || '').trim(),
      subtitle: (formData.subtitle || '').trim(),
      date: (formData.date || '').trim(),
      venue: (formData.venue || '').trim(),
      description: formData.description || '',
      image: imageUrl,
      status: (formData.status || 'Upcoming').trim(),
      eventSection: formData.eventSection || 'campus',
      featuredOnHome: formData.featuredOnHome === 'true' || formData.featuredOnHome === true,
      isUpcoming: formData.isUpcoming !== 'false' && formData.isUpcoming !== false,
      isPublished: formData.isPublished !== 'false' && formData.isPublished !== false,
      exploreUrl: (formData.exploreUrl || '').trim(),
      registrationUrl: (formData.registrationUrl || '').trim(),
      order: formData.order !== undefined && formData.order !== '' ? Number(formData.order) : 0,
      spanTwoCols: formData.spanTwoCols === 'true' || formData.spanTwoCols === true,
    };

    if (id) {
      await updateEventGrid(id, payload);
    } else {
      await createEventGrid(payload);
    }
    await loadData();
  };

  const handleToggleGridPublish = async (ev) => {
    try {
      await toggleEventGridPublish(ev._id, ev.isPublished === false);
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to update event visibility.');
    }
  };

  const handleDeleteGrid = async (id) => {
    await deleteEventGrid(id);
    await loadData();
  };

  const handleSaveMarquee = async (formData, id) => {
    let imageUrl = typeof formData.image === 'string' ? formData.image.trim() : '';

    if (formData.image instanceof File) {
      setIsUploadingMarquee(true);
      setMarqueeProgress(0);
      try {
        imageUrl = await uploadDirectToCloudinary(
          formData.image,
          'svasc/events/marquee',
          (pct) => setMarqueeProgress(pct)
        );
      } finally {
        setIsUploadingMarquee(false);
      }
    }

    if (!imageUrl) {
      throw new Error('Please select an image file or provide an image URL.');
    }

    const payload = {
      day: formData.day || '',
      month: formData.month || '',
      title: formData.title || '',
      description: formData.description || '',
      url: formData.url || '',
      youtubeUrl: formData.youtubeUrl || '',
      image: imageUrl,
    };

    if (id) {
      await updateEventMarquee(id, payload);
    } else {
      await createEventMarquee(payload);
    }
    await loadData();
  };

  const handleDeleteMarquee = async (id) => {
    await deleteEventMarquee(id);
    await loadData();
  };

  const canonicalRows = gridEvents.map((ev) => ({
    ...ev,
    placementSummary: [
      ev.eventSection === 'marutham' ? 'Marutham Section' : ev.eventSection === 'featured' ? 'Featured' : 'Campus Grid',
      ev.featuredOnHome ? 'Home Upcoming' : null,
    ].filter(Boolean).join(' · '),
    statusBadge: ev.isPublished === false ? 'Draft' : 'Published',
  }));

  return (
    <div>
      <HeroForm pageKey="events" title="Events Page Hero Section" />

      {/* Canonical MARUTHAM quick setup banner */}
      {!hasMaruthamEvent && (
        <div
          style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            padding: '1rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ maxWidth: '640px' }}>
            <strong style={{ color: '#0b1c2d', display: 'block', marginBottom: '4px' }}>
              No canonical MARUTHAM event record found in database yet
            </strong>
            <span style={{ fontSize: '0.85rem', color: '#334155' }}>
              Create one editable MARUTHAM event record backed by the existing official poster (<code>/marutham/poster.jpg</code>) so both the Events Page MARUTHAM section and the Home Page Upcoming Events section are managed from a single record.
            </span>
          </div>
          <button
            type="button"
            disabled={creatingSeed}
            onClick={handleSeedMaruthamEvent}
            className={styles.addButton}
          >
            {creatingSeed ? 'Creating...' : 'Create Default MARUTHAM Event'}
          </button>
        </div>
      )}

      {bannerNotice && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.88rem', fontWeight: 500 }}>
          {bannerNotice}
        </div>
      )}

      {/* Quick publish/unpublish status table for canonical events */}
      {canonicalRows.length > 0 && (
        <div className={styles.crudWrapper} style={{ marginBottom: '1.5rem' }}>
          <div className={styles.header}>
            <h2>Published & Draft Status Controls</h2>
          </div>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Placement</th>
                  <th>Status</th>
                  <th>Toggle</th>
                </tr>
              </thead>
              <tbody>
                {canonicalRows.map((ev) => (
                  <tr key={ev._id}>
                    <td><strong>{ev.title}</strong></td>
                    <td>{ev.date || <em style={{ color: '#94a3b8' }}>Editable / TBD</em>}</td>
                    <td>{ev.placementSummary}</td>
                    <td>
                      <span style={statusBadgeStyle(ev.isPublished !== false)}>
                        {ev.isPublished !== false ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggleGridPublish(ev)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '4px',
                          border: 'none',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: ev.isPublished !== false ? '#fef3c7' : '#dcfce7',
                          color: ev.isPublished !== false ? '#92400e' : '#166534',
                        }}
                      >
                        {ev.isPublished !== false ? 'Unpublish' : 'Publish'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CrudManager
        title="Canonical Events (Home Upcoming Events + Marutham Section + Campus Grid)"
        data={gridEvents}
        columns={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'date', label: 'Date', type: 'text' },
          { key: 'eventSection', label: 'Section', type: 'text' },
          { key: 'image', label: 'Poster', type: 'image' },
        ]}
        onSave={handleSaveGrid}
        onDelete={handleDeleteGrid}
        initialFormState={{
          title: '',
          subtitle: '',
          date: '',
          venue: '',
          description: '',
          image: null,
          imageUrl: '',
          status: 'Upcoming',
          eventSection: 'campus',
          featuredOnHome: false,
          isUpcoming: true,
          isPublished: true,
          exploreUrl: '',
          registrationUrl: '',
          order: 0,
          spanTwoCols: false,
        }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Event Title *" value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
              <FormInput label="Subtitle / Tagline (optional)" value={formData.subtitle || ''} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} placeholder="e.g. Vibrance 27" />
              <FormInput label="Event Date (editable)" value={formData.date || ''} onChange={(e) => setFormData({ ...formData, date: e.target.value })} placeholder="e.g. 29 January 2027" />
              <FormInput label="Status Badge" value={formData.status || 'Upcoming'} onChange={(e) => setFormData({ ...formData, status: e.target.value })} placeholder="Upcoming / Open / Completed" />
            </div>
            <FormInput label="Venue (optional)" value={formData.venue || ''} onChange={(e) => setFormData({ ...formData, venue: e.target.value })} />
            <FormInput label="Description" type="textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} required />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              <FormInput
                label="Events Page Section"
                type="select"
                value={formData.eventSection || 'campus'}
                onChange={(e) => setFormData({ ...formData, eventSection: e.target.value })}
                options={[
                  { value: 'campus', label: 'Campus Events Grid' },
                  { value: 'marutham', label: 'MARUTHAM Events Section' },
                  { value: 'featured', label: 'Featured Campus Event' },
                ]}
              />
              <FormInput
                label="Visibility Status"
                type="select"
                value={formData.isPublished === false ? 'draft' : 'published'}
                onChange={(e) => setFormData({ ...formData, isPublished: e.target.value === 'published' })}
                options={[
                  { value: 'published', label: 'Published (Live)' },
                  { value: 'draft', label: 'Draft (Hidden)' },
                ]}
              />
              <FormInput
                label="Display Order"
                type="number"
                value={formData.order ?? 0}
                onChange={(e) => setFormData({ ...formData, order: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', margin: '0.5rem 0 1rem', fontSize: '0.88rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={formData.featuredOnHome === true || formData.featuredOnHome === 'true'}
                  onChange={(e) => setFormData({ ...formData, featuredOnHome: e.target.checked })}
                />
                Feature in Home Page &ldquo;UPCOMING EVENTS&rdquo;
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={formData.isUpcoming !== false && formData.isUpcoming !== 'false'}
                  onChange={(e) => setFormData({ ...formData, isUpcoming: e.target.checked })}
                />
                Mark as Upcoming Event
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <FormInput label="Explore Event Link (optional)" value={formData.exploreUrl || ''} onChange={(e) => setFormData({ ...formData, exploreUrl: e.target.value })} placeholder="/marutham" />
              <FormInput label="Register Now Link (optional)" value={formData.registrationUrl || ''} onChange={(e) => setFormData({ ...formData, registrationUrl: e.target.value })} placeholder="/marutham/register" />
            </div>

            <FormGroup label="Campus Grid Display Size">
              <select
                value={formData.spanTwoCols ? 'wide' : 'normal'}
                onChange={(e) => setFormData({ ...formData, spanTwoCols: e.target.value === 'wide' })}
                style={{ padding: '0.75rem', border: '1px solid #ccc', borderRadius: '4px', fontFamily: 'inherit' }}
              >
                <option value="normal">Normal Card</option>
                <option value="wide">Wide Card (Spans 2 Columns)</option>
              </select>
            </FormGroup>

            <FileUploader
              label="Event Poster / Image Upload"
              accept="image/*"
              onChange={(e) => setFormData({ ...formData, image: e.target.files?.[0] || formData.image })}
              previewUrl={
                formData.image instanceof File
                  ? URL.createObjectURL(formData.image)
                  : resolvePreviewUrl(formData.imageUrl || formData.image)
              }
            />
            <FormInput
              label="Or Existing Poster Path / Direct URL"
              value={typeof formData.image === 'string' ? formData.image : (formData.imageUrl || '')}
              onChange={(e) => setFormData({ ...formData, image: e.target.value, imageUrl: e.target.value })}
              placeholder="/marutham/poster.jpg?v=2k27"
            />

            {isUploadingGrid && (
              <div style={{ marginTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '600', color: '#2563eb', marginBottom: '0.3rem' }}>
                  <span>Direct Cloudinary Image Uploading...</span>
                  <span>{gridProgress}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${gridProgress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #3b82f6, #10b981)',
                    transition: 'width 0.2s ease',
                  }} />
                </div>
              </div>
            )}
          </>
        )}
      />

      <CrudManager
        title="Events at SVASC (Marquee / Slider)"
        data={marqueeEvents}
        columns={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'day', label: 'Day', type: 'text' },
          { key: 'month', label: 'Month', type: 'text' },
          { key: 'image', label: 'Image', type: 'image' },
        ]}
        onSave={handleSaveMarquee}
        onDelete={handleDeleteMarquee}
        initialFormState={{ day: '', month: '', title: '', description: '', url: '', youtubeUrl: '', image: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Day (e.g. 28)" value={formData.day || ''} onChange={(e) => setFormData({ ...formData, day: e.target.value })} required />
            <FormInput label="Month (e.g. Apr)" value={formData.month || ''} onChange={(e) => setFormData({ ...formData, month: e.target.value })} required />
            <FormInput label="Event Title" value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
            <FormInput label="Description" type="textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} required />
            <FormInput label="External URL (optional)" value={formData.url || ''} onChange={(e) => setFormData({ ...formData, url: e.target.value })} />
            <FormInput label="YouTube Link (optional)" value={formData.youtubeUrl || ''} onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })} />
            <FileUploader
              label="Event Image"
              accept="image/*"
              onChange={(e) => setFormData({ ...formData, image: e.target.files?.[0] || formData.image })}
              previewUrl={
                formData.image instanceof File
                  ? URL.createObjectURL(formData.image)
                  : resolvePreviewUrl(formData.image)
              }
            />

            {isUploadingMarquee && (
              <div style={{ marginTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '600', color: '#2563eb', marginBottom: '0.3rem' }}>
                  <span>Direct Cloudinary Image Uploading...</span>
                  <span>{marqueeProgress}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${marqueeProgress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #3b82f6, #10b981)',
                    transition: 'width 0.2s ease',
                  }} />
                </div>
              </div>
            )}
          </>
        )}
      />
    </div>
  );
};

export default EventsTab;

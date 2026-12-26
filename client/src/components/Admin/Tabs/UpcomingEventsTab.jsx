import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  ArrowUp,
  ArrowDown,
  X,
  CheckCircle2,
  FileEdit,
  EyeOff,
  Image as ImageIcon,
} from 'lucide-react';
import { FormInput, FileUploader } from '../FormInput';
import { uploadDirectToCloudinary } from '../../../utils/cloudinaryDirectUpload';
import EventFeatureSlider, { resolveEventPosterUrl } from '../../Events/EventFeatureSlider';
import {
  getEventsGridAdmin,
  createEventGrid,
  updateEventGrid,
  toggleEventGridPublish,
  reorderEventsGrid,
  deleteEventGrid,
} from '../../../services/eventService';
import styles from '../CrudManager.module.css';

const EMPTY_EVENT = {
  title: '',
  subtitle: '',
  shortDescription: '',
  description: '',
  date: '',
  time: '',
  venue: '',
  status: 'Upcoming',
  publicationStatus: 'draft',
  eventSection: 'featured',
  featuredOnHome: true,
  isUpcoming: true,
  exploreUrl: '',
  registrationUrl: '',
  order: 0,
  image: '',
  imageFile: null,
};

const statusBadgeStyle = (pubStatus) => {
  if (pubStatus === 'published') {
    return { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' };
  }
  if (pubStatus === 'unpublished') {
    return { background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' };
  }
  return { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' };
};

const FilePreview = ({ file, url }) => {
  const [objectUrl, setObjectUrl] = useState(null);

  useEffect(() => {
    if (file instanceof File) {
      const next = URL.createObjectURL(file);
      setObjectUrl(next);
      return () => URL.revokeObjectURL(next);
    }
    setObjectUrl(null);
    return undefined;
  }, [file]);

  const src = objectUrl || resolveEventPosterUrl(url);
  if (!src) return null;

  return (
    <div style={{ marginTop: '0.6rem' }}>
      <img
        src={src}
        alt="Poster Preview"
        style={{
          maxHeight: '170px',
          maxWidth: '160px',
          objectFit: 'contain',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          background: '#0b1c2d',
        }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
};

const UpcomingEventsTab = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');
  const [filterMode, setFilterMode] = useState('home'); // 'home' | 'all'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [busyId, setBusyId] = useState('');

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await getEventsGridAdmin();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setEvents(list);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load upcoming events from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const displayedEvents = useMemo(() => {
    if (filterMode === 'all') return events;
    return events.filter((ev) => ev.featuredOnHome === true);
  }, [events, filterMode]);

  const getPubStatus = (ev) => ev.publicationStatus || (ev.isPublished === false ? 'unpublished' : 'published');

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_EVENT, order: events.length });
    setFormError('');
    setUploadPct(0);
    setIsUploading(false);
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setForm({
      ...EMPTY_EVENT,
      ...ev,
      publicationStatus: getPubStatus(ev),
      shortDescription: ev.shortDescription || '',
      description: ev.description || '',
      time: ev.time || '',
      image: typeof ev.image === 'string' ? ev.image : '',
      imageFile: null,
    });
    setFormError('');
    setUploadPct(0);
    setIsUploading(false);
    setModalOpen(true);
  };

  const handleSave = async (statusOverride = null) => {
    if (saving) return;
    setFormError('');
    setNotice('');

    if (!form.title || !form.title.trim()) {
      setFormError('Event title is required.');
      return;
    }

    const desiredStatus = statusOverride || form.publicationStatus || 'draft';

    setSaving(true);
    try {
      let imageUrl = (form.image || '').trim();
      let multipartFallback = false;

      if (form.imageFile instanceof File) {
        setIsUploading(true);
        setUploadPct(0);
        try {
          imageUrl = await uploadDirectToCloudinary(
            form.imageFile,
            'svasc/events/grid',
            (pct) => setUploadPct(pct)
          );
        } catch {
          multipartFallback = true;
        } finally {
          setIsUploading(false);
        }
      }

      if (!imageUrl && !multipartFallback) {
        setFormError('Please upload an event poster/image or enter a valid image URL.');
        setSaving(false);
        return;
      }

      const payloadObj = {
        title: form.title.trim(),
        subtitle: (form.subtitle || '').trim(),
        shortDescription: (form.shortDescription || '').trim(),
        description: (form.description || form.shortDescription || '').trim(),
        date: (form.date || '').trim(),
        time: (form.time || '').trim(),
        venue: (form.venue || '').trim(),
        status: (form.status || 'Upcoming').trim(),
        publicationStatus: desiredStatus,
        isPublished: desiredStatus === 'published',
        eventSection: form.eventSection || 'featured',
        featuredOnHome: Boolean(form.featuredOnHome),
        isUpcoming: Boolean(form.isUpcoming),
        exploreUrl: (form.exploreUrl || '').trim(),
        registrationUrl: (form.registrationUrl || '').trim(),
        order: form.order !== '' && form.order !== undefined ? Number(form.order) : 0,
        image: multipartFallback ? '' : imageUrl,
      };

      let body = payloadObj;
      if (multipartFallback && form.imageFile instanceof File) {
        const fd = new FormData();
        Object.entries(payloadObj).forEach(([k, v]) => {
          fd.append(k, v === undefined || v === null ? '' : String(v));
        });
        fd.append('image', form.imageFile);
        body = fd;
      }

      if (editingId) {
        await updateEventGrid(editingId, body);
        setNotice(`Event "${payloadObj.title}" updated (${desiredStatus}).`);
      } else {
        await createEventGrid(body);
        setNotice(`Event "${payloadObj.title}" created (${desiredStatus}).`);
      }

      await loadEvents();
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Failed to save event. Please verify fields and server connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (ev, nextStatus) => {
    setBusyId(ev._id);
    setErrorMsg('');
    setNotice('');
    try {
      await toggleEventGridPublish(ev._id, nextStatus === 'published', nextStatus);
      await loadEvents();
      setNotice(`"${ev.title}" marked as ${nextStatus}.`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update publication status.');
    } finally {
      setBusyId('');
    }
  };

  const handleMove = async (index, direction) => {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= displayedEvents.length) return;

    const currentSlice = [...displayedEvents];
    const [moved] = currentSlice.splice(index, 1);
    currentSlice.splice(swapIdx, 0, moved);

    // Build full ordered list preserving any filtered-out items
    const movedIds = new Set(currentSlice.map((e) => e._id));
    const untouched = events.filter((e) => !movedIds.has(e._id));
    const fullOrderedIds = [...currentSlice, ...untouched].map((e) => e._id);

    setErrorMsg('');
    try {
      await reorderEventsGrid(fullOrderedIds);
      await loadEvents();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reorder events.');
    }
  };

  const handleDelete = async (ev) => {
    const ok = window.confirm(
      `Permanently delete "${ev.title}" from Upcoming Events?\n\nNote: Historical registration records (e.g., Marutham registrations) are stored separately and will NOT be deleted.`
    );
    if (!ok) return;

    setBusyId(ev._id);
    setErrorMsg('');
    setNotice('');
    try {
      await deleteEventGrid(ev._id);
      await loadEvents();
      setNotice(`Deleted "${ev.title}".`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete event.');
    } finally {
      setBusyId('');
    }
  };

  const buildPreviewFromForm = () => ({
    _id: editingId || 'preview-draft',
    title: form.title || 'Untitled Upcoming Event',
    subtitle: form.subtitle || '',
    shortDescription: form.shortDescription || form.description || '',
    description: form.description || '',
    date: form.date || '',
    time: form.time || '',
    venue: form.venue || '',
    status: form.status || 'Upcoming',
    exploreUrl: form.exploreUrl || '',
    registrationUrl: form.registrationUrl || '',
    image: form.imageFile instanceof File ? URL.createObjectURL(form.imageFile) : (form.image || ''),
  });

  return (
    <div className={styles.crudWrapper}>
      <div className={styles.header} style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Upcoming Events Management (Home Carousel)</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Create, edit, reorder, preview, publish, or unpublish events shown automatically in the Home Page Upcoming Events carousel.
          </p>
        </div>
        <button type="button" className={styles.addButton} onClick={openCreateModal}>
          <Plus size={18} /> Create Upcoming Event
        </button>
      </div>

      {errorMsg && (
        <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.88rem' }}>
          {errorMsg}
        </div>
      )}
      {notice && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.88rem', fontWeight: 500 }}>
          {notice}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setFilterMode('home')}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.84rem',
            background: filterMode === 'home' ? '#0b1c2d' : '#fff',
            color: filterMode === 'home' ? '#ffc70b' : '#334155',
          }}
        >
          Home Carousel ({events.filter((e) => e.featuredOnHome).length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.84rem',
            background: filterMode === 'all' ? '#0b1c2d' : '#fff',
            color: filterMode === 'all' ? '#ffc70b' : '#334155',
          }}
        >
          All Canonical Events ({events.length})
        </button>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Order</th>
              <th>Poster</th>
              <th>Event</th>
              <th>Date / Time</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className={styles.noData}>Loading events...</td>
              </tr>
            ) : displayedEvents.length === 0 ? (
              <tr>
                <td colSpan={6} className={styles.noData}>
                  No events found in this view. Click &ldquo;Create Upcoming Event&rdquo; to add one.
                </td>
              </tr>
            ) : (
              displayedEvents.map((ev, idx) => {
                const pubStatus = getPubStatus(ev);
                const posterUrl = resolveEventPosterUrl(ev.image);
                const isBusy = busyId === ev._id;
                return (
                  <tr key={ev._id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ minWidth: '22px', fontWeight: 600 }}>{idx + 1}</span>
                        <button type="button" disabled={idx === 0} onClick={() => handleMove(idx, -1)} title="Move Up" style={{ padding: '3px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#fff', cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.4 : 1 }}>
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" disabled={idx === displayedEvents.length - 1} onClick={() => handleMove(idx, 1)} title="Move Down" style={{ padding: '3px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#fff', cursor: idx === displayedEvents.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === displayedEvents.length - 1 ? 0.4 : 1 }}>
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </td>
                    <td>
                      {posterUrl ? (
                        <img src={posterUrl} alt={ev.title} className={styles.thumbnail} style={{ objectFit: 'contain', background: '#0b1c2d' }} />
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '12px' }}>No Poster</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{ev.title}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                        Section: {ev.eventSection} {ev.featuredOnHome ? '· Home Carousel' : ''}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.84rem' }}>
                      <div>{ev.date || <em style={{ color: '#94a3b8' }}>TBD</em>}</div>
                      {ev.time ? <div style={{ color: '#64748b', fontSize: '0.78rem' }}>{ev.time}</div> : null}
                    </td>
                    <td>
                      <span
                        style={{
                          ...statusBadgeStyle(pubStatus),
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 9px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}
                      >
                        {pubStatus === 'published' ? <CheckCircle2 size={12} /> : pubStatus === 'unpublished' ? <EyeOff size={12} /> : <FileEdit size={12} />}
                        {pubStatus}
                      </span>
                    </td>
                    <td className={styles.actions} style={{ whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => setPreviewEvent(ev)}
                        title="Preview in Carousel Card"
                        style={{ padding: '5px 8px', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#fff', color: '#0b1c2d', cursor: 'pointer' }}
                      >
                        <Eye size={14} />
                      </button>
                      {pubStatus === 'published' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(ev, 'unpublished')}
                          style={{ padding: '5px 9px', borderRadius: '4px', border: 'none', background: '#f1f5f9', color: '#334155', fontWeight: 600, fontSize: '0.78rem', cursor: isBusy ? 'wait' : 'pointer' }}
                        >
                          Unpublish
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(ev, 'published')}
                          style={{ padding: '5px 9px', borderRadius: '4px', border: 'none', background: '#dcfce7', color: '#166534', fontWeight: 600, fontSize: '0.78rem', cursor: isBusy ? 'wait' : 'pointer' }}
                        >
                          Publish
                        </button>
                      )}
                      <button type="button" className={styles.editBtn} onClick={() => openEditModal(ev)} title="Edit">
                        <Edit2 size={15} />
                      </button>
                      <button type="button" className={styles.deleteBtn} disabled={isBusy} onClick={() => handleDelete(ev)} title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal} style={{ maxWidth: '820px' }}>
            <div className={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>{editingId ? 'Edit Upcoming Event' : 'Create New Upcoming Event'}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setModalOpen(false)} disabled={saving}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody} style={{ maxHeight: '72vh', overflowY: 'auto' }}>
              {formError && (
                <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.88rem' }}>
                  {formError}
                </div>
              )}

              <FormInput label="Event Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. National Level Tech Symposium" required />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                <FormInput label="Subtitle / Pill Tag (optional)" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="e.g. Vibrance 27" />
                <FormInput label="Badge Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="Upcoming / Registration Open" />
                <FormInput label="Display Order" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
              </div>

              <FormInput label="Short Description (displayed on Home Carousel card)" type="textarea" rows={3} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} placeholder="Concise overview shown inside the card..." />
              <FormInput label="Detailed Description (optional)" type="textarea" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                <FormInput label="Event Date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} placeholder="e.g. 29 January 2027" />
                <FormInput label="Event Time (optional)" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} placeholder="e.g. 9:00 AM" />
                <FormInput label="Venue (optional)" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="SVASC Auditorium, Gobi" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <FormInput label="Explore Event Link (optional)" value={form.exploreUrl} onChange={(e) => setForm({ ...form, exploreUrl: e.target.value })} placeholder="/marutham or https://..." />
                <FormInput label="Register Now Link (optional)" value={form.registrationUrl} onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })} placeholder="/marutham/register or https://..." />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                <FormInput
                  label="Events Page Section"
                  type="select"
                  value={form.eventSection}
                  onChange={(e) => setForm({ ...form, eventSection: e.target.value })}
                  options={[
                    { value: 'featured', label: 'Featured Upcoming' },
                    { value: 'marutham', label: 'MARUTHAM Section' },
                    { value: 'campus', label: 'Campus Events Grid' },
                  ]}
                />
                <FormInput
                  label="Publication Status"
                  type="select"
                  value={form.publicationStatus}
                  onChange={(e) => setForm({ ...form, publicationStatus: e.target.value })}
                  options={[
                    { value: 'draft', label: 'Draft (Hidden)' },
                    { value: 'published', label: 'Published (Live)' },
                    { value: 'unpublished', label: 'Unpublished (Hidden)' },
                  ]}
                />
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', margin: '0.5rem 0 1rem', fontSize: '0.88rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={Boolean(form.featuredOnHome)} onChange={(e) => setForm({ ...form, featuredOnHome: e.target.checked })} />
                  Show in Home Page &ldquo;UPCOMING EVENTS&rdquo; Carousel
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={Boolean(form.isUpcoming)} onChange={(e) => setForm({ ...form, isUpcoming: e.target.checked })} />
                  Mark as Upcoming
                </label>
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0b1c2d', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ImageIcon size={16} /> Event Poster / Cover Image
                </div>
                <FileUploader
                  label="Upload Image File (Cloudinary Direct)"
                  accept="image/*"
                  onChange={(e) => setForm({ ...form, imageFile: e.target.files?.[0] || null })}
                />
                <FormInput
                  label="Or Existing Poster Path / Direct URL"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="/marutham/poster.jpg?v=2k27 or https://res.cloudinary.com/..."
                />
                {isUploading && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: '#2563eb' }}>
                      <span>Uploading poster...</span>
                      <span>{uploadPct}%</span>
                    </div>
                    <div style={{ height: '6px', background: '#e5e7eb', borderRadius: '3px', overflow: 'hidden', marginTop: '4px' }}>
                      <div style={{ width: `${uploadPct}%`, height: '100%', background: '#2563eb' }} />
                    </div>
                  </div>
                )}
                <FilePreview file={form.imageFile} url={form.image} />
              </div>
            </div>

            <div className={styles.modalFooter} style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="button" className={styles.cancelBtn} onClick={() => setModalOpen(false)} disabled={saving}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setPreviewEvent(buildPreviewFromForm())}
                style={{ background: '#e2e8f0', color: '#0b1c2d', border: 'none', padding: '0.55rem 1rem', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Eye size={14} /> Preview Card
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', padding: '0.55rem 1rem', borderRadius: '6px', fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer' }}
              >
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              <button type="button" className={styles.submitBtn} disabled={saving} onClick={() => handleSave('published')}>
                {saving ? 'Saving...' : editingId ? 'Save & Publish' : 'Create & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exact Home Carousel Card Preview Modal */}
      {previewEvent && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 28, 45, 0.72)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
          onClick={() => setPreviewEvent(null)}
        >
          <div
            style={{
              background: '#f8fafc',
              borderRadius: '18px',
              maxWidth: '1040px',
              width: '100%',
              padding: '24px',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <strong style={{ color: '#0b1c2d', fontSize: '1rem' }}>Home Page Carousel Card Preview</strong>
              <button
                type="button"
                onClick={() => setPreviewEvent(null)}
                style={{ border: 'none', background: '#e2e8f0', borderRadius: '50%', width: '34px', height: '34px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <EventFeatureSlider events={[previewEvent]} eager />
          </div>
        </div>
      )}
    </div>
  );
};

export default UpcomingEventsTab;

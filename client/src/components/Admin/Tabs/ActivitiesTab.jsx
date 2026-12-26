import React, { useState, useEffect, useCallback, useMemo } from 'react';
import HeroForm from '../HeroForm';
import CrudManager from '../CrudManager';
import { FormInput, FileUploader } from '../FormInput';
import { uploadDirectToCloudinary } from '../../../utils/cloudinaryDirectUpload';
import {
  getActivitiesAdmin,
  createActivity,
  updateActivity,
  deleteActivity,
  createActivityCard,
  updateActivityCard,
  toggleActivityCardPublish,
  reorderActivityCards,
  deleteActivityCard,
} from '../../../services/activityService';
import styles from '../CrudManager.module.css';
import {
  Plus,
  Trash2,
  Edit2,
  Eye,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  FileEdit,
  X,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';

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

const toSlug = (s) =>
  (s || '')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const FilePreviewUrl = ({ file, fallbackUrl }) => {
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

  const src = objectUrl || resolvePreviewUrl(fallbackUrl);
  if (!src) return null;

  return (
    <div style={{ marginTop: '0.5rem' }}>
      <img
        src={src}
        alt="Preview"
        style={{
          maxHeight: '140px',
          maxWidth: '240px',
          objectFit: 'cover',
          borderRadius: '6px',
          border: '1px solid #d1d5db',
        }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
};

// Compiles structured category details (Intro, Vision, Mission, Clubs Summary, Objectives) into HTML
export const compileCategoryDescriptionHTML = (formData) => {
  if (formData.categoryMode === 'html') {
    return formData.description || '';
  }

  let html = `<div class="activitySection">\n`;

  if (formData.intro && formData.intro.trim()) {
    html += `  <p>${formData.intro.trim().replace(/\n/g, '<br/>')}</p>\n\n`;
  }

  if (formData.vision && formData.vision.trim()) {
    html += `  <h3>Vision</h3>\n  <p>${formData.vision.trim().replace(/\n/g, '<br/>')}</p>\n\n`;
  }

  if (formData.mission && formData.mission.trim()) {
    const points = formData.mission.split('\n').map((p) => p.trim()).filter(Boolean);
    html += `  <h3>Mission</h3>\n  <ul>\n`;
    points.forEach((pt) => {
      const cleanPt = pt.replace(/^[•\-*\d+.]\s*/, '');
      html += `    <li>${cleanPt}</li>\n`;
    });
    html += `  </ul>\n\n`;
  }

  if (formData.clubsSummary && formData.clubsSummary.trim()) {
    const items = formData.clubsSummary.split('\n').map((i) => i.trim()).filter(Boolean);
    html += `  <h3>Our Clubs / Overview</h3>\n  <ol>\n`;
    items.forEach((item) => {
      const parts = item.split(':');
      if (parts.length > 1) {
        html += `    <li><strong>${parts[0].trim()}:</strong> ${parts.slice(1).join(':').trim()}</li>\n`;
      } else {
        html += `    <li>${item}</li>\n`;
      }
    });
    html += `  </ol>\n\n`;
  }

  if (formData.objectives && formData.objectives.trim()) {
    const points = formData.objectives.split('\n').map((p) => p.trim()).filter(Boolean);
    html += `  <h3>Objectives</h3>\n  <ol>\n`;
    points.forEach((pt) => {
      const cleanPt = pt.replace(/^[•\-*\d+.]\s*/, '');
      html += `    <li>${cleanPt}</li>\n`;
    });
    html += `  </ol>\n\n`;
  }

  html += `</div>`;

  if (html === `<div class="activitySection">\n</div>` && formData.description) {
    return formData.description;
  }

  return html;
};

// Compiles structured card inputs into HTML for legacy listing compatibility
export const compileCardHTML = (card) => {
  if (card.mode === 'html') {
    return card.description || '';
  }

  let html = `<div class="modalDescContent">\n`;

  if (card.vision && card.vision.trim()) {
    html += `  <h3 style="color:var(--gold); margin-top:0;">Vision</h3>\n`;
    html += `  <p>${card.vision.trim().replace(/\n/g, '<br/>')}</p>\n\n`;
  }

  if (card.mission && card.mission.trim()) {
    const points = card.mission.split('\n').map((p) => p.trim()).filter(Boolean);
    html += `  <h3 style="color:var(--gold);">Mission</h3>\n`;
    html += `  <ul style="padding-left: 20px;">\n`;
    points.forEach((pt) => {
      const cleanPt = pt.replace(/^[•\-*\d+.]\s*/, '');
      html += `    <li>${cleanPt}</li>\n`;
    });
    html += `  </ul>\n\n`;
  }

  if (card.objectives && card.objectives.trim()) {
    const points = card.objectives.split('\n').map((p) => p.trim()).filter(Boolean);
    html += `  <h3 style="color:var(--gold);">Objectives</h3>\n`;
    html += `  <ol style="padding-left: 20px;">\n`;
    points.forEach((pt) => {
      const cleanPt = pt.replace(/^[•\-*\d+.]\s*/, '');
      html += `    <li>${cleanPt}</li>\n`;
    });
    html += `  </ol>\n\n`;
  }

  if (card.showRoles && card.roles && card.roles.length > 0) {
    html += `  <h3 style="color:var(--gold);">Role of the Club & Responsibilities</h3>\n`;
    html += `  <div class="table-wrapper">\n`;
    html += `    <table class="eco-club-table">\n`;
    html += `      <thead>\n        <tr><th>Role of the Club</th><th>Responsibilities</th></tr>\n      </thead>\n`;
    html += `      <tbody>\n`;
    card.roles.forEach((r) => {
      if (r.role || r.responsibility) {
        html += `        <tr><td>${r.role || ''}</td><td>${r.responsibility || ''}</td></tr>\n`;
      }
    });
    html += `      </tbody>\n    </table>\n  </div>\n\n`;
  }

  if (card.showMembers) {
    html += `  <div class="team-details">\n`;
    html += `    <h3 style="color:var(--gold);">${(card.membersTitle || 'Committee Members').trim()}</h3>\n`;
    if (card.membersSubtitle && card.membersSubtitle.trim()) {
      html += `    <p><em>${card.membersSubtitle.trim()}</em></p>\n`;
    }

    if (card.memberFormat === 'list') {
      if (card.coordinator && card.coordinator.trim()) {
        html += `    <p><strong>Coordinator:</strong> ${card.coordinator.trim()}</p>\n`;
      }
      if (card.memberList && card.memberList.trim()) {
        const mLines = card.memberList.split('\n').map((l) => l.trim()).filter(Boolean);
        html += `    <p><strong>Members:</strong></p>\n`;
        html += `    <ol style="padding-left: 20px;">\n`;
        mLines.forEach((line) => {
          const cleanLine = line.replace(/^\d+[.)]\s*/, '');
          html += `      <li>${cleanLine}</li>\n`;
        });
        html += `    </ol>\n`;
      }
    } else if (card.members && card.members.length > 0) {
      const hasCat = card.members.some((m) => m.category && m.category.trim());
      html += `    <div class="table-wrapper">\n`;
      html += `      <table class="eco-club-table">\n`;
      html += `        <thead>\n          <tr><th>S.NO</th>${hasCat ? '<th>CATEGORY</th>' : ''}<th>NAME</th><th>DESIGNATION</th><th>PHONE NUMBER</th><th>MAIL ID</th></tr>\n        </thead>\n`;
      html += `        <tbody>\n`;
      card.members.forEach((m, idx) => {
        if (m.name || m.designation) {
          const phoneCell = m.phone && m.phone.trim() ? `<a href="tel:${m.phone.trim()}">${m.phone.trim()}</a>` : '-';
          const emailCell = m.email && m.email.trim() ? `<a href="mailto:${m.email.trim()}">${m.email.trim()}</a>` : '-';
          html += `          <tr>
            <td>${idx + 1}</td>
            ${hasCat ? `<td>${m.category || ''}</td>` : ''}
            <td>${m.name || ''}</td>
            <td>${m.designation || ''}</td>
            <td>${phoneCell}</td>
            <td>${emailCell}</td>
          </tr>\n`;
        }
      });
      html += `        </tbody>\n      </table>\n    </div>\n`;
    }

    html += `  </div>\n`;
  }

  html += `</div>`;

  if (html === `<div class="modalDescContent">\n</div>` && card.description) {
    return card.description;
  }

  return html;
};

const EMPTY_CARD = {
  title: '',
  slug: '',
  link: '',
  shortDescription: '',
  intro: '',
  fullDescription: '',
  motto: '',
  mode: 'structured',
  description: '',
  image: '',
  imageFile: null,
  vision: '',
  mission: '',
  objectives: '',
  showRoles: false,
  roles: [],
  showMembers: false,
  memberFormat: 'table',
  membersTitle: '',
  membersSubtitle: '',
  coordinator: '',
  memberList: '',
  members: [],
  galleryTitle: '',
  gallerySubtitle: '',
  gallery: [],
  extraSections: [],
  contactEmail: '',
  contactPhone: '',
  websiteUrl: '',
  links: [],
  isPublished: false,
  order: 0,
};

// Upload helper: tries direct Cloudinary upload first so large images never fail on serverless limits.
const resolveUploadImageUrl = async (file, existingUrl, folder, onProgress) => {
  if (file instanceof File) {
    return await uploadDirectToCloudinary(file, folder, onProgress);
  }
  return typeof existingUrl === 'string' ? existingUrl.trim() : '';
};

const buildActivityFormData = async (formData, onProgress) => {
  const fd = new FormData();
  fd.append('category', formData.category || '');
  fd.append('categoryMode', formData.categoryMode || 'structured');
  fd.append('intro', formData.intro || '');
  fd.append('vision', formData.vision || '');
  fd.append('mission', formData.mission || '');
  fd.append('clubsSummary', formData.clubsSummary || '');
  fd.append('objectives', formData.objectives || '');
  fd.append('description', compileCategoryDescriptionHTML(formData));
  fd.append('isPublished', String(formData.isPublished !== false));
  if (formData.slug) fd.append('slug', formData.slug);

  if (formData.bannerImage instanceof File) {
    try {
      const url = await uploadDirectToCloudinary(formData.bannerImage, 'svasc/activities/banners', onProgress);
      fd.append('bannerImageUrl', url);
    } catch {
      // Fallback to multipart buffer upload when direct signature isn't reachable
      fd.append('bannerImage', formData.bannerImage);
    }
  } else if (typeof formData.bannerImage === 'string' && formData.bannerImage.trim()) {
    fd.append('bannerImageUrl', formData.bannerImage.trim());
  }

  const cardsData = [];
  const sourceCards = formData.cards || [];
  for (let idx = 0; idx < sourceCards.length; idx++) {
    const card = sourceCards[idx];
    let cardImg = typeof card.image === 'string' ? card.image : '';
    if (card.image instanceof File) {
      try {
        cardImg = await uploadDirectToCloudinary(card.image, 'svasc/activities/cards', onProgress);
      } catch {
        fd.append(`cardImage_${idx}`, card.image);
        cardImg = '';
      }
    }
    cardsData.push({
      ...(card._id ? { _id: card._id } : {}),
      title: card.title || '',
      slug: card.slug || '',
      link: card.link || '',
      shortDescription: card.shortDescription || '',
      fullDescription: card.fullDescription || '',
      motto: card.motto || '',
      description: compileCardHTML(card),
      intro: card.intro || '',
      rawDescription: card.intro || card.shortDescription || card.description || '',
      image: cardImg,
      mode: card.mode || 'structured',
      vision: card.vision || '',
      mission: card.mission || '',
      objectives: card.objectives || '',
      showRoles: !!card.showRoles,
      roles: card.roles || [],
      showMembers: !!card.showMembers,
      memberFormat: card.memberFormat || 'table',
      membersTitle: card.membersTitle || '',
      membersSubtitle: card.membersSubtitle || '',
      coordinator: card.coordinator || '',
      memberList: card.memberList || '',
      members: card.members || [],
      galleryTitle: card.galleryTitle || '',
      gallerySubtitle: card.gallerySubtitle || '',
      gallery: Array.isArray(card.gallery) ? card.gallery : [],
      extraSections: Array.isArray(card.extraSections) ? card.extraSections : [],
      contactEmail: card.contactEmail || '',
      contactPhone: card.contactPhone || '',
      websiteUrl: card.websiteUrl || '',
      links: Array.isArray(card.links) ? card.links : [],
      isPublished: card.isPublished !== false,
      order: typeof card.order === 'number' ? card.order : idx,
    });
  }

  fd.append('cardsData', JSON.stringify(cardsData));
  return fd;
};

const badgeStyle = (published) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '3px 9px',
  borderRadius: '999px',
  fontSize: '0.72rem',
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  background: published ? '#dcfce7' : '#fef3c7',
  color: published ? '#166534' : '#92400e',
  border: `1px solid ${published ? '#86efac' : '#fcd34d'}`,
});

const CardModal = ({ isOpen, onClose, categories, initialCategoryId, initialCard, onSaved }) => {
  const isEditing = Boolean(initialCard && (initialCard._id || initialCard.slug));
  const [categoryId, setCategoryId] = useState(initialCategoryId || '');
  const [form, setForm] = useState(EMPTY_CARD);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setUploadPct(0);
    setIsUploading(false);
    setCategoryId(initialCategoryId || categories[0]?._id || '');
    if (initialCard) {
      setSlugTouched(Boolean(initialCard.slug));
      setForm({
        ...EMPTY_CARD,
        ...initialCard,
        image: typeof initialCard.image === 'string' ? initialCard.image : '',
        imageFile: null,
        shortDescription: initialCard.shortDescription || initialCard.intro || '',
        intro: initialCard.intro || initialCard.shortDescription || '',
        roles: Array.isArray(initialCard.roles) ? initialCard.roles : [],
        members: Array.isArray(initialCard.members) ? initialCard.members : [],
        gallery: Array.isArray(initialCard.gallery) ? initialCard.gallery : [],
        extraSections: Array.isArray(initialCard.extraSections) ? initialCard.extraSections : [],
        links: Array.isArray(initialCard.links) ? initialCard.links : [],
        isPublished: initialCard.isPublished !== false,
      });
    } else {
      setSlugTouched(false);
      setForm({
        ...EMPTY_CARD,
        isPublished: false,
      });
    }
  }, [isOpen, initialCard, initialCategoryId, categories]);

  if (!isOpen) return null;

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleTitleChange = (e) => {
    const val = e.target.value;
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : toSlug(val),
    }));
  };

  const addRole = () => setField('roles', [...(form.roles || []), { role: '', responsibility: '' }]);
  const updateRole = (idx, k, v) => {
    const next = [...(form.roles || [])];
    next[idx] = { ...next[idx], [k]: v };
    setField('roles', next);
  };
  const removeRole = (idx) => setField('roles', (form.roles || []).filter((_, i) => i !== idx));

  const addMember = () =>
    setField('members', [...(form.members || []), { category: '', name: '', designation: '', phone: '', email: '' }]);
  const updateMember = (idx, k, v) => {
    const next = [...(form.members || [])];
    next[idx] = { ...next[idx], [k]: v };
    setField('members', next);
  };
  const removeMember = (idx) => setField('members', (form.members || []).filter((_, i) => i !== idx));

  const addLink = () => setField('links', [...(form.links || []), { label: '', url: '' }]);
  const updateLink = (idx, k, v) => {
    const next = [...(form.links || [])];
    next[idx] = { ...next[idx], [k]: v };
    setField('links', next);
  };
  const removeLink = (idx) => setField('links', (form.links || []).filter((_, i) => i !== idx));

  const addGalleryItem = () =>
    setField('gallery', [...(form.gallery || []), { title: '', category: '', date: '', image: '', description: '' }]);
  const updateGalleryItem = (idx, k, v) => {
    const next = [...(form.gallery || [])];
    next[idx] = { ...next[idx], [k]: v };
    setField('gallery', next);
  };
  const removeGalleryItem = (idx) => setField('gallery', (form.gallery || []).filter((_, i) => i !== idx));

  const handleGalleryFileUpload = async (idx, file) => {
    if (!file) return;
    setErrorMsg('');
    setIsUploading(true);
    setUploadPct(0);
    try {
      const url = await uploadDirectToCloudinary(file, 'svasc/activities/gallery', (pct) => setUploadPct(pct));
      updateGalleryItem(idx, 'image', url);
    } catch (err) {
      setErrorMsg(`Gallery image upload failed: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (publishOverride = null) => {
    if (saving) return;
    setErrorMsg('');

    const targetCatId = categoryId;
    if (!targetCatId) {
      setErrorMsg('Please select a parent category.');
      return;
    }
    if (!form.title || !form.title.trim()) {
      setErrorMsg('Card title is required.');
      return;
    }

    const desiredPublished = publishOverride !== null ? publishOverride : Boolean(form.isPublished);
    const compiledHtml = compileCardHTML(form);

    setSaving(true);
    try {
      let imageUrl = (form.image || '').trim();
      let useMultipartFallback = false;

      if (form.imageFile instanceof File) {
        setIsUploading(true);
        setUploadPct(0);
        try {
          imageUrl = await resolveUploadImageUrl(
            form.imageFile,
            imageUrl,
            'svasc/activities/cards',
            (pct) => setUploadPct(pct)
          );
        } catch (uploadErr) {
          // If direct Cloudinary signature fails (e.g., server-only config), fall back to multipart
          useMultipartFallback = true;
        } finally {
          setIsUploading(false);
        }
      }

      const payloadObj = {
        title: form.title.trim(),
        slug: toSlug(form.slug || form.title),
        link: (form.link || '').trim(),
        shortDescription: (form.shortDescription || form.intro || '').trim(),
        intro: (form.intro || form.shortDescription || '').trim(),
        fullDescription: form.fullDescription || '',
        description: compiledHtml,
        motto: form.motto || '',
        mode: form.mode === 'html' ? 'html' : 'structured',
        image: useMultipartFallback ? '' : (imageUrl || '/cell.JPG'),
        vision: form.vision || '',
        mission: form.mission || '',
        objectives: form.objectives || '',
        showRoles: !!form.showRoles,
        roles: form.roles || [],
        showMembers: !!form.showMembers,
        memberFormat: form.memberFormat || 'table',
        membersTitle: form.membersTitle || '',
        membersSubtitle: form.membersSubtitle || '',
        coordinator: form.coordinator || '',
        memberList: form.memberList || '',
        members: form.members || [],
        galleryTitle: form.galleryTitle || '',
        gallerySubtitle: form.gallerySubtitle || '',
        gallery: form.gallery || [],
        extraSections: form.extraSections || [],
        contactEmail: (form.contactEmail || '').trim(),
        contactPhone: (form.contactPhone || '').trim(),
        websiteUrl: (form.websiteUrl || '').trim(),
        links: (form.links || []).filter((l) => l && (l.url || '').trim()),
        isPublished: desiredPublished,
        order: form.order !== '' && form.order !== undefined ? Number(form.order) : 0,
      };

      let requestBody = payloadObj;
      if (useMultipartFallback && form.imageFile instanceof File) {
        const fd = new FormData();
        Object.entries(payloadObj).forEach(([k, v]) => {
          if (Array.isArray(v)) fd.append(k, JSON.stringify(v));
          else fd.append(k, v === undefined || v === null ? '' : String(v));
        });
        fd.append('image', form.imageFile);
        requestBody = fd;
      }

      if (isEditing) {
        const cardKey = initialCard._id || initialCard.slug;
        await updateActivityCard(targetCatId, cardKey, requestBody);
      } else {
        await createActivityCard(targetCatId, requestBody);
      }

      await onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save card. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal} style={{ maxWidth: '880px' }}>
        <div className={styles.modalHeader}>
          <h3 style={{ margin: 0 }}>
            {isEditing ? `Edit Card — ${initialCard.title}` : 'Create New Club / Committee Card'}
          </h3>
          <button type="button" className={styles.closeBtn} onClick={onClose} disabled={saving}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.modalBody} style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {errorMsg && (
            <div
              role="alert"
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                padding: '0.75rem 1rem',
                borderRadius: '6px',
                marginBottom: '1rem',
                fontSize: '0.88rem',
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Category + Title + Slug */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <FormInput
              label="Parent Category *"
              type="select"
              value={categoryId}
              disabled={isEditing}
              onChange={(e) => setCategoryId(e.target.value)}
              options={categories.map((c) => ({ value: c._id, label: c.category }))}
              required
            />
            <FormInput
              label="Card Title *"
              value={form.title}
              onChange={handleTitleChange}
              placeholder="e.g. AI & Robotics Club"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
            <FormInput
              label="Unique URL Slug (auto-generated)"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setField('slug', toSlug(e.target.value));
              }}
              placeholder="e.g. ai-robotics-club"
            />
            <FormInput
              label="Display Order"
              type="number"
              value={form.order}
              onChange={(e) => setField('order', e.target.value)}
            />
            <FormInput
              label="Publish Status"
              type="select"
              value={form.isPublished ? 'published' : 'draft'}
              onChange={(e) => setField('isPublished', e.target.value === 'published')}
              options={[
                { value: 'draft', label: 'Draft (Hidden)' },
                { value: 'published', label: 'Published (Live)' },
              ]}
            />
          </div>

          <FormInput
            label="Short Description / Card Subtitle"
            type="textarea"
            value={form.shortDescription}
            onChange={(e) => setForm((prev) => ({ ...prev, shortDescription: e.target.value, intro: e.target.value }))}
            placeholder="Concise 1–2 sentence overview displayed in the hero section..."
          />

          <FormInput
            label="Motto / Highlight Band (Optional)"
            value={form.motto}
            onChange={(e) => setField('motto', e.target.value)}
            placeholder="e.g. Service Above Self"
          />

          {/* Cover Image */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0b1c2d', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ImageIcon size={16} /> Cover Image
            </div>
            <FileUploader
              label="Upload New Cover Image (Cloudinary Direct)"
              accept="image/*"
              onChange={(e) => setField('imageFile', e.target.files?.[0] || null)}
            />
            <FormInput
              label="Or Cover Image URL / Existing Path"
              value={form.image}
              onChange={(e) => setField('image', e.target.value)}
              placeholder="/cell.JPG or https://res.cloudinary.com/..."
            />
            {isUploading && (
              <div style={{ marginTop: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: '#2563eb' }}>
                  <span>Uploading image...</span>
                  <span>{uploadPct}%</span>
                </div>
                <div style={{ height: '6px', background: '#e5e7eb', borderRadius: '3px', overflow: 'hidden', marginTop: '4px' }}>
                  <div style={{ width: `${uploadPct}%`, height: '100%', background: '#2563eb', transition: 'width 0.2s' }} />
                </div>
              </div>
            )}
            <FilePreviewUrl file={form.imageFile} fallbackUrl={form.image} />
          </div>

          {/* Full Individual Page Description */}
          <FormInput
            label="Full Individual Page Content / Rich Description"
            type="textarea"
            value={form.fullDescription}
            onChange={(e) => setField('fullDescription', e.target.value)}
            placeholder="Write the full page description (plain paragraphs separated by blank lines, or clean HTML headings/lists)."
            rows={5}
          />

          {/* Mode Toggle for Structured Sections */}
          <div style={{ background: '#f9fafb', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontWeight: 700, color: '#0a1264', fontSize: '0.88rem', textTransform: 'uppercase' }}>
                {form.mode === 'html' ? 'Custom HTML Description' : 'Structured Page Sections'}
              </span>
              <button
                type="button"
                onClick={() => setField('mode', form.mode === 'html' ? 'structured' : 'html')}
                style={{ background: '#e5e7eb', border: 'none', padding: '0.3rem 0.65rem', borderRadius: '4px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600, color: '#374151' }}
              >
                {form.mode === 'html' ? 'Switch to Structured Sections' : 'Switch to Custom HTML Mode'}
              </button>
            </div>

            {form.mode === 'html' ? (
              <FormInput
                label="Custom HTML Body"
                type="textarea"
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                rows={5}
              />
            ) : (
              <>
                <FormInput label="Vision" type="textarea" value={form.vision} onChange={(e) => setField('vision', e.target.value)} />
                <FormInput label="Mission (1 point per line)" type="textarea" value={form.mission} onChange={(e) => setField('mission', e.target.value)} />
                <FormInput label="Objectives (1 point per line)" type="textarea" value={form.objectives} onChange={(e) => setField('objectives', e.target.value)} />

                {/* Roles */}
                <div style={{ marginTop: '0.75rem', borderTop: '1px solid #e5e7eb', paddingTop: '0.75rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer', marginBottom: '0.5rem' }}>
                    <input type="checkbox" checked={!!form.showRoles} onChange={(e) => setField('showRoles', e.target.checked)} />
                    Include Roles & Responsibilities Table
                  </label>
                  {form.showRoles && (
                    <div>
                      <button type="button" onClick={addRole} style={{ fontSize: '0.78rem', background: '#0a1264', color: '#fff', border: 'none', padding: '0.25rem 0.6rem', borderRadius: '4px', cursor: 'pointer', marginBottom: '0.5rem' }}>
                        + Add Role Row
                      </button>
                      {(form.roles || []).map((r, rIdx) => (
                        <div key={rIdx} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <input type="text" placeholder="Role" value={r.role || ''} onChange={(e) => updateRole(rIdx, 'role', e.target.value)} style={{ flex: 1, padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
                          <input type="text" placeholder="Responsibility" value={r.responsibility || ''} onChange={(e) => updateRole(rIdx, 'responsibility', e.target.value)} style={{ flex: 2, padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
                          <button type="button" onClick={() => removeRole(rIdx)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.4rem', borderRadius: '4px', cursor: 'pointer' }}><Trash2 size={13} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Members */}
                <div style={{ marginTop: '0.75rem', borderTop: '1px solid #e5e7eb', paddingTop: '0.75rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer', marginBottom: '0.5rem' }}>
                    <input type="checkbox" checked={!!form.showMembers} onChange={(e) => setField('showMembers', e.target.checked)} />
                    Include Committee / Members Section
                  </label>
                  {form.showMembers && (
                    <div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <FormInput label="Members Title" value={form.membersTitle} onChange={(e) => setField('membersTitle', e.target.value)} />
                        <FormInput label="Subtitle / Note" value={form.membersSubtitle} onChange={(e) => setField('membersSubtitle', e.target.value)} />
                      </div>
                      <button type="button" onClick={addMember} style={{ fontSize: '0.78rem', background: '#d97706', color: '#fff', border: 'none', padding: '0.25rem 0.6rem', borderRadius: '4px', cursor: 'pointer', marginBottom: '0.5rem' }}>
                        + Add Member Row
                      </button>
                      {(form.members || []).map((m, mIdx) => (
                        <div key={mIdx} style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr 1.2fr 0.8fr 1fr auto', gap: '0.35rem', marginBottom: '0.4rem' }}>
                          <input type="text" placeholder="Category" value={m.category || ''} onChange={(e) => updateMember(mIdx, 'category', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                          <input type="text" placeholder="Name" value={m.name || ''} onChange={(e) => updateMember(mIdx, 'name', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                          <input type="text" placeholder="Designation" value={m.designation || ''} onChange={(e) => updateMember(mIdx, 'designation', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                          <input type="text" placeholder="Phone" value={m.phone || ''} onChange={(e) => updateMember(mIdx, 'phone', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                          <input type="email" placeholder="Email" value={m.email || ''} onChange={(e) => updateMember(mIdx, 'email', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                          <button type="button" onClick={() => removeMember(mIdx)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.35rem', borderRadius: '4px', cursor: 'pointer' }}><Trash2 size={13} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Contact & Relevant Links */}
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0b1c2d', marginBottom: '0.6rem', textTransform: 'uppercase' }}>
              Contact Information & Relevant Links
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.6rem' }}>
              <FormInput label="Contact Phone" value={form.contactPhone} onChange={(e) => setField('contactPhone', e.target.value)} placeholder="+91 ..." />
              <FormInput label="Contact Email" value={form.contactEmail} onChange={(e) => setField('contactEmail', e.target.value)} placeholder="club@svasc.org" />
              <FormInput label="Website URL" value={form.websiteUrl} onChange={(e) => setField('websiteUrl', e.target.value)} placeholder="https://..." />
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <button type="button" onClick={addLink} style={{ fontSize: '0.78rem', background: '#0b1c2d', color: '#fff', border: 'none', padding: '0.25rem 0.6rem', borderRadius: '4px', cursor: 'pointer', marginBottom: '0.4rem' }}>
                + Add Relevant Link
              </button>
              {(form.links || []).map((lnk, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <input type="text" placeholder="Label (e.g. Annual Report)" value={lnk.label || ''} onChange={(e) => updateLink(idx, 'label', e.target.value)} style={{ flex: 1, padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
                  <input type="text" placeholder="URL (https://... or /path)" value={lnk.url || ''} onChange={(e) => updateLink(idx, 'url', e.target.value)} style={{ flex: 2, padding: '0.4rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
                  <button type="button" onClick={() => removeLink(idx)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.4rem', borderRadius: '4px', cursor: 'pointer' }}><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Gallery */}
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0b1c2d', textTransform: 'uppercase' }}>
                Activity Gallery ({(form.gallery || []).length} items)
              </span>
              <button type="button" onClick={addGalleryItem} style={{ fontSize: '0.78rem', background: '#0b1c2d', color: '#fff', border: 'none', padding: '0.25rem 0.6rem', borderRadius: '4px', cursor: 'pointer' }}>
                + Add Gallery Image
              </button>
            </div>
            {(form.gallery || []).length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <FormInput label="Gallery Title" value={form.galleryTitle} onChange={(e) => setField('galleryTitle', e.target.value)} />
                <FormInput label="Gallery Subtitle" value={form.gallerySubtitle} onChange={(e) => setField('gallerySubtitle', e.target.value)} />
              </div>
            )}
            {(form.gallery || []).map((g, gIdx) => (
              <div key={gIdx} style={{ border: '1px solid #e2e8f0', background: '#fff', borderRadius: '6px', padding: '0.6rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr auto', gap: '0.4rem', marginBottom: '0.4rem' }}>
                  <input type="text" placeholder="Title" value={g.title || ''} onChange={(e) => updateGalleryItem(gIdx, 'title', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                  <input type="text" placeholder="Category" value={g.category || ''} onChange={(e) => updateGalleryItem(gIdx, 'category', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                  <input type="text" placeholder="Date" value={g.date || ''} onChange={(e) => updateGalleryItem(gIdx, 'date', e.target.value)} style={{ padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                  <button type="button" onClick={() => removeGalleryItem(gIdx)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.35rem', borderRadius: '4px', cursor: 'pointer' }}><Trash2 size={13} /></button>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input type="text" placeholder="Image URL" value={g.image || ''} onChange={(e) => updateGalleryItem(gIdx, 'image', e.target.value)} style={{ flex: 1, minWidth: '180px', padding: '0.35rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.82rem' }} />
                  <input type="file" accept="image/*" onChange={(e) => handleGalleryFileUpload(gIdx, e.target.files?.[0])} style={{ fontSize: '0.78rem' }} />
                </div>
              </div>
            ))}
          </div>

          {Array.isArray(form.extraSections) && form.extraSections.length > 0 && (
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', padding: '0.65rem 0.9rem', borderRadius: '6px', fontSize: '0.82rem' }}>
              Preserving <strong>{form.extraSections.length}</strong> existing custom structured section(s) on this card.
            </div>
          )}
        </div>

        <div className={styles.modalFooter} style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(false)}
            style={{
              background: '#fef3c7',
              color: '#92400e',
              border: '1px solid #f59e0b',
              padding: '0.55rem 1rem',
              borderRadius: '6px',
              fontWeight: 600,
              cursor: saving ? 'not-allowed' : 'pointer',
            }}
          >
            {saving ? 'Saving...' : 'Save as Draft'}
          </button>
          <button
            type="button"
            className={styles.submitBtn}
            disabled={saving}
            onClick={() => handleSubmit(true)}
          >
            {saving ? 'Saving...' : isEditing ? 'Save & Publish' : 'Create & Publish'}
          </button>
        </div>
      </div>
    </div>
  );
};

const CategoryForm = (formData, setFormData) => (
  <>
    <FormInput
      label="Category Name (e.g. College Club, SVASC Cells, Committee)"
      value={formData.category || ''}
      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
      required
    />

    <div style={{ background: '#f3f4f6', padding: '1rem', borderRadius: '8px', marginBottom: '1.25rem', border: '1px solid #e5e7eb' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <label style={{ fontWeight: 700, color: '#0a1264', fontSize: '0.92rem', textTransform: 'uppercase' }}>
          Category Header & Overview Details
        </label>
        <button
          type="button"
          onClick={() => setFormData({ ...formData, categoryMode: formData.categoryMode === 'html' ? 'structured' : 'html' })}
          style={{ background: '#d1d5db', border: 'none', padding: '0.25rem 0.6rem', borderRadius: '4px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600, color: '#1f2937' }}
        >
          {formData.categoryMode === 'html' ? 'Switch to Structured Fields' : 'Switch to Custom HTML / Plain Text'}
        </button>
      </div>

      {formData.categoryMode === 'html' ? (
        <FormInput
          label="Category Description / Custom HTML"
          type="textarea"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          required
        />
      ) : (
        <div>
          <FormInput label="1. Introduction / Overview" type="textarea" value={formData.intro || ''} onChange={(e) => setFormData({ ...formData, intro: e.target.value })} />
          <FormInput label="2. Vision" type="textarea" value={formData.vision || ''} onChange={(e) => setFormData({ ...formData, vision: e.target.value })} />
          <FormInput label="3. Mission (Enter 1 point per line)" type="textarea" value={formData.mission || ''} onChange={(e) => setFormData({ ...formData, mission: e.target.value })} />
          <FormInput label="4. Our Clubs / Overview (Name: Summary)" type="textarea" value={formData.clubsSummary || ''} onChange={(e) => setFormData({ ...formData, clubsSummary: e.target.value })} />
          <FormInput label="5. Objectives (Enter 1 point per line)" type="textarea" value={formData.objectives || ''} onChange={(e) => setFormData({ ...formData, objectives: e.target.value })} />
        </div>
      )}
    </div>

    <FileUploader
      label="Banner Image"
      onChange={(e) => setFormData({ ...formData, bannerImage: e.target.files?.[0] || formData.bannerImage })}
      previewUrl={typeof formData.bannerImage === 'string' ? resolvePreviewUrl(formData.bannerImage) : null}
    />
    {formData.bannerImage instanceof File && <FilePreviewUrl file={formData.bannerImage} />}
  </>
);

const ActivitiesTab = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCardCtx, setEditingCardCtx] = useState({ categoryId: '', card: null });
  const [busyCardKey, setBusyCardKey] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await getActivitiesAdmin();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setActivities(list);
      setSelectedCategoryId((prev) => {
        if (prev && list.some((c) => c._id === prev)) return prev;
        return list[0]?._id || '';
      });
    } catch (err) {
      setErrorMsg(err.message || 'Could not load Clubs & Committees from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCategory = useMemo(
    () => activities.find((c) => c._id === selectedCategoryId) || null,
    [activities, selectedCategoryId]
  );

  const visibleCards = useMemo(() => {
    if (!activeCategory) return [];
    const list = Array.isArray(activeCategory.cards) ? [...activeCategory.cards] : [];
    list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return list;
  }, [activeCategory]);

  const handleOpenCreateCard = () => {
    if (!activities.length) {
      alert('Please create a parent category first before adding cards.');
      return;
    }
    setEditingCardCtx({ categoryId: activeCategory?._id || activities[0]._id, card: null });
    setCardModalOpen(true);
  };

  const handleOpenEditCard = (catId, card) => {
    setEditingCardCtx({ categoryId: catId, card });
    setCardModalOpen(true);
  };

  const handleTogglePublish = async (catId, card) => {
    const key = card._id || card.slug;
    if (!key) return;
    setBusyCardKey(key);
    setErrorMsg('');
    try {
      await toggleActivityCardPublish(catId, key, !card.isPublished);
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update publish status.');
    } finally {
      setBusyCardKey('');
    }
  };

  const handleMoveCard = async (index, direction) => {
    if (!activeCategory) return;
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= visibleCards.length) return;
    const nextOrder = [...visibleCards];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(swapIdx, 0, moved);
    const orderedIds = nextOrder.map((c) => c._id || c.slug);

    setErrorMsg('');
    try {
      await reorderActivityCards(activeCategory._id, orderedIds);
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reorder cards.');
    }
  };

  const handleDeleteCard = async (catId, card) => {
    const key = card._id || card.slug;
    if (!key) return;
    if (!window.confirm(`Delete "${card.title}" permanently?`)) return;
    setBusyCardKey(key);
    setErrorMsg('');
    try {
      await deleteActivityCard(catId, key);
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete card.');
    } finally {
      setBusyCardKey('');
    }
  };

  const handleSaveCategory = async (formData, id) => {
    const fd = await buildActivityFormData(formData);
    if (id) {
      await updateActivity(id, fd);
    } else {
      await createActivity(fd);
    }
    await loadData();
  };

  const handleDeleteCategory = async (id) => {
    await deleteActivity(id);
    await loadData();
  };

  const activityColumns = [
    { key: 'category', label: 'Category', type: 'text' },
    { key: 'bannerImage', label: 'Banner', type: 'image' },
  ];
  const initialState = {
    category: '',
    categoryMode: 'structured',
    intro: '',
    vision: '',
    mission: '',
    clubsSummary: '',
    objectives: '',
    description: '',
    bannerImage: null,
    cards: [],
    isPublished: true,
  };

  return (
    <div>
      <HeroForm pageKey="activities" title="Activities Page Hero Section" />

      {/* ── Dynamic Club & Committee Cards Manager ──────────────────────── */}
      <div className={styles.crudWrapper} style={{ marginBottom: '2rem' }}>
        <div className={styles.header} style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ margin: 0 }}>Clubs & Committees Cards Manager</h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              Select any parent category loaded from the database to create, draft, publish, reorder, preview or edit individual cards.
            </p>
          </div>
          <button type="button" className={styles.addButton} onClick={handleOpenCreateCard}>
            <Plus size={18} /> Create New Card
          </button>
        </div>

        {errorMsg && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.88rem' }}>
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <label htmlFor="activity-category-select" style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1e293b' }}>
            Parent Category:
          </label>
          <select
            id="activity-category-select"
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', minWidth: '240px', fontSize: '0.9rem' }}
          >
            {activities.map((cat) => {
              const allCount = (cat.cards || []).length;
              const pubCount = (cat.cards || []).filter((c) => c.isPublished !== false).length;
              return (
                <option key={cat._id} value={cat._id}>
                  {cat.category} ({pubCount} published / {allCount} total)
                </option>
              );
            })}
          </select>
          {activeCategory && (
            <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
              Route prefix: <code>/activities/{activeCategory.slug || toSlug(activeCategory.category)}/</code>
            </span>
          )}
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Cover</th>
                <th>Title & Route</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className={styles.noData}>Loading cards...</td>
                </tr>
              ) : visibleCards.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.noData}>
                    No cards in this category yet. Click &ldquo;Create New Card&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                visibleCards.map((card, idx) => {
                  const key = card._id || card.slug || `${idx}`;
                  const catSlug = activeCategory.slug || toSlug(activeCategory.category);
                  const cardSlug = card.slug || toSlug(card.title);
                  const previewPath = `/activities/${catSlug}/${cardSlug}${card.isPublished === false ? '?preview=1' : ''}`;
                  const thumbUrl = resolvePreviewUrl(card.image);
                  const isBusy = busyCardKey === (card._id || card.slug);

                  return (
                    <tr key={key}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ minWidth: '22px', fontWeight: 600 }}>{idx + 1}</span>
                          <button type="button" disabled={idx === 0} onClick={() => handleMoveCard(idx, -1)} title="Move Up" style={{ padding: '3px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#fff', cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.4 : 1 }}>
                            <ArrowUp size={13} />
                          </button>
                          <button type="button" disabled={idx === visibleCards.length - 1} onClick={() => handleMoveCard(idx, 1)} title="Move Down" style={{ padding: '3px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#fff', cursor: idx === visibleCards.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === visibleCards.length - 1 ? 0.4 : 1 }}>
                            <ArrowDown size={13} />
                          </button>
                        </div>
                      </td>
                      <td>
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={card.title}
                            className={styles.thumbnail}
                            onError={(e) => { e.currentTarget.style.opacity = '0.25'; }}
                          />
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>No Image</span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{card.title}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                          {card.link || `/activities/${catSlug}/${cardSlug}`}
                        </div>
                      </td>
                      <td>
                        <span style={badgeStyle(card.isPublished !== false)}>
                          {card.isPublished !== false ? <CheckCircle2 size={12} /> : <FileEdit size={12} />}
                          {card.isPublished !== false ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className={styles.actions} style={{ whiteSpace: 'nowrap' }}>
                        <a
                          href={previewPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={card.isPublished === false ? 'Preview Draft' : 'Open Live Page'}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 8px', borderRadius: '4px', border: '1px solid #cbd5e1', color: '#0b1c2d', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 600 }}
                        >
                          <Eye size={14} /> <ExternalLink size={12} />
                        </a>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePublish(activeCategory._id, card)}
                          title={card.isPublished !== false ? 'Unpublish (Move to Draft)' : 'Publish Live'}
                          style={{
                            padding: '5px 9px',
                            borderRadius: '4px',
                            border: 'none',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: isBusy ? 'wait' : 'pointer',
                            background: card.isPublished !== false ? '#fef3c7' : '#dcfce7',
                            color: card.isPublished !== false ? '#92400e' : '#166534',
                          }}
                        >
                          {card.isPublished !== false ? 'Unpublish' : 'Publish'}
                        </button>
                        <button type="button" className={styles.editBtn} onClick={() => handleOpenEditCard(activeCategory._id, card)} title="Edit Card">
                          <Edit2 size={16} />
                        </button>
                        <button type="button" className={styles.deleteBtn} disabled={isBusy} onClick={() => handleDeleteCard(activeCategory._id, card)} title="Delete Card">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Parent Categories Manager ───────────────────────────────────── */}
      <CrudManager
        title="Parent Categories (Manage Banners & Overview)"
        data={activities}
        columns={activityColumns}
        onSave={handleSaveCategory}
        onDelete={handleDeleteCategory}
        initialFormState={initialState}
        renderForm={(formData, setFormData) => CategoryForm(formData, setFormData)}
      />

      <CardModal
        isOpen={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        categories={activities}
        initialCategoryId={editingCardCtx.categoryId}
        initialCard={editingCardCtx.card}
        onSaved={loadData}
      />
    </div>
  );
};

export default ActivitiesTab;

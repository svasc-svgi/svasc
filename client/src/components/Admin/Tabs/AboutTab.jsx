import React, { useState, useEffect } from 'react';
import HeroForm from '../HeroForm';
import CrudManager from '../CrudManager';
import { FormInput, FileUploader } from '../FormInput';
import { uploadDirectToCloudinary } from '../../../utils/cloudinaryDirectUpload';
import {
  getCertifications,
  createCertification,
  updateCertification,
  deleteCertification,
  getAllTeacherAwards,
  createTeacherAward,
  updateTeacherAward,
  deleteTeacherAward,
  getTeacherAwardsVisibility,
  updateTeacherAwardsVisibility,
  getVisionMission,
  updateVisionMission,
} from '../../../services/aboutService';

const BASE_URL = import.meta.env.VITE_BASE_URL || 'http://localhost:5000';

const AboutTab = () => {
  const [certifications, setCertifications] = useState([]);
  const [teacherAwards, setTeacherAwards] = useState([]);
  const [awardsVisible, setAwardsVisible] = useState(false);
  const [togglingAwardsVis, setTogglingAwardsVis] = useState(false);
  const [awardsVisStatus, setAwardsVisStatus] = useState({ text: '', type: '' });
  const [certProgress, setCertProgress] = useState(0);
  const [isUploadingCert, setIsUploadingCert] = useState(false);
  const [visionForm, setVisionForm] = useState({ visionTitle: 'Our Aspiration', vision: '', mission: '' });
  const [savingVision, setSavingVision] = useState(false);
  const [visionStatus, setVisionStatus] = useState({ text: '', type: '' });

  const loadData = async () => {
    try {
      const [certRes, awardsRes, vmRes, visRes] = await Promise.allSettled([
        getCertifications(),
        getAllTeacherAwards(),
        getVisionMission(),
        getTeacherAwardsVisibility(),
      ]);
      if (certRes.status === 'fulfilled') {
        const val = certRes.value;
        setCertifications(val?.data ?? (Array.isArray(val) ? val : []));
      }
      if (awardsRes.status === 'fulfilled') {
        const val = awardsRes.value;
        setTeacherAwards(val?.data ?? (Array.isArray(val) ? val : []));
      }
      if (visRes.status === 'fulfilled') {
        const val = visRes.value?.data ?? visRes.value;
        setAwardsVisible(val?.isVisible === true);
      }
      if (vmRes.status === 'fulfilled') {
        const val = vmRes.value?.data ?? vmRes.value;
        if (val) {
          setVisionForm({
            visionTitle: val.visionTitle || 'Our Aspiration',
            vision: val.vision || '',
            mission: val.mission || '',
          });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSaveVisionMission = async (e) => {
    e.preventDefault();
    setSavingVision(true);
    setVisionStatus({ text: '', type: '' });
    try {
      await updateVisionMission(visionForm);
      setVisionStatus({ text: 'Vision & Mission updated successfully!', type: 'success' });
      loadData();
    } catch (err) {
      setVisionStatus({ text: err.message || 'Failed to update Vision & Mission', type: 'error' });
    } finally {
      setSavingVision(false);
    }
  };

  const handleSaveCert = async (formData, id) => {
    let imageUrl = formData.image;

    if (formData.image instanceof File) {
      setIsUploadingCert(true);
      setCertProgress(0);
      try {
        imageUrl = await uploadDirectToCloudinary(
          formData.image,
          'svasc/about/certifications',
          (pct) => setCertProgress(pct)
        );
      } finally {
        setIsUploadingCert(false);
      }
    }

    if (!imageUrl) {
      throw new Error("Please select an image file or provide an image URL.");
    }

    const payload = {
      order: Number(formData.order) || 0,
      image: imageUrl
    };

    if (id) {
      await updateCertification(id, payload);
    } else {
      await createCertification(payload);
    }
    loadData();
  };

  const handleDeleteCert = async (id) => {
    await deleteCertification(id);
    loadData();
  };

  const handleSaveAward = async (formData, id) => {
    const payload = {
      year: Number(formData.year) || new Date().getFullYear(),
      awardName: formData.awardName || '',
      facultyName: formData.facultyName || ''
    };
    
    if (id) {
      await updateTeacherAward(id, payload);
    } else {
      await createTeacherAward(payload);
    }
    loadData();
  };

  const handleDeleteAward = async (id) => {
    await deleteTeacherAward(id);
    loadData();
  };

  const handleToggleAwardsVisibility = async () => {
    const nextValue = !awardsVisible;
    setTogglingAwardsVis(true);
    setAwardsVisStatus({ text: '', type: '' });
    try {
      const res = await updateTeacherAwardsVisibility(nextValue);
      const saved = res?.data?.isVisible === true;
      setAwardsVisible(saved);
      setAwardsVisStatus({
        text: saved
          ? 'Awards Received by Teachers section is now VISIBLE on the About Us page.'
          : 'Awards Received by Teachers section is now HIDDEN on the About Us page.',
        type: 'success',
      });
    } catch (err) {
      setAwardsVisStatus({
        text: err.message || 'Failed to update section visibility. Please sign in as admin.',
        type: 'error',
      });
    } finally {
      setTogglingAwardsVis(false);
    }
  };

  return (
    <div>
      <HeroForm pageKey="about" title="About Page Hero Section" />

      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.5rem',
        marginBottom: '2rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)'
      }}>
        <h3 style={{ margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 700, color: '#0a1264' }}>
          Vision &amp; Mission Statement
        </h3>
        <form onSubmit={handleSaveVisionMission}>
          <FormInput
            label="Vision Heading"
            value={visionForm.visionTitle}
            onChange={(e) => setVisionForm({ ...visionForm, visionTitle: e.target.value })}
            required
          />
          <FormInput
            label="Vision Statement"
            type="textarea"
            value={visionForm.vision}
            onChange={(e) => setVisionForm({ ...visionForm, vision: e.target.value })}
            required
          />
          <FormInput
            label="Mission Statement"
            type="textarea"
            value={visionForm.mission}
            onChange={(e) => setVisionForm({ ...visionForm, mission: e.target.value })}
            required
          />
          {visionStatus.text && (
            <div style={{
              marginBottom: '0.75rem',
              padding: '0.6rem 0.9rem',
              borderRadius: '6px',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: visionStatus.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: visionStatus.type === 'success' ? '#166534' : '#991b1b',
            }}>
              {visionStatus.text}
            </div>
          )}
          <button
            type="submit"
            disabled={savingVision}
            style={{
              background: '#0a1264',
              color: '#ffffff',
              border: 'none',
              padding: '0.65rem 1.4rem',
              borderRadius: '6px',
              fontWeight: 600,
              cursor: savingVision ? 'not-allowed' : 'pointer',
              opacity: savingVision ? 0.7 : 1,
            }}
          >
            {savingVision ? 'Saving...' : 'Save Vision & Mission'}
          </button>
        </form>
      </div>

      <CrudManager
        title="Awards & Certifications"
        data={certifications}
        columns={[
          { key: 'image', label: 'Certificate Image', type: 'image' }
        ]}
        onSave={handleSaveCert}
        onDelete={handleDeleteCert}
        initialFormState={{ image: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FileUploader
              label="Certificate Image"
              accept="image/*"
              onChange={(e) => setFormData({...formData, image: e.target.files[0]})}
              previewUrl={typeof formData.image === 'string' ? (formData.image.startsWith('http') ? formData.image : `${BASE_URL}/${formData.image.replace(/^\/+/, '')}`) : (formData.image ? URL.createObjectURL(formData.image) : null)}
            />

            {/* LIVE CERTIFICATE UPLOAD PROGRESS BAR */}
            {isUploadingCert && (
              <div style={{ marginTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '600', color: '#2563eb', marginBottom: '0.3rem' }}>
                  <span>⚡ Direct Cloudinary Image Uploading...</span>
                  <span>{certProgress}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${certProgress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #3b82f6, #10b981)',
                    transition: 'width 0.2s ease'
                  }} />
                </div>
              </div>
            )}
          </>
        )}
      />

      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        marginBottom: '1.5rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
      }}>
        <div>
          <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: 700, color: '#0a1264' }}>
            Awards Received by Teachers – Section Visibility
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
            Current status:{' '}
            <strong style={{ color: awardsVisible ? '#15803d' : '#b45309' }}>
              {awardsVisible ? 'VISIBLE (UNHIDDEN)' : 'HIDDEN'}
            </strong>
            . Existing award records remain safely preserved in the database when hidden.
          </p>
          {awardsVisStatus.text && (
            <div style={{
              marginTop: '0.6rem',
              padding: '0.45rem 0.8rem',
              borderRadius: '6px',
              fontSize: '0.85rem',
              fontWeight: 600,
              background: awardsVisStatus.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: awardsVisStatus.type === 'success' ? '#166534' : '#991b1b',
            }}>
              {awardsVisStatus.text}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleToggleAwardsVisibility}
          disabled={togglingAwardsVis}
          style={{
            background: awardsVisible ? '#b45309' : '#0a1264',
            color: '#ffffff',
            border: 'none',
            padding: '0.65rem 1.35rem',
            borderRadius: '6px',
            fontWeight: 700,
            letterSpacing: '0.03em',
            cursor: togglingAwardsVis ? 'not-allowed' : 'pointer',
            opacity: togglingAwardsVis ? 0.7 : 1,
            whiteSpace: 'nowrap',
          }}
        >
          {togglingAwardsVis ? 'Saving...' : (awardsVisible ? 'HIDE SECTION' : 'UNHIDE SECTION')}
        </button>
      </div>

      <CrudManager
        title="Awards Received By Teachers"
        data={teacherAwards}
        columns={[
          { key: 'year', label: 'Year', type: 'text' },
          { key: 'awardName', label: 'Award Name', type: 'text' },
          { key: 'facultyName', label: 'Faculty Name', type: 'text' }
        ]}
        onSave={handleSaveAward}
        onDelete={handleDeleteAward}
        initialFormState={{ year: new Date().getFullYear(), awardName: '', facultyName: '' }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Year" type="number" value={formData.year || ''} onChange={(e) => setFormData({...formData, year: e.target.value})} required />
            <FormInput label="Award Name" value={formData.awardName || ''} onChange={(e) => setFormData({...formData, awardName: e.target.value})} required />
            <FormInput label="Faculty Name" value={formData.facultyName || ''} onChange={(e) => setFormData({...formData, facultyName: e.target.value})} required />
          </>
        )}
      />
    </div>
  );
};

export default AboutTab;

import React, { useState, useEffect } from 'react';
import CrudManager from '../CrudManager';
import { FormInput, FormGroup, FileUploader } from '../FormInput';
import { fetchAdminData, saveAdminData, deleteAdminData } from '../../../utils/adminApi';
import { uploadDirectToCloudinary } from '../../../utils/cloudinaryDirectUpload';

const BASE_URL = import.meta.env.VITE_BASE_URL || 'http://localhost:5000';

const HomeTab = () => {
  const [heroSlides, setHeroSlides] = useState([]);
  const [valueSlides, setValueSlides] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [events, setEvents] = useState([]);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const loadData = async () => {
    try {
      const [hRes, vRes, bRes, aRes, eRes] = await Promise.allSettled([
        fetchAdminData('/api/home/hero-slides'),
        fetchAdminData('/api/home/value-slides'),
        fetchAdminData('/api/home/blogs'),
        fetchAdminData('/api/home/alumni-slider'),
        fetchAdminData('/api/home/events')
      ]);

      if (hRes.status === 'fulfilled') setHeroSlides(hRes.value);
      if (vRes.status === 'fulfilled') setValueSlides(vRes.value);
      if (bRes.status === 'fulfilled') setBlogs(bRes.value);
      if (aRes.status === 'fulfilled') setAlumni(aRes.value);
      if (eRes.status === 'fulfilled') setEvents(eRes.value);
    } catch (err) {
      console.error("Error loading home data", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Save Hero Slide with Direct Cloudinary Upload for zero server timeouts & fast chunked video transfer
  const handleSaveHeroSlide = async (formData, id) => {
    let mediaSrc = formData.src;

    if (formData.src instanceof File) {
      setIsUploadingMedia(true);
      setMediaProgress(0);
      try {
        mediaSrc = await uploadDirectToCloudinary(
          formData.src,
          'svasc/hero-slides',
          (pct) => setMediaProgress(pct)
        );
      } finally {
        setIsUploadingMedia(false);
      }
    }

    if (!mediaSrc) {
      throw new Error("Please select a media file (video or image) or provide a valid media URL.");
    }

    const payload = {
      ...formData,
      src: mediaSrc
    };

    await saveAdminData('/api/home/hero-slides', id, payload, []);
    loadData();
  };

  // Direct upload helper for other tabs in Home
  const handleSave = async (endpoint, fileKey, formData, id) => {
    let payload = { ...formData };

    if (fileKey && formData[fileKey] instanceof File) {
      const folder = `svasc/${endpoint.replace('/api/home/', '')}`;
      const uploadedUrl = await uploadDirectToCloudinary(formData[fileKey], folder);
      payload[fileKey] = uploadedUrl;
    }

    await saveAdminData(endpoint, id, payload, []);
    loadData();
  };

  const handleDelete = async (endpoint, id) => {
    await deleteAdminData(endpoint, id);
    loadData();
  };

  return (
    <div>
      <CrudManager
        title="Home Hero Slides"
        data={heroSlides}
        columns={[
          { key: 'order', label: 'Order', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'type', label: 'Type', type: 'text' },
          { key: 'src', label: 'Media', type: 'media' }
        ]}
        onSave={(data, id) => handleSaveHeroSlide(data, id)}
        onDelete={(id) => handleDelete('/api/home/hero-slides', id)}
        initialFormState={{ type: 'image', title: '', description: '', link: '#', linkLabel: 'Explore', order: 0, src: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FormGroup label="Media Type">
              <select 
                className="input" 
                value={formData.type} 
                onChange={(e) => setFormData({...formData, type: e.target.value})}
                style={{ padding: '0.75rem', border: '1px solid #ccc', borderRadius: '4px', width: '100%' }}
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </FormGroup>
            <FormInput 
              label="Title (e.g. Welcome to SVASC)" 
              value={formData.title} 
              onChange={(e) => setFormData({...formData, title: e.target.value})} 
              required 
            />
            <FormInput 
              label="Description" 
              type="textarea"
              value={formData.description} 
              onChange={(e) => setFormData({...formData, description: e.target.value})} 
            />
            <FormInput 
              label="Display Order (e.g. 1, 2, 3)" 
              type="number"
              value={formData.order ?? 0} 
              onChange={(e) => setFormData({...formData, order: e.target.value})} 
            />
            <FormInput 
              label="Action Link (e.g. # or /programms)" 
              value={formData.link || '#'} 
              onChange={(e) => setFormData({...formData, link: e.target.value})} 
            />
            <FileUploader 
              label={formData.type === 'video' ? "Upload Video (mp4, webm)" : "Upload Image (jpg, png, webp)"}
              accept={formData.type === 'video' ? "video/*" : "image/*"}
              onChange={(e) => setFormData({...formData, src: e.target.files[0]})} 
              previewUrl={typeof formData.src === 'string' ? (formData.src.startsWith('http') || formData.src.startsWith('.') ? formData.src : `${BASE_URL}/${formData.src.replace(/^\/+/, '')}`) : (formData.src ? URL.createObjectURL(formData.src) : null)}
            />
            {isUploadingMedia && (
              <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: '#eff6ff', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', color: '#1d4ed8', marginBottom: '4px' }}>
                  <span>⚡ Direct Cloudinary Media Uploading...</span>
                  <span>{mediaProgress}%</span>
                </div>
                <div style={{ width: '100%', background: '#dbeafe', height: '8px', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${mediaProgress}%`, background: '#2563eb', height: '100%', transition: 'width 0.2s ease-out' }} />
                </div>
              </div>
            )}
          </>
        )}
      />

      <CrudManager
        title="Unique Values"
        data={valueSlides}
        columns={[
          { key: 'order', label: 'Order', type: 'text' },
          { key: 'field1', label: 'Point 1', type: 'text' },
          { key: 'field2', label: 'Point 2', type: 'text' },
          { key: 'backgroundImage', label: 'Background', type: 'image' }
        ]}
        onSave={(data, id) => handleSave('/api/home/value-slides', 'backgroundImage', data, id)}
        onDelete={(id) => handleDelete('/api/home/value-slides', id)}
        initialFormState={{ field1: '', field2: '', field3: '', field4: '', field5: '', order: 0, backgroundImage: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Point 1" value={formData.field1} onChange={(e) => setFormData({...formData, field1: e.target.value})} required />
            <FormInput label="Point 2" value={formData.field2} onChange={(e) => setFormData({...formData, field2: e.target.value})} required />
            <FormInput label="Point 3" value={formData.field3} onChange={(e) => setFormData({...formData, field3: e.target.value})} required />
            <FormInput label="Point 4" value={formData.field4} onChange={(e) => setFormData({...formData, field4: e.target.value})} required />
            <FormInput label="Point 5" value={formData.field5} onChange={(e) => setFormData({...formData, field5: e.target.value})} required />
            <FormInput 
              label="Display Order (e.g. 1, 2, 3)" 
              type="number"
              value={formData.order ?? 0} 
              onChange={(e) => setFormData({...formData, order: e.target.value})} 
            />
            <FileUploader 
              label="Background Image (jpg, png, webp)"
              accept="image/*"
              onChange={(e) => setFormData({...formData, backgroundImage: e.target.files[0]})} 
              previewUrl={typeof formData.backgroundImage === 'string' ? (formData.backgroundImage.startsWith('http') || formData.backgroundImage.startsWith('.') ? formData.backgroundImage : `${BASE_URL}/${formData.backgroundImage.replace(/^\/+/, '')}`) : (formData.backgroundImage ? URL.createObjectURL(formData.backgroundImage) : null)}
            />
          </>
        )}
      />

      <CrudManager
        title="Insightful Blogs"
        data={blogs}
        columns={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'category', label: 'Category', type: 'text' },
          { key: 'publishedDate', label: 'Date', type: 'text' },
          { key: 'image', label: 'Image', type: 'image' }
        ]}
        onSave={(data, id) => handleSave('/api/home/blogs', 'image', data, id)}
        onDelete={(id) => handleDelete('/api/home/blogs', id)}
        initialFormState={{ title: '', category: '', date: '', description: '', image: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Title" value={formData.title || ''} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
            <FormInput label="Category" value={formData.category || ''} onChange={(e) => setFormData({...formData, category: e.target.value})} />
            <FormInput label="Publication Date (e.g. 25 May 2026 or 2026-05-25)" value={formData.date || ''} onChange={(e) => setFormData({...formData, date: e.target.value})} />
            <FormInput label="Description Snippet" type="textarea" value={formData.description || formData.content || ''} onChange={(e) => setFormData({...formData, description: e.target.value})} required />
            <FileUploader 
              label="Blog Image"
              onChange={(e) => setFormData({...formData, image: e.target.files[0]})} 
              previewUrl={typeof formData.image === 'string' ? (formData.image.startsWith('http') || formData.image.startsWith('/') ? formData.image : `${BASE_URL}/${formData.image.replace(/^\/+/, '')}`) : (formData.image ? URL.createObjectURL(formData.image) : null)}
            />
          </>
        )}
      />

      <CrudManager
        title="Alumni"
        data={alumni}
        columns={[
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'subTitle', label: 'Role/Batch', type: 'text' },
          { key: 'image', label: 'Image', type: 'image' }
        ]}
        onSave={(data, id) => handleSave('/api/home/alumni-slider', 'image', data, id)}
        onDelete={(id) => handleDelete('/api/home/alumni-slider', id)}
        initialFormState={{ name: '', subTitle: '', content: '', link: '#', image: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Name" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
            <FormInput label="Role/Batch" value={formData.subTitle || ''} onChange={(e) => setFormData({...formData, subTitle: e.target.value})} required />
            <FormInput label="Description" type="textarea" value={formData.content || ''} onChange={(e) => setFormData({...formData, content: e.target.value})} required />
            <FormInput label="Link (optional)" value={formData.link || ''} onChange={(e) => setFormData({...formData, link: e.target.value})} />
            <FileUploader 
              label="Alumni Image"
              onChange={(e) => setFormData({...formData, image: e.target.files[0]})} 
              previewUrl={typeof formData.image === 'string' ? (formData.image.startsWith('http') || formData.image.startsWith('/') ? formData.image : `${BASE_URL}/${formData.image.replace(/^\/+/, '')}`) : (formData.image ? URL.createObjectURL(formData.image) : null)}
            />
          </>
        )}
      />

      <CrudManager
        title="Events"
        data={events}
        columns={[
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'subtitle', label: 'Subtitle', type: 'text' },
          { key: 'date', label: 'Date', type: 'text' },
          { key: 'image', label: 'Image', type: 'image' }
        ]}
        onSave={(data, id) => handleSave('/api/home/events', 'image', data, id)}
        onDelete={(id) => handleDelete('/api/home/events', id)}
        initialFormState={{ title: '', subtitle: '', description: '', author: '', date: '', link: '#', image: null }}
        renderForm={(formData, setFormData) => (
          <>
            <FormInput label="Title" value={formData.title || ''} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
            <FormInput label="Subtitle" value={formData.subtitle || ''} onChange={(e) => setFormData({...formData, subtitle: e.target.value})} required />
            <FormInput label="Author" value={formData.author || ''} onChange={(e) => setFormData({...formData, author: e.target.value})} required />
            <FormInput label="Date (e.g. Aug. 24, 2015)" value={formData.date || ''} onChange={(e) => setFormData({...formData, date: e.target.value})} required />
            <FormInput label="Description" type="textarea" value={formData.description || ''} onChange={(e) => setFormData({...formData, description: e.target.value})} required />
            <FormInput label="Link (optional)" value={formData.link || ''} onChange={(e) => setFormData({...formData, link: e.target.value})} />
            <FileUploader 
              label="Event Image"
              onChange={(e) => setFormData({...formData, image: e.target.files[0]})} 
              previewUrl={typeof formData.image === 'string' ? (formData.image.startsWith('http') || formData.image.startsWith('/') ? formData.image : `${BASE_URL}/${formData.image.replace(/^\/+/, '')}`) : (formData.image ? URL.createObjectURL(formData.image) : null)}
            />
          </>
        )}
      />
    </div>
  );
};

export default HomeTab;

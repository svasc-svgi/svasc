import React, { useState, useEffect, useCallback } from 'react';
import {
  Bot,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Save,
  Activity
} from 'lucide-react';
import {
  getKnowledgeStatus,
  reindexKnowledgeBase,
  getAiStatus,
  updateAiConfig
} from '../../../services/chatbotService';
import styles from '../CrudManager.module.css';

const ChatbotAdminTab = () => {
  const [kbStatus, setKbStatus] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reindexing, setReindexing] = useState(false);
  const [forceReindex, setForceReindex] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [banner, setBanner] = useState(null);

  const [formConfig, setFormConfig] = useState({
    primaryProvider: 'gemini',
    geminiModel: 'gemini-2.5-flash',
    backupProvider: 'groq',
    groqModel: 'llama-3.3-70b-versatile'
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [kbRes, aiRes] = await Promise.all([getKnowledgeStatus(), getAiStatus()]);
      const kbData = kbRes?.data || null;
      const aiData = aiRes?.data || null;
      setKbStatus(kbData);
      setAiStatus(aiData);
      if (aiData) {
        setFormConfig({
          primaryProvider: aiData.primaryProvider || 'gemini',
          geminiModel: aiData.geminiModel || 'gemini-2.5-flash',
          backupProvider: aiData.backupProvider || 'groq',
          groqModel: aiData.groqModel || 'llama-3.3-70b-versatile'
        });
      }
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Could not load chatbot status.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReindex = async () => {
    setReindexing(true);
    setBanner(null);
    try {
      const res = await reindexKnowledgeBase(forceReindex);
      setKbStatus(res?.data || kbStatus);
      setBanner({
        type: 'success',
        text: res?.message || 'SVASC Knowledge Base re-indexed successfully.'
      });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Failed to re-index knowledge base.' });
    } finally {
      setReindexing(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    setBanner(null);
    try {
      const res = await updateAiConfig(formConfig);
      setAiStatus(res?.data || aiStatus);
      setBanner({ type: 'success', text: 'AI provider configuration saved.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Could not save AI settings.' });
    } finally {
      setSavingConfig(false);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return 'Not indexed yet';
    try {
      return new Date(iso).toLocaleString('en-IN');
    } catch {
      return iso;
    }
  };

  if (loading && !kbStatus && !aiStatus) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
        Loading SVASC Chatbot &amp; Knowledge Base status...
      </div>
    );
  }

  const usage = aiStatus?.usageStats || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {banner && (
        <div
          role="alert"
          style={{
            padding: '0.9rem 1.15rem',
            borderRadius: '8px',
            background: banner.type === 'error' ? '#fef2f2' : '#f0fdf4',
            border: `1px solid ${banner.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
            color: banner.type === 'error' ? '#b91c1c' : '#15803d',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 600,
            fontSize: '0.9rem'
          }}
        >
          {banner.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Knowledge Base Card */}
      <div className={styles.crudWrapper}>
        <div className={styles.header} style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Database size={20} color="#002147" />
            <h2>SVASC Website Knowledge Base (RAG)</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#475569', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={forceReindex}
                onChange={(e) => setForceReindex(e.target.checked)}
              />
              Force re-embed unchanged chunks
            </label>
            <button
              type="button"
              onClick={handleReindex}
              disabled={reindexing}
              className={styles.addButton}
              style={{ backgroundColor: '#002147' }}
            >
              <RefreshCw size={15} />
              {reindexing ? 'Indexing SVASC Pages...' : 'Re-index Knowledge Base'}
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
            marginTop: '0.5rem'
          }}
        >
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #002147' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>ACTIVE CHUNKS</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#002147', marginTop: '4px' }}>
              {kbStatus?.activeChunks ?? kbStatus?.totalChunks ?? 0}
            </div>
          </div>

          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #f5b400' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>VERIFIED SOURCES</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>
              {kbStatus?.totalSources ?? 0}
            </div>
          </div>

          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #16a34a' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>VECTOR EMBEDDED</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>
              {kbStatus?.embeddedChunks ?? 0}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
              Mode: {kbStatus?.embeddingModel || 'lexical-hybrid'}
            </div>
          </div>

          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #2563eb' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>LAST INDEXED</div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginTop: '6px' }}>
              {formatDate(kbStatus?.lastIndexedAt)}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
              Duration: {kbStatus?.indexDurationMs ?? 0} ms
            </div>
          </div>
        </div>
      </div>

      {/* AI Provider Configuration + Metrics */}
      <div className={styles.crudWrapper}>
        <div className={styles.header} style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Bot size={20} color="#002147" />
            <h2>AI Provider &amp; Free-Tier Configuration</h2>
          </div>
          <span
            style={{
              background: '#dcfce7',
              color: '#15803d',
              fontSize: '0.78rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '9999px'
            }}
          >
            Free-Tier Safe (No Auto Paid Escalation)
          </span>
        </div>

        <form
          onSubmit={handleSaveConfig}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            marginTop: '0.5rem'
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Primary Provider
            </label>
            <select
              value={formConfig.primaryProvider}
              onChange={(e) => setFormConfig((prev) => ({ ...prev, primaryProvider: e.target.value }))}
              style={{ width: '100%', padding: '0.55rem', border: '1px solid #cbd5e1', borderRadius: '6px' }}
            >
              <option value="gemini">Google Gemini ({aiStatus?.geminiConfigured ? 'API Key Ready' : 'Key Missing'})</option>
              <option value="groq">Groq ({aiStatus?.groqConfigured ? 'API Key Ready' : 'Key Missing'})</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Gemini Model ID
            </label>
            <input
              type="text"
              value={formConfig.geminiModel}
              onChange={(e) => setFormConfig((prev) => ({ ...prev, geminiModel: e.target.value }))}
              placeholder="gemini-2.5-flash"
              style={{ width: '100%', padding: '0.55rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Backup Provider (Failover)
            </label>
            <select
              value={formConfig.backupProvider}
              onChange={(e) => setFormConfig((prev) => ({ ...prev, backupProvider: e.target.value }))}
              style={{ width: '100%', padding: '0.55rem', border: '1px solid #cbd5e1', borderRadius: '6px' }}
            >
              <option value="groq">Groq ({aiStatus?.groqConfigured ? 'API Key Ready' : 'Key Missing'})</option>
              <option value="gemini">Google Gemini ({aiStatus?.geminiConfigured ? 'API Key Ready' : 'Key Missing'})</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Groq Model ID
            </label>
            <input
              type="text"
              value={formConfig.groqModel}
              onChange={(e) => setFormConfig((prev) => ({ ...prev, groqModel: e.target.value }))}
              placeholder="llama-3.3-70b-versatile"
              style={{ width: '100%', padding: '0.55rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={savingConfig}
              className={styles.addButton}
              style={{ backgroundColor: '#f5b400', color: '#002147' }}
            >
              <Save size={15} />
              {savingConfig ? 'Saving...' : 'Save AI Config'}
            </button>
          </div>
        </form>
      </div>

      {/* Live Health & Usage Metrics */}
      <div className={styles.crudWrapper}>
        <div className={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Activity size={20} color="#002147" />
            <h2>Chatbot Usage, Cache &amp; Error Monitoring</h2>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
            gap: '0.85rem',
            marginTop: '0.5rem'
          }}
        >
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>TOTAL QUERIES</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>{usage.totalQueries ?? 0}</div>
          </div>
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>CACHE HITS</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#2563eb' }}>{usage.cacheHits ?? 0}</div>
          </div>
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>GEMINI REPLIES</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#15803d' }}>
              {usage.geminiSuccess ?? 0}
              <span style={{ fontSize: '0.75rem', color: '#dc2626', marginLeft: '6px' }}>
                ({usage.geminiErrors ?? 0} err)
              </span>
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>GROQ FALLBACKS</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0369a1' }}>
              {usage.groqSuccess ?? 0}
              <span style={{ fontSize: '0.75rem', color: '#dc2626', marginLeft: '6px' }}>
                ({usage.groqErrors ?? 0} err)
              </span>
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>KB EXTRACTIVE</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#b45309' }}>{usage.fallbackExtractive ?? 0}</div>
          </div>
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>CHAT SESSIONS</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
              {aiStatus?.sessionStats?.totalSessions ?? 0}
            </div>
          </div>
        </div>

        {usage.lastErrorMessage && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              borderRadius: '8px',
              fontSize: '0.84rem',
              color: '#9a3412',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Sparkles size={15} />
            <span>
              <strong>Last Provider Note:</strong> {usage.lastErrorMessage}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatbotAdminTab;

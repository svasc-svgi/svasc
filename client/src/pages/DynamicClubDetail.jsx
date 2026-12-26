import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { CellPage } from '@/components/site/CellPage';
import { getActivityById, getActivities } from '@/services/activityService';
import { pages as staticPages } from '@/data/site';
import defaultHeroImg from '@/assets/DJI_0595.JPG';

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
const cleanCommaBeforeAnd = (str) => (typeof str === 'string' ? str.replace(/,\s+and\b/gi, ' and') : str);

const resolveAssetUrl = (imgSrc) => {
  if (!imgSrc || typeof imgSrc !== 'string') return '';
  const trimmed = imgSrc.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    return `${BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const sanitizeRichHtml = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const cleaned = trimmed
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
  if (!/<[a-z][\s\S]*>/i.test(cleaned)) {
    return cleaned
      .split(/\n{2,}/)
      .map((para) => `<p style="margin:0 0 14px;text-align:justify;">${para.trim().replace(/\n/g, '<br/>')}</p>`)
      .join('');
  }
  return cleaned;
};

export default function DynamicClubDetail() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1' || searchParams.get('preview') === 'true';
  const cleanSlug = (slug || '').toLowerCase().trim().replace(/^\//, '');
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchClubDetail = async () => {
      if (!cleanSlug) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        if (isMounted) setLoading(true);

        // 1. Fetch freshly from Backend API
        let apiData = null;
        let matchedCard = null;

        try {
          const res = await getActivityById(cleanSlug, { preview: isPreview });
          if (res?.success && res?.data) {
            apiData = res.data;
            matchedCard = res.data.matchedCard || null;
          }
        } catch (e) {
          // Fall through to query all activities (non-preview only)
        }

        // If not found directly, fetch all activities and search across categories and cards
        if (!isPreview && (!apiData || (!matchedCard && !apiData.category))) {
          try {
            const allRes = await getActivities();
            const allCategories = allRes?.data || (Array.isArray(allRes) ? allRes : []);
            const normSlug = cleanSlug.replace(/[^a-z0-9]+/g, '-');
            const cleanWords = cleanSlug.replace(/[^a-z0-9]+/g, ' ').trim();

            for (const cat of allCategories) {
              const card = (cat.cards || []).find(c => {
                const cardSlug = (c.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const cardWords = (c.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                const linkSlug = (c.link || '').toLowerCase().replace(/^\//, '').replace(/[^a-z0-9]+/g, '-');
                return cardSlug === normSlug ||
                  linkSlug === normSlug ||
                  (cleanWords.length > 3 && cardWords.includes(cleanWords)) ||
                  (cardWords.length > 3 && cleanWords.includes(cardWords));
              });

              if (card) {
                apiData = cat;
                matchedCard = card;
                break;
              }
            }

            if (!apiData) {
              // Check category match
              const catMatch = allCategories.find(cat => {
                const catSlug = (cat.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const catWords = (cat.category || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                return catSlug === normSlug || catWords === cleanWords || catWords.includes(cleanWords);
              });
              if (catMatch) {
                apiData = catMatch;
              }
            }
          } catch (e) {
            console.error("Error searching all activities:", e);
          }
        }

        // Process data from API
        if (apiData) {
          const normSlug = cleanSlug.replace(/[^a-z0-9]+/g, '-');
          const cleanWords = cleanSlug.replace(/[^a-z0-9]+/g, ' ').trim();

          // Slug → image for Vision prose block (images served from /public)
          const VISION_IMAGES = {
            'placement-training-cell': '/tra.jpg',
            'placement-and-training-cell': '/tra.jpg',
            'internal-grievances-committee': '/int.jpeg',
            'grievance-redressal-committee': '/int.jpeg',
          };

          if (!matchedCard && apiData.cards && apiData.cards.length > 0) {
            matchedCard = apiData.cards.find(c => {
              const cardSlug = (c.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
              const cardWords = (c.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
              const linkSlug = (c.link || '').toLowerCase().replace(/^\//, '').replace(/[^a-z0-9]+/g, '-');
              return cardSlug === normSlug ||
                linkSlug === normSlug ||
                (cleanWords.length > 3 && cardWords.includes(cleanWords)) ||
                (cardWords.length > 3 && cleanWords.includes(cardWords));
            });
          }

          if (matchedCard) {
            const blocks = [];

            if (matchedCard.vision) {
              blocks.push({
                kind: 'prose',
                title: 'Vision',
                image: VISION_IMAGES?.[normSlug] || undefined,
                body: matchedCard.vision.split('\n').filter(Boolean)
              });
            }

            if (matchedCard.mission) {
              blocks.push({
                kind: 'list',
                title: 'Mission',
                items: matchedCard.mission.split('\n').filter(Boolean)
              });
            }

            if (matchedCard.objectives) {
              const objs = Array.isArray(matchedCard.objectives)
                ? matchedCard.objectives
                : matchedCard.objectives.split('\n').filter(Boolean);
              if (objs.length > 0) {
                blocks.push({
                  kind: 'numbered',
                  title: 'Objectives',
                  items: objs
                });
              }
            }

            const isIqac = normSlug === 'iqac' || normSlug === 'internal-quality-assurance-cell';
            const isFineArts = normSlug === 'fine-arts-club' || /fine\s*arts/i.test(matchedCard.title || '');
            const isMediaCell = normSlug === 'media-cell' || normSlug === 'social-media-media-cell' || /media\s*cell|social\s*media/i.test(matchedCard.title || '');
            const isIiedc = normSlug === 'innovation-entrepreneurship' || normSlug === 'iiedc' || /innovation.*entrepreneur/i.test(matchedCard.title || '');
            const isEcoClub = normSlug === 'eco-club' || /^eco\s*club$/i.test((matchedCard.title || '').trim());

            const staticMatchSlug = isIqac
              ? '/iqac'
              : isFineArts
                ? '/fine-arts-club'
                : isMediaCell
                  ? '/media-cell'
                  : isIiedc
                    ? '/innovation-entrepreneurship'
                    : isEcoClub
                      ? '/eco-club'
                      : `/${normSlug}`;
            const staticPage = (staticPages || []).find(
              (p) => (p.slug || '').toLowerCase() === staticMatchSlug
            );

            // Replace vision/mission/objectives with complete versions if DB has sparse/empty data
            if (isFineArts || isMediaCell || isIiedc || isIqac) {
              const staticVisionBlock = staticPage?.blocks?.find((b) => b.kind === 'prose' && /vision/i.test(b.title || ''));
              const staticMissionBlock = staticPage?.blocks?.find((b) => (b.kind === 'list' || b.kind === 'numbered') && /mission/i.test(b.title || ''));
              const staticObjBlock = staticPage?.blocks?.find((b) => (b.kind === 'numbered' || b.kind === 'list') && /objective/i.test(b.title || ''));

              const visionIdx = blocks.findIndex((b) => b.kind === 'prose' && /vision/i.test(b.title || ''));
              if (visionIdx === -1 && staticVisionBlock) blocks.push(staticVisionBlock);

              const missionIdx = blocks.findIndex((b) => b.kind === 'list' && /mission/i.test(b.title || ''));
              if (staticMissionBlock) {
                const existingMissionLen = missionIdx >= 0 ? (blocks[missionIdx].items || []).length : 0;
                if (existingMissionLen < (staticMissionBlock.items || []).length) {
                  if (missionIdx >= 0) blocks[missionIdx] = staticMissionBlock;
                  else blocks.push(staticMissionBlock);
                }
              }

              const objIdx = blocks.findIndex((b) => b.kind === 'numbered' && /objective/i.test(b.title || ''));
              if (staticObjBlock) {
                const existingObjLen = objIdx >= 0 ? (blocks[objIdx].items || []).length : 0;
                if (existingObjLen < (staticObjBlock.items || []).length) {
                  if (objIdx >= 0) blocks[objIdx] = staticObjBlock;
                  else blocks.push(staticObjBlock);
                }
              }
            }

            if (matchedCard.roles && matchedCard.roles.length > 0) {
              const hasBlankRoles = matchedCard.roles.some((r) => !(r.responsibility || '').trim());
              const staticRolesBlock = staticPage?.blocks?.find((b) => b.kind === 'cards' && /role|responsibilit/i.test(b.title || ''));
              if (hasBlankRoles && staticRolesBlock) {
                blocks.push(staticRolesBlock);
              } else {
                blocks.push({
                  kind: 'cards',
                  title: 'Roles & Responsibilities',
                  items: matchedCard.roles.map(r => ({
                    title: r.role || 'Role',
                    body: r.responsibility || ''
                  }))
                });
              }
            } else if (isMediaCell || isIqac || isFineArts || isIiedc) {
              const staticRolesBlock = staticPage?.blocks?.find((b) => b.kind === 'cards' && /role|responsibilit/i.test(b.title || ''));
              if (staticRolesBlock) blocks.push(staticRolesBlock);
            }

            // Extra structured sections (e.g. Media Cell coordinator role, outcomes, resolution, conditions; IIEDC plan)
            if (Array.isArray(matchedCard.extraSections) && matchedCard.extraSections.length > 0) {
              matchedCard.extraSections.forEach((sec) => {
                if (!sec) return;
                if (sec.kind === 'prose' && Array.isArray(sec.body) && sec.body.length > 0) {
                  blocks.push({ kind: 'prose', title: sec.title || '', body: sec.body });
                } else if ((sec.kind === 'list' || sec.kind === 'numbered' || sec.kind === 'cards') && Array.isArray(sec.items) && sec.items.length > 0) {
                  blocks.push({ kind: sec.kind, title: sec.title || '', items: sec.items });
                }
              });
            } else if ((isMediaCell || isIiedc) && Array.isArray(staticPage?.blocks)) {
              staticPage.blocks.forEach((sb) => {
                if (sb.kind === 'prose' && /role of the social media|academic year 2026|resolution/i.test(sb.title || '')) {
                  blocks.push(sb);
                } else if (sb.kind === 'list' && /expected outcomes|conditions/i.test(sb.title || '')) {
                  blocks.push(sb);
                }
              });
            }

            // Members
            let membersList = [];
            if (matchedCard.members && matchedCard.members.length > 0) {
              membersList = matchedCard.members
                .filter((m) => (m.name || '').trim().length > 0)
                .map(m => ({
                  name: m.name,
                  role: m.designation,
                  category: m.category || '',
                  email: m.email || '',
                  phone: m.phone || ''
                }));
            } else if (matchedCard.coordinator || matchedCard.memberList) {
              if (matchedCard.coordinator) {
                membersList.push({
                  name: matchedCard.coordinator,
                  role: 'Coordinator',
                  email: '',
                  phone: ''
                });
              }
              if (matchedCard.memberList) {
                matchedCard.memberList.split('\n').map(l => l.trim()).filter(Boolean).forEach(mLine => {
                  const cleanName = mLine.replace(/^\d+[\.\)]\s*/, '');
                  membersList.push({
                    name: cleanName,
                    role: 'Member',
                    email: '',
                    phone: ''
                  });
                });
              }
            }

            const hasLegacyIqac = isIqac && membersList.some((m) => /^Criteria\s+[IVX]+\s+Manager$/i.test((m.role || '').trim()));
            const iqacFallbackBlock = isIqac
              ? staticPages.find((p) => p.slug === '/iqac')?.blocks?.find((b) => b.kind === 'members')
              : null;
            const staticMembersBlock = staticPage?.blocks?.find((b) => b.kind === 'members');

            let resolvedMembers = hasLegacyIqac && iqacFallbackBlock ? iqacFallbackBlock.items : membersList;
            if ((isFineArts || isIiedc) && staticMembersBlock && resolvedMembers.length < (staticMembersBlock.items || []).length) {
              resolvedMembers = staticMembersBlock.items;
            }
            const membersSubtitle =
              matchedCard.membersSubtitle ||
              (isIqac ? 'IQAC reconstituted with effect from 04.06.2026.' : (staticMembersBlock?.subtitle || ''));

            if (resolvedMembers.length > 0) {
              blocks.push({
                kind: 'members',
                title: hasLegacyIqac
                  ? (iqacFallbackBlock?.title || 'IQAC Committee Members')
                  : (matchedCard.membersTitle || staticMembersBlock?.title || (isIqac ? 'IQAC Committee Members' : 'Committee Members & Coordinators')),
                subtitle: membersSubtitle,
                items: resolvedMembers
              });
            }

            // Activity Gallery (e.g. Eco Club 2026–2027 photographs & descriptions)
            if (Array.isArray(matchedCard.gallery) && matchedCard.gallery.length > 0) {
              blocks.push({
                kind: 'gallery',
                title: matchedCard.galleryTitle || 'Activities Gallery',
                subtitle: matchedCard.gallerySubtitle || '',
                items: matchedCard.gallery,
              });
            } else if (isEcoClub) {
              const staticGallery = staticPage?.blocks?.find((b) => b.kind === 'gallery');
              if (staticGallery) blocks.push(staticGallery);
            }

            const CLUB_INTROS = {
              'voter-literacy-club': 'Transforming every eligible citizen into an informed, ethical and empowered voter — because democracy is only as strong as its most engaged participant.',
              'nss': 'Forging youth into agents of change — guided by the timeless motto ‘Not Me But You’ — to serve society with dedication, empathy and purpose.',
              'national-service-scheme': 'Forging youth into agents of change — guided by the timeless motto ‘Not Me But You’ — to serve society with dedication, empathy and purpose.',
              'rotaract-club': 'Service Above Self — where student leaders transform compassion into action and local service into global impact.',
              'junior-jci-wing': 'Developing tomorrow’s ethical, visionary leaders through the proven JCI philosophy of active citizenship, community service and lifelong personal growth.',
              'fine-arts-club': 'Nurturing student creativity, artistic expression, cultural traditions and stage confidence through diverse cultural events.',
              'consumer-protection-club': 'Educating consumers on statutory rights, fair-trade standards, ethical purchasing and legal redressal pathways.',
              'red-ribbon-club': 'Harnessing the potential of youth in health promotion, HIV/AIDS awareness, voluntary blood donation and compassionate community care.',
              'literary-club': 'Fostering linguistic flair, public speaking, debating excellence and creative literary pursuits among students.',
              'eco-club': 'Instilling environmental stewardship, campus sustainability, bio-diversity conservation and climate responsibility.',
              'anti-drug-club': 'Building an informed, healthy and substance-free campus through proactive youth awareness, peer education and wellness counseling.',
              'research-development-cell': 'Cultivating a thriving ecosystem of innovation, interdisciplinary inquiry and transformative research that connects academic knowledge to national development.',
              'innovation-entrepreneurship': 'Transforming student ideas into sustainable ventures through incubation mentorship, intellectual property support and startup funding guidance.',
              'iiedc': 'Transforming student ideas into sustainable ventures through incubation mentorship, intellectual property support and startup funding guidance.',
              'institution-innovation-entrepreneurial-development-cell': 'Transforming student ideas into sustainable ventures through incubation mentorship, intellectual property support and startup funding guidance.',
              'placement-training-cell': 'Empowering students with industry-aligned competencies, corporate mentorship, professional grooming and premier placement opportunities.',
              'placement-and-training-cell': 'Empowering students with industry-aligned competencies, corporate mentorship, professional grooming and premier placement opportunities.',
              'exam-cell': 'Administering transparent, rigorous and seamless continuous assessments, university examinations and academic evaluation.',
              'women-empowerment-cell': 'Championing gender equity, self-reliance, leadership, campus safety and holistic empowerment for women students and faculty.',
              'media-cell': 'Amplifying campus milestones, academic achievements, student life and institutional storytelling across modern media platforms.',
              'social-media-media-cell': 'Amplifying campus milestones, academic achievements, student life and institutional storytelling across modern media platforms.',
              'iqac': 'Spearheading continuous quality benchmarks, academic innovations, NAAC excellence and holistic institutional governance.',
              'internal-quality-assurance-cell': 'Spearheading continuous quality benchmarks, academic innovations, NAAC excellence and holistic institutional governance.',
              'internal-grievances-committee': 'Providing prompt, transparent and fair dispute redressal mechanisms to ensure harmonious campus relations.',
              'grievance-redressal-committee': 'Providing prompt, transparent and fair dispute redressal mechanisms to ensure harmonious campus relations.',
              'anti-ragging-cell': 'Upholding strict zero-tolerance protocols, respectful student fellowship and a secure, supportive campus atmosphere.',
              'anti-ragging-cell-committee': 'Upholding strict zero-tolerance protocols, respectful student fellowship and a secure, supportive campus atmosphere.',
              'swayam-nptel': 'Bridging the digital education frontier — empowering SVASC students and faculty with world-class online certifications that redefine career trajectories.',
              'youth-red-cross': 'Instilling emergency preparedness, humanitarian relief, voluntary blood donation and health awareness in youth.',
              'physical-education': 'Championing fitness, disciplined sportsmanship, athletic excellence and competitive university championship honors.',
              'department-of-physical-education': 'Championing fitness, disciplined sportsmanship, athletic excellence and competitive university championship honors.'
            };

            const cleanIntro = (card) => {
              if (card.shortDescription && typeof card.shortDescription === 'string' && card.shortDescription.trim()) {
                return cleanCommaBeforeAnd(card.shortDescription.trim());
              }
              if (card.intro && typeof card.intro === 'string' && card.intro.trim()) {
                return cleanCommaBeforeAnd(card.intro.trim());
              }
              const normSlugLocal = cleanSlug.replace(/[^a-z0-9]+/g, '-');
              const titleSlug = (card.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
              if (CLUB_INTROS[normSlugLocal]) return cleanCommaBeforeAnd(CLUB_INTROS[normSlugLocal]);
              if (CLUB_INTROS[titleSlug]) return cleanCommaBeforeAnd(CLUB_INTROS[titleSlug]);

              const candidate = (card.rawDescription || card.description || '').trim();
              if (candidate) {
                const lower = candidate.toLowerCase();
                const isCombinedPayload = candidate.includes('<h3') ||
                  candidate.includes('modalDescContent') ||
                  candidate.includes('table-wrapper') ||
                  lower.includes('vision') ||
                  lower.includes('responsibilit');
                if (!isCombinedPayload) {
                  const stripped = candidate.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                  if (stripped && stripped.length < 350) return cleanCommaBeforeAnd(stripped);
                }
              }

              return `Explore the initiatives, objectives and activities of the ${card.title} at SVASC.`;
            };

            const fullDescSource =
              (matchedCard.fullDescription && matchedCard.fullDescription.trim())
                ? matchedCard.fullDescription
                : (matchedCard.mode === 'html' && matchedCard.description ? matchedCard.description : '');

            const cardImgUrl = resolveAssetUrl(matchedCard.image) || resolveAssetUrl(apiData.bannerImage) || defaultHeroImg;
            const formatted = {
              slug: `/${cleanSlug}`,
              nav: matchedCard.title,
              title: matchedCard.title,
              hero: matchedCard.title,
              intro: cleanIntro(matchedCard),
              motto: matchedCard.motto || 'Empowering Students Through Holistic Co-Curricular Learning',
              image: cardImgUrl,
              customImage: cardImgUrl,
              isDraftPreview: isPreview && matchedCard.isPublished === false,
              fullDescriptionHtml: sanitizeRichHtml(fullDescSource),
              links: Array.isArray(matchedCard.links) ? matchedCard.links.filter((l) => l && l.url) : [],
              contact: {
                email: matchedCard.contactEmail || '',
                phone: matchedCard.contactPhone || '',
                websiteUrl: matchedCard.websiteUrl || '',
              },
              blocks: blocks
            };

            if (isMounted) setPageData(formatted);
            return;
          }

          // If the slug matched the overall category
          if (apiData.category) {
            const blocks = [];

            if (apiData.vision) {
              blocks.push({
                kind: 'prose',
                title: 'Vision',
                image: VISION_IMAGES?.[normSlug] || undefined,
                body: apiData.vision.split('\n').filter(Boolean)
              });
            }

            if (apiData.mission) {
              blocks.push({
                kind: 'list',
                title: 'Mission',
                items: apiData.mission.split('\n').filter(Boolean)
              });
            }

            if (apiData.objectives) {
              const objs = Array.isArray(apiData.objectives)
                ? apiData.objectives
                : apiData.objectives.split('\n').filter(Boolean);
              if (objs.length > 0) {
                blocks.push({
                  kind: 'numbered',
                  title: 'Objectives',
                  items: objs
                });
              }
            }

            const cleanCatIntro = (cat) => {
              if (cat.intro && typeof cat.intro === 'string' && cat.intro.trim()) return cleanCommaBeforeAnd(cat.intro.trim());
              if (cat.description && typeof cat.description === 'string') {
                const candidate = cat.description.trim();
                const lower = candidate.toLowerCase();
                if (!candidate.includes('<h3') && !candidate.includes('activitySection') && !lower.includes('vision') && !lower.includes('mission')) {
                  const stripped = candidate.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                  if (stripped && stripped.length < 350) return cleanCommaBeforeAnd(stripped);
                }
              }
              return `Discover all activities, cells and clubs under ${cat.category} at SVASC.`;
            };

            const catBannerUrl = resolveAssetUrl(apiData.bannerImage) || defaultHeroImg;
            const formatted = {
              slug: `/${cleanSlug}`,
              nav: apiData.category,
              title: apiData.category,
              hero: apiData.category,
              intro: cleanCatIntro(apiData),
              motto: apiData.clubsSummary && !apiData.clubsSummary.includes('<') ? apiData.clubsSummary.split('\n')[0] : 'Excellence in Action · SVASC',
              image: catBannerUrl,
              customImage: catBannerUrl,
              isDraftPreview: isPreview && apiData.isPublished === false,
              blocks: blocks
            };

            if (isMounted) {
              setPageData(formatted);
            }
            return;
          }
        }

        // Fallback to static bundled data if API has no record (never for draft preview)
        try { localStorage.removeItem(`svasc_cached_club_${cleanSlug}`); } catch {}
        const staticFallback = isPreview
          ? null
          : (staticPages || []).find((p) => (p.slug || '').toLowerCase().replace(/^\//, '') === cleanSlug);
        if (isMounted) setPageData(staticFallback || null);
      } catch (error) {
        console.error('Error fetching activity details from API:', error);
        const staticFallback = isPreview
          ? null
          : (staticPages || []).find((p) => (p.slug || '').toLowerCase().replace(/^\//, '') === cleanSlug);
        if (isMounted) setPageData(staticFallback || null);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchClubDetail();
    return () => { isMounted = false; };
  }, [cleanSlug, isPreview]);

  if (loading && !pageData) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#021f4b' }}>
        <p style={{ fontWeight: 600 }}>Loading Activity...</p>
      </div>
    );
  }

  if (!pageData) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '40px 20px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#021f4b', marginBottom: '12px' }}>Activity Not Found</h2>
        <p style={{ color: '#64748b', marginBottom: '24px' }}>The requested activity or club could not be loaded from the server.</p>
        <Link to="/activities" style={{ background: '#021f4b', color: '#fff', padding: '10px 24px', borderRadius: '6px', textDecoration: 'none', fontWeight: 600 }}>
          Back to Activities
        </Link>
      </div>
    );
  }

  return <CellPage page={pageData} />;
}

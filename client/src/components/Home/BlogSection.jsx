import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCoverflow, Pagination, Autoplay } from 'swiper/modules';
import { getHomeBlogs } from '../../services/homeService';
import { getBlogs } from '../../services/blogService';
import { extractBlogDateFields, sortByPublicationDateDesc } from '../../utils/dateUtils';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/pagination';

import './BlogSection.css';

const BASE_URL = import.meta.env.VITE_BASE_URL || 'http://localhost:5000';

const resolveImageUrl = (img) => {
    if (!img) return 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800';
    if (img.startsWith('http') || img.startsWith('/') || img.startsWith('data:')) return img;
    const cleanImg = img.replace(/^\/+/, '');
    return `${BASE_URL}/${cleanImg}`;
};

const cleanCommaBeforeAnd = (str) => (typeof str === 'string' ? str.replace(/,\s+and\b/gi, ' and') : str);

const CACHE_KEY = 'svasc_cached_home_blogs_v3';

const fallbackBlogs = [
    {
        _id: 'fallback-academic-events',
        date: '24 May, 2026',
        day: 24,
        month: 'May',
        year: 2026,
        title: 'Academic Events',
        description: 'Scholarly activities, guest lectures, seminars, research findings and departmental workshops empowering student intellect.',
        image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800'
    },
    {
        _id: 'fallback-cultural-activities',
        date: '23 May, 2026',
        day: 23,
        month: 'May',
        year: 2026,
        title: 'Cultural Activities & Arts',
        description: 'Celebrating diversity, creativity and artistic expression through annual festival recaps, music, dance and cultural shows.',
        image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800'
    },
    {
        _id: 'fallback-innovation-tech',
        date: '22 May, 2026',
        day: 22,
        month: 'May',
        year: 2026,
        title: 'Innovation in Education and Tech',
        description: 'Hands-on project showcases, hackathons, coding contests, tech fests, startup journeys and emerging AI technologies.',
        image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800'
    },
    {
        _id: 'fallback-student-achievements',
        date: '21 May, 2026',
        day: 21,
        month: 'May',
        year: 2026,
        title: 'Student Achievements & Activities',
        description: 'Celebrating students excelling in university rank honors, sports championships, national research and community service.',
        image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800'
    },
    {
        _id: 'fallback-svasc-news',
        date: '20 May, 2026',
        day: 20,
        month: 'May',
        year: 2026,
        title: 'SVASC News & Announcements',
        description: 'Official announcements, accreditation milestones, academic calendar updates and institutional progress across SVASC.',
        image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800'
    }
];

const BlogSection = () => {
    const [blogs, setBlogs] = useState(() => {
        try {
            // Clear legacy v1 cache that stored polluted "10 Nov" dates derived from createdAt
            localStorage.removeItem('svasc_cached_home_blogs');
            localStorage.removeItem('svasc_cached_home_blogs_v2');
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return sortByPublicationDateDesc(
                        parsed.map(b => ({ ...b, description: cleanCommaBeforeAnd(b.description) }))
                    );
                }
            }
        } catch (e) {
            // Fall back
        }
        return fallbackBlogs;
    });

    useEffect(() => {
        const fetchBlogs = async () => {
            try {
                const [mainRes, homeRes] = await Promise.allSettled([
                    getBlogs(),
                    getHomeBlogs()
                ]);

                const merged = [];
                const seenIds = new Set();
                const seenTitles = new Set();

                const pushItem = (item, source) => {
                    const title = (item.title || '').trim();
                    if (!title) return;
                    const idKey = item.sourceBlogId || item._id || item.ID;
                    const normTitle = title.toLowerCase();
                    if ((idKey && seenIds.has(String(idKey))) || seenTitles.has(normTitle)) return;

                    if (idKey) seenIds.add(String(idKey));
                    seenTitles.add(normTitle);

                    const rawImg = item.image || item.bannerImage || (item.cards && item.cards[0] ? item.cards[0].image : '') || '';
                    const imgUrl = resolveImageUrl(rawImg);
                    const plainDesc = cleanCommaBeforeAnd((item.description || item.copy || '')
                        .replace(/<[^>]+>/g, ' ')
                        .replace(/\s+/g, ' ')
                        .trim())
                        .slice(0, 140);

                    // Strictly use actual publication date (`publishedDate`/`publishedAt`/`date`), never `createdAt` or `Date.now()`.
                    const dateInfo = extractBlogDateFields(
                        source === 'main'
                            ? { date: item.date, publishedDate: item.publishedDate || item.publishedAt }
                            : { date: item.date, publishedDate: item.publishedDate || item.publishedAt, day: item.day, month: item.month, year: item.year }
                    );

                    merged.push({
                        _id: item._id || item.ID || normTitle,
                        date: dateInfo.dateDisplay || '',
                        publishedDate: dateInfo.dateDisplay || '',
                        day: dateInfo.day,
                        month: dateInfo.month,
                        year: dateInfo.year,
                        sortKey: dateInfo.sortKey,
                        order: item.order,
                        title,
                        description: plainDesc || 'Discover insightful articles and updates from SVASC.',
                        image: imgUrl
                    });
                };

                // 1. Authoritative main Blogs collection first
                if (mainRes.status === 'fulfilled') {
                    const list = mainRes.value?.data ?? (Array.isArray(mainRes.value) ? mainRes.value : []);
                    list.forEach(item => pushItem(item, 'main'));
                }

                // 2. Standalone HomeBlog entries not already present in main Blogs
                if (homeRes.status === 'fulfilled') {
                    const list = homeRes.value?.data ?? (Array.isArray(homeRes.value) ? homeRes.value : []);
                    list.forEach(item => pushItem(item, 'home'));
                }

                if (merged.length > 0) {
                    const sorted = sortByPublicationDateDesc(merged);
                    setBlogs(sorted);
                    try {
                        localStorage.setItem(CACHE_KEY, JSON.stringify(sorted));
                    } catch (e) { }
                }
            } catch (error) {
                console.error('Error fetching blogs for home section:', error);
            }
        };
        fetchBlogs();
    }, []);

    return (
        <section className="blog-section-wrapper">
            {/* Decorative Background */}
            <div className="blog-background">
                <img src="https://images.pexels.com/photos/267885/pexels-photo-267885.jpeg?auto=compress&cs=tinysrgb&w=900" alt="Background Texture" loading="lazy" decoding="async" />
            </div>

            <div className="blog-content-container">
                {/* Header */}
                <div className="blog-header">
                    <h2>
                        SVASC <br />
                        <span>Insightful Blogs</span>
                    </h2>
                    <Link to="/blogs">View All Stories</Link>
                </div>

                {/* Slider */}
                <div className="news-slider">
                    <Swiper
                        key={`home-blogs-${blogs.length}-${blogs[0]?._id || ''}-${blogs[0]?.publishedDate || ''}-${blogs[1]?.publishedDate || ''}`}
                        modules={[EffectCoverflow, Pagination, Autoplay]}
                        effect={'coverflow'}
                        grabCursor={true}
                        centeredSlides={true}
                        slidesPerView={'auto'}
                        loop={blogs.length > 2}
                        loopedSlides={blogs.length}
                        speed={800}
                        autoplay={{
                            delay: 3000,
                            disableOnInteraction: false,
                            pauseOnMouseEnter: true,
                        }}
                        coverflowEffect={{
                            rotate: 0,
                            stretch: 0,
                            depth: 100,
                            modifier: 2.5,
                            slideShadows: false,
                        }}
                        pagination={{
                            el: '.news-slider__pagination',
                            clickable: true,
                            dynamicBullets: true,
                        }}
                        spaceBetween={30}
                        className="swiper-container"
                    >
                        {blogs.map((blog, idx) => (
                            <SwiperSlide key={blog._id || idx} className="news-slider__item">
                                <Link to="/blogs" className="news__item-link" style={{ textDecoration: 'none', display: 'block' }}>
                                    <div className="news__item">
                                        {blog.day && blog.month && (
                                            <div className="news-date" aria-label={blog.publishedDate || `${blog.day} ${blog.month}${blog.year ? ` ${blog.year}` : ''}`}>
                                                <span className="news-date__title">{blog.day}</span>
                                                <span className="news-date__month">{blog.month}{blog.year ? ` ${blog.year}` : ''}</span>
                                            </div>
                                        )}
                                        <div className="news__title">{blog.title}</div>
                                        <p className="news__txt">{blog.description}</p>
                                        <div className="news-readmore">
                                            Read More <span className="readmore-arrow">→</span>
                                        </div>
                                        <div className="news__img">
                                            <img src={blog.image} alt={blog.title} loading="lazy" decoding="async" />
                                        </div>
                                    </div>
                                </Link>
                            </SwiperSlide>
                        ))}
                    </Swiper>

                    <div className="news-slider__pagination"></div>
                </div>
            </div>
        </section>
    );
};

export default BlogSection;

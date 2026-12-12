import React from 'react';
import Leadership from './Leadership';
import styles from './Leadership.module.css';
import ceoImg from '../../assets/CEO IMAGE.jpg';
import svascVideo from '../../assets/svascved.mp4';
import Hero from '../Common/Hero';

const CEOMessage = () => {
    return (
        <>
            <Hero
                title="CEO's Message"
                description="Strategic vision, innovation and institutional excellence from Mr. G. Gowtham, Chief Executive Officer of SVGI."
                video={svascVideo}
            />
            <Leadership
                designation="Chief Executive Officer"
                name="Mr. G. GOWTHAM"
                qualification="Chief Executive Officer"
                image={ceoImg}
                imageStyle={{ transform: 'scale(1.08)', objectPosition: 'center center' }}
                quote="True institutional progress comes from uniting academic rigor with practical innovation—empowering every student to step into the future with competence, character and purpose."
            >
                <p className={styles.introText}>
                    <span className={styles.arrow}>»</span> At Shree Venkateshwara Arts and Science (Co-Education) College, our institutional mandate extends far beyond classroom instruction—we are committed to building an agile, future-focused academic ecosystem grounded in clarity of vision, strong governance and enduring values. Guided by our mission to make quality higher education accessible and meaningful, our leadership remains focused on continuous institutional growth that translates into measurable outcomes for every learner.
                </p>

                <p className={styles.descriptionText}>
                    As industries, technologies and career pathways evolve at an unprecedented pace, higher education must balance foundational scholarship with hands-on relevance. Across our undergraduate, postgraduate and research programmes, we are strengthening practical learning environments, modern laboratory infrastructure, industry-aligned skill training and technology-enabled pedagogy so students develop analytical competence alongside real-world readiness.
                </p>

                <p className={styles.descriptionText}>
                    Equally central to our strategic direction is cultivating a culture of inquiry, interdisciplinary research and ethical innovation. By nurturing entrepreneurial thinking, faculty mentorship and active industry-academia collaboration, we aim to bridge the gap between academic potential and rewarding career opportunities—supporting students from both rural and urban backgrounds to become confident professionals and conscientious leaders.
                </p>

                <p className={styles.descriptionText}>
                    Together with our management, dedicated faculty, alumni and institutional partners, we will continue investing in academic excellence, transparent administration and holistic campus development. Our pledge is to sustain an inspiring environment where curiosity thrives, talent is refined with discipline and every graduate emerges equipped to contribute purposefully to a rapidly changing world.
                </p>
            </Leadership>
        </>
    );
};

export default CEOMessage;

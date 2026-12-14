import React, { Suspense, useEffect, useRef, useState } from 'react';

/**
 * Mounts below-the-fold sections only as the visitor approaches them,
 * cutting initial DOM work, API fan-out, and off-screen image transfers
 * without changing visual layout when scrolled into view.
 */
const LazySection = ({ children, minHeight = 320, rootMargin = '650px 0px' }) => {
    const containerRef = useRef(null);
    const [shouldMount, setShouldMount] = useState(false);

    useEffect(() => {
        if (shouldMount) return;

        const node = containerRef.current;
        if (!node || typeof IntersectionObserver === 'undefined') {
            setShouldMount(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setShouldMount(true);
                    observer.disconnect();
                }
            },
            { rootMargin }
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, [shouldMount, rootMargin]);

    const placeholder = <div style={{ minHeight: `${minHeight}px`, width: '100%' }} aria-hidden="true" />;

    return (
        <div ref={containerRef}>
            {shouldMount ? (
                <Suspense fallback={placeholder}>{children}</Suspense>
            ) : (
                placeholder
            )}
        </div>
    );
};

export default LazySection;

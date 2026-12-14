import React, { Suspense, useEffect, useRef, useState } from 'react';

/**
 * Mounts below-the-fold sections as the visitor approaches them, with an idle
 * hydration fallback so search engine crawlers without scroll events also
 * receive full rendered content and internal links.
 */
const LazySection = ({ children, minHeight = 320, rootMargin = '650px 0px' }) => {
    const containerRef = useRef(null);
    const [shouldMount, setShouldMount] = useState(false);

    useEffect(() => {
        if (shouldMount) return;

        const node = containerRef.current;
        let observer = null;

        if (node && typeof IntersectionObserver !== 'undefined') {
            observer = new IntersectionObserver(
                (entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) {
                        setShouldMount(true);
                        observer?.disconnect();
                    }
                },
                { rootMargin }
            );
            observer.observe(node);
        } else {
            setShouldMount(true);
        }

        // Idle fallback ensures full DOM visibility for search crawlers
        let idleId = null;
        let timeoutId = null;
        if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
            idleId = window.requestIdleCallback(() => setShouldMount(true), { timeout: 2200 });
        } else {
            timeoutId = setTimeout(() => setShouldMount(true), 2200);
        }

        return () => {
            observer?.disconnect();
            if (idleId !== null && typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function') {
                window.cancelIdleCallback(idleId);
            }
            if (timeoutId !== null) clearTimeout(timeoutId);
        };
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

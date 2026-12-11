'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LazySectionProps {
  children: React.ReactNode;
  /** CSS min-height placeholder before the segment mounts to prevent layout shift */
  minHeight?: string;
  /** IntersectionObserver rootMargin to pre-load slightly before entering viewport */
  rootMargin?: string;
  className?: string;
  id?: string;
}

/**
 * Segment-wise viewport loader: defers mounting heavy below-the-fold sections
 * until the user scrolls near them, reducing initial JS hydration and GPU load.
 */
export default function LazySection({
  children,
  minHeight = '400px',
  rootMargin = '450px 0px',
  className = '',
  id,
}: LazySectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (shouldRender) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender, rootMargin]);

  return (
    <div
      ref={ref}
      id={id}
      className={className}
      style={{
        minHeight: shouldRender ? undefined : minHeight,
        contentVisibility: 'auto',
        containIntrinsicSize: `auto ${minHeight}`,
      }}
    >
      {shouldRender ? children : null}
    </div>
  );
}

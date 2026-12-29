'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/* Starts the walk once the street is on screen. On phones it is below the form, so on load would be too early. */
export default function WalkIn({ className, walkingClassName, children }: { className: string; walkingClassName: string; children: ReactNode }) {
  const street = useRef<HTMLDivElement>(null);
  const [walking, setWalking] = useState(false);

  useEffect(() => {
    if (!street.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setWalking(true);
      observer.disconnect();
    }, { threshold: 0.4 });
    observer.observe(street.current);
    return () => observer.disconnect();
  }, []);

  return <div ref={street} className={walking ? `${className} ${walkingClassName}` : className}>{children}</div>;
}

import React, { useEffect, useState } from 'react';
import { resolveMediaRef, sanitizeImageRef } from '../utils/media';

interface ResolvedImageProps {
  srcRef?: string;
  fallback?: string;
  alt: string;
  className?: string;
}

export const ResolvedImage: React.FC<ResolvedImageProps> = ({
  srcRef,
  fallback,
  alt,
  className,
}) => {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => {
    const safe = sanitizeImageRef(srcRef);
    if (!safe) return fallback || null;
    if (safe.startsWith('media:')) return fallback || null;
    return safe;
  });

  useEffect(() => {
    let active = true;
    const safe = sanitizeImageRef(srcRef);
    if (!safe) {
      setResolvedUrl(fallback || null);
      return;
    }
    if (!safe.startsWith('media:')) {
      setResolvedUrl(safe);
      return;
    }
    void resolveMediaRef(safe).then((url) => {
      if (!active) return;
      setResolvedUrl(url || fallback || null);
    });
    return () => {
      active = false;
    };
  }, [srcRef, fallback]);

  if (!resolvedUrl) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-amber-900/30 to-zinc-900 flex items-center justify-center p-4 text-center text-white text-sm font-semibold">
        {alt}
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (fallback && resolvedUrl !== fallback) {
          setResolvedUrl(fallback);
        }
      }}
      className={className}
    />
  );
};

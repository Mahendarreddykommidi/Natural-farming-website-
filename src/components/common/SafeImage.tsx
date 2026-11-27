import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import { cn } from '../../utils/cn';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  className,
  fallbackLabel,
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-[#F2EFE2] to-[#E6E0CE] text-[#245C3A]/70 p-4 text-center',
          className
        )}
      >
        <Sprout className="w-8 h-8 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-[#252A24]/70 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

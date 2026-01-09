import Image from 'next/image';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  variant?: 'icon' | 'wordmark' | 'full';
  width?: number;
  height?: number;
}

export function BrandLogo({ 
  className, 
  variant = 'full', 
  width, 
  height 
}: BrandLogoProps) {
  
  if (variant === 'icon') {
    return (
      <div className={cn("relative flex items-center justify-center", className)}>
        <Image 
          src="/assets/logo.png" 
          alt="Arkitex Logo" 
          width={width || 32} 
          height={height || 32}
          className="object-contain" // Icon only
        />
      </div>
    );
  }

  if (variant === 'wordmark') {
    return (
      <div className={cn("relative flex items-center justify-center", className)}>
         <Image 
          src="/assets/wordmark.png" 
          alt="Arkitex" 
          width={width || 120} 
          height={height || 40}
          className="object-contain"
          priority
        />
      </div>
    );
  }

  // Full variant (Icon + Text side by side could be constructed, 
  // or if 'logo.png' is just the icon and 'wordmark.png' is just text)
  // Assuming 'logo.png' is the icon marks, and 'wordmark.png' is the text.
  
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Image 
        src="/assets/logo.png" 
        alt="Arkitex Logo" 
        width={32} 
        height={32}
        className="object-contain"
      />
      <Image 
        src="/assets/wordmark.png" 
        alt="Arkitex" 
        width={100} 
        height={32}
        className="object-contain"
        priority
      />
    </div>
  );
}

export const QAZAQSHA_LOGO_PATH = '/assets/aistudio/IMG_8881_9f9f677e.PNG';

interface QazaqshaLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<QazaqshaLogoProps['size']>, string> = {
  xs: 'h-4 w-auto',
  sm: 'h-5 w-auto',
  md: 'h-7 w-auto',
  lg: 'h-9 w-auto',
};

export function QazaqshaLogo({
  size = 'md',
  variant = 'dark',
  alt = '',
  className = '',
}: QazaqshaLogoProps) {
  return (
    <img
      src={QAZAQSHA_LOGO_PATH}
      alt={alt}
      aria-hidden={alt === ''}
      className={`${SIZE_CLASSES[size]} object-contain shrink-0 select-none ${
        variant === 'light' ? 'brightness-0 invert' : ''
      } ${className}`.trim()}
    />
  );
}

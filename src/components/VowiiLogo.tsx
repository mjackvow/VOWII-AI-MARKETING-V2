import logo from '@/assets/images/vowii-white.jpg';

interface VowiiLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

const widths = { sm: 'w-16', md: 'w-24', lg: 'w-32', xl: 'w-48' };

export function VowiiLogo({ size = 'md', showText = true, className = '' }: VowiiLogoProps) {
  return <img src={logo} alt={showText ? 'VOWII AI Marketing' : ''} width={1424} height={736}
    className={`inline-block h-auto shrink-0 rounded-sm object-contain ${widths[size]} ${className}`} />;
}

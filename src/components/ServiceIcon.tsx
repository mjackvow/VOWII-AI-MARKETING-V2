import React from 'react';
import { 
  Globe, 
  Zap, 
  MapPin, 
  MessageSquareText, 
  Camera, 
  Bot, 
  Search, 
  Printer, 
  Sparkles,
  Layers,
  Boxes,
  Box,
  LucideProps
} from 'lucide-react';

interface ServiceIconProps extends React.SVGProps<SVGSVGElement> {
  name: string;
  className?: string;
}

export function ServiceIcon({ name, className = "w-5 h-5", ...props }: ServiceIconProps) {
  switch (name) {
    case 'Globe':
      return <Globe className={className} {...props} />;
    case 'Boxes':
      return <Boxes className={className} {...props} />;
    case 'Box':
      return <Box className={className} {...props} />;
    case 'Zap':
      return <Zap className={className} {...props} />;
    case 'MapPin':
      return <MapPin className={className} {...props} />;
    case 'MessageSquareText':
      return <MessageSquareText className={className} {...props} />;
    case 'Camera':
      return <Camera className={className} {...props} />;
    case 'Bot':
      return <Bot className={className} {...props} />;
    case 'Search':
      return <Search className={className} {...props} />;
    case 'Printer':
      return <Printer className={className} {...props} />;
    default:
      return <Sparkles className={className} {...props} />;
  }
}

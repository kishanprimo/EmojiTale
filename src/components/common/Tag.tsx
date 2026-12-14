interface TagsProps {
  text: string;
  color?: string; // Optional custom color class
  bgColor?: string; // Optional custom background color class
  className?: string; // Additional classes
  variant?: 'orange' | 'red' | 'blue' | 'emerald' | 'gray' | 'purple' | 'cyan' | 'green' | 'pink' ; // Predefined variants
}

// Bento theme: each variant keeps its meaning, mapped to a warm tone (classes in globals.css).
const variantStyles = {
  orange: 'et-tag apricot',
  red: 'et-tag coral',
  blue: 'et-tag mist',
  emerald: 'et-tag sun',
  gray: 'et-tag neutral',
  purple: 'et-tag plum',
  cyan: 'et-tag mist',
  green: 'et-tag sun',
  pink : 'et-tag rose'
};

export default function Tags({
  text,
  color,
  bgColor,
  className = '',
  variant,
}: TagsProps) {
  const baseStyles = 'whitespace-nowrap';
  
  let dynamicStyles = '';
  if (variant && variantStyles[variant]) {
    dynamicStyles = variantStyles[variant];
  } else if (color && bgColor) {
    dynamicStyles = `et-tag ${bgColor} ${color}`;
  } else {
    dynamicStyles = variantStyles.gray; // Default
  }

  return (
    <span className={`${baseStyles} ${dynamicStyles} ${className}`}>
      {text}
    </span>
  );
}

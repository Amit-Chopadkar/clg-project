import React, { CSSProperties, ReactNode, HTMLAttributes } from 'react';

type AnimationMode = 'auto-rotate' | 'rotate-on-hover' | 'stop-rotate-on-hover';

interface BorderRotateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className'> {
  children: ReactNode;
  className?: string;
  animationMode?: AnimationMode;
  animationSpeed?: number;
  gradientColors?: {
    primary: string;
    secondary: string;
    accent: string;
  };
  backgroundColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  style?: CSSProperties;
}

const defaultGradientColors = {
  primary: '#2a1a6e',
  secondary: '#6c63ff',
  accent: '#a855f7',
};

const BorderRotate: React.FC<BorderRotateProps> = ({
  children,
  className = '',
  animationMode = 'auto-rotate',
  animationSpeed = 5,
  gradientColors = defaultGradientColors,
  backgroundColor = 'rgba(10, 12, 28, 0.82)',
  borderWidth = 2,
  borderRadius = 16,
  style = {},
  ...props
}) => {
  const getAnimationClass = () => {
    switch (animationMode) {
      case 'auto-rotate':        return 'agb-auto';
      case 'rotate-on-hover':    return 'agb-hover';
      case 'stop-rotate-on-hover': return 'agb-stop-hover';
      default: return '';
    }
  };

  const combinedStyle: CSSProperties = {
    '--gradient-primary':   gradientColors.primary,
    '--gradient-secondary': gradientColors.secondary,
    '--gradient-accent':    gradientColors.accent,
    '--bg-color':           backgroundColor,
    '--border-width':       `${borderWidth}px`,
    '--border-radius':      `${borderRadius}px`,
    '--animation-duration': `${animationSpeed}s`,
    border:          `${borderWidth}px solid transparent`,
    borderRadius:    `${borderRadius}px`,
    backgroundImage: `
      linear-gradient(${backgroundColor}, ${backgroundColor}),
      conic-gradient(
        from var(--gradient-angle, 0deg),
        ${gradientColors.primary} 0%,
        ${gradientColors.secondary} 37%,
        ${gradientColors.accent}   50%,
        ${gradientColors.secondary} 63%,
        ${gradientColors.primary} 90%
      )
    `,
    backgroundClip:   'padding-box, border-box',
    backgroundOrigin: 'padding-box, border-box',
    position: 'relative',
    ...style,
  } as CSSProperties;

  return (
    <div
      className={`agb-component ${getAnimationClass()} ${className}`}
      style={combinedStyle}
      {...props}
    >
      {children}
    </div>
  );
};

export { BorderRotate };

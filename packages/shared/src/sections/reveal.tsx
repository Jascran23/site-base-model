import { Children, cloneElement, createContext, createElement, isValidElement, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';

export type RevealVariant = 'fade-up' | 'fade' | 'stagger';
type RevealContextValue = { enabled: boolean };
const RevealContext = createContext<RevealContextValue>({ enabled: false });
const useHydrationLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function RevealProvider({ children }: { children: ReactNode }) {
  return <RevealContext.Provider value={{ enabled: true }}>{children}</RevealContext.Provider>;
}

type RevealProps = {
  children: ReactNode;
  variant?: RevealVariant;
  as?: 'div' | 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'section' | 'article';
  id?: string;
  className?: string;
  threshold?: number;
  rootMargin?: string;
  style?: CSSProperties;
};

export function Reveal({ children, variant = 'fade-up', as = 'div', id, className, threshold = 0.16, rootMargin = '0px 0px -48px 0px', style }: RevealProps) {
  const { enabled } = useContext(RevealContext);
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<'idle' | 'hidden' | 'visible'>('idle');

  useHydrationLayoutEffect(() => {
    const node = ref.current;
    if (!enabled || !node || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setState('visible');
      return;
    }

    const bounds = node.getBoundingClientRect();
    if (bounds.top < window.innerHeight && bounds.bottom > 0) {
      setState('visible');
      return;
    }

    setState('hidden');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setState('visible');
      observer.unobserve(node);
    }, { threshold, rootMargin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, rootMargin, threshold]);

  const staggeredChildren = enabled && variant === 'stagger'
    ? Children.map(children, (child, index) => {
      if (!isValidElement(child)) return child;
      const element = child as ReactElement<Record<string, unknown>>;
      const childStyle = element.props.style as CSSProperties | undefined;
      return cloneElement(element, {
        'data-reveal-item': '',
        style: { ...childStyle, '--reveal-delay': `${Math.min(index, 12) * 80}ms` } as CSSProperties,
      });
    })
    : children;

  return createElement(as, {
    ref,
    className,
    id,
    style,
    'data-reveal': enabled ? variant : undefined,
    'data-reveal-state': enabled ? state : undefined,
  }, staggeredChildren);
}

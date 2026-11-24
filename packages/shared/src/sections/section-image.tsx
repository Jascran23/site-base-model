import type { ImgHTMLAttributes } from 'react';
import type { SectionMediaMeta } from './types.js';

type SectionImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'alt' | 'loading'> & {
  mediaId: number | null;
  mediaUrls?: Record<number, string>;
  mediaMeta?: Record<number, SectionMediaMeta>;
  alt?: string;
  loading?: 'eager' | 'lazy';
};

export function SectionImage({ mediaId, mediaUrls = {}, mediaMeta = {}, alt, loading = 'lazy', sizes = '100vw', ...imageProps }: SectionImageProps) {
  if (!mediaId) return null;
  const src = mediaUrls[mediaId];
  if (!src) return null;
  const meta = mediaMeta[mediaId];
  const srcSet = meta?.width && meta.thumbUrl ? `${meta.thumbUrl} 400w, ${src} ${meta.width}w` : undefined;
  return <img
    {...imageProps}
    src={src}
    srcSet={srcSet}
    sizes={srcSet ? sizes : undefined}
    width={meta?.width}
    height={meta?.height}
    alt={alt ?? meta?.alt ?? ''}
    loading={loading}
    decoding="async"
  />;
}

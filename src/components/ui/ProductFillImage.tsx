'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ImgHTMLAttributes,
  type SyntheticEvent,
} from 'react';

type Fit = 'cover' | 'contain';

export interface ProductFillImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'width' | 'height'> {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fit?: Fit;
  fill?: boolean;
  priority?: boolean;
  /**
   * 靠近视口再挂真实 src（比原生 lazy 更晚）。
   * 默认：非 priority 开启，减轻首页首屏与 LCP 带宽争抢。
   */
  deferUntilVisible?: boolean;
  /** 仅客户端 onError 后启用，避免 SSR/CSR src 不一致水合报错 */
  fallbackSrcs?: string[];
}

const FILL_STYLE: CSSProperties = {
  width: '100%',
  height: '100%',
  position: 'absolute',
  inset: 0,
};

/** 1×1 透明占位，避免无 src 裂图图标 */
const PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

/** 商品图统一出口 */
export function ProductFillImage({
  src,
  alt,
  width,
  height,
  fit = 'contain',
  fill = false,
  priority = false,
  deferUntilVisible,
  style,
  decoding,
  loading,
  fetchPriority,
  fallbackSrcs,
  onError,
  ...rest
}: ProductFillImageProps) {
  const defer = deferUntilVisible ?? !priority;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(!defer);
  const [srcIndex, setSrcIndex] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setSrcIndex(0);
  }, [src]);

  useEffect(() => {
    if (!defer) {
      setVisible(true);
      return;
    }
    setVisible(false);
    const el = imgRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      /** 稍提前加载，滚动时少空白；仍比整页一上来全下更省 */
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [defer, src]);

  const candidates =
    mounted && fallbackSrcs?.length ? [src, ...fallbackSrcs] : [src];
  const currentSrc = candidates[Math.min(srcIndex, candidates.length - 1)] ?? src;
  const activeSrc = visible ? currentSrc : PLACEHOLDER;

  const handleError = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      if (!visible || activeSrc === PLACEHOLDER) {
        onError?.(e);
        return;
      }
      if (!mounted) {
        onError?.(e);
        return;
      }
      if (srcIndex < candidates.length - 1) {
        setSrcIndex((i) => i + 1);
        return;
      }
      onError?.(e);
    },
    [visible, activeSrc, mounted, srcIndex, candidates.length, onError],
  );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={activeSrc}
      alt={alt}
      width={width}
      height={height}
      decoding={decoding ?? 'async'}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      fetchPriority={fetchPriority ?? (priority ? 'high' : 'low')}
      style={{
        objectFit: fit,
        ...(fill ? FILL_STYLE : { width: '100%', height: '100%' }),
        ...style,
      }}
      onError={handleError}
      suppressHydrationWarning
      {...rest}
    />
  );
}

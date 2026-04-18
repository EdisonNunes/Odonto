'use client';

import React from 'react';
import Image, { ImageProps } from 'next/image';
import Zoom from 'react-medium-image-zoom';

interface ZoomableImageProps extends ImageProps {
  containerClassName?: string;
}

export default function ZoomableImage({ containerClassName, alt, ...props }: ZoomableImageProps) {
  return (
    <div className={containerClassName}>
      <Zoom
        zoomMargin={40}
      >
        <Image alt={alt} {...props} />
      </Zoom>
    </div>
  );
}

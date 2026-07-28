import React, { useEffect, useState } from 'react';
import { Stage, Layer, Image as KonvaImage } from 'react-konva';

const MAX_PREVIEW_WIDTH = 500;
const MAX_PREVIEW_HEIGHT = 500;

// aspect ratio = width : height
interface OriginalImageProps {
    imageUrl: string;
    setAspectRatio: (ratio: number) => void;
    setWidth: (width: number) => void;
    setHeight: (height: number) => void;
}

export default function OriginalImage({ imageUrl, setAspectRatio, setWidth, setHeight }: OriginalImageProps) {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [previewSize, setPreviewSize] = useState({ width: MAX_PREVIEW_WIDTH, height: MAX_PREVIEW_HEIGHT });

    useEffect(() => {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.src = imageUrl;

        img.onload = () => {
            const ratio = img.width / img.height;
            const scale = Math.min(MAX_PREVIEW_WIDTH / img.width, MAX_PREVIEW_HEIGHT / img.height);

            setImage(img);
            setPreviewSize({ width: img.width * scale, height: img.height * scale });
            setAspectRatio(ratio);
            setWidth(img.width);
            setHeight(img.height);
        };

        return () => {
            img.onload = null;
        };
    }, [imageUrl, setAspectRatio, setHeight, setWidth]);

    return (
        <Stage width={previewSize.width} height={previewSize.height}>
            <Layer>
                <KonvaImage
                    image={image ?? undefined}
                    width={previewSize.width}
                    height={previewSize.height}
                />
            </Layer>
        </Stage>
    )
}

import React, { useState, ChangeEvent, useEffect, useRef, ComponentProps } from 'react';
import { Stage, Layer, Image as KonvaImage } from 'react-konva';

// aspect ratio = width : height
interface OriginalImageProps {
    imageUrl: string;
    setAspectRatio: (ratio: number) => void;
    setWidth: (width: number) => void;
    setHeight: (height: number) => void;
}

export default function OriginalImage({ imageUrl, setAspectRatio, setWidth, setHeight }: OriginalImageProps) {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [ratio, setRatio] = useState<number>(1);
    const size = 500;

    useEffect(() => {
            const img = new window.Image();
            img.src = imageUrl;
            img.crossOrigin = 'anonymous';
            img.onload = () => setImage(img);
            setRatio(img.width / img.height);
            setAspectRatio(ratio);
            setWidth(img.width);
            setHeight(img.height);
        }, [imageUrl, ratio]);

    return (
        <Stage width={size} height={size / ratio}>
            <Layer>
                <KonvaImage
                    image={image!}
                    width={size}
                    height={size / ratio}
                />
            </Layer>
        </Stage>
    )
}
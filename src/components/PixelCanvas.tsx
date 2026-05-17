import React, { useState, ChangeEvent, useEffect, useRef, ComponentProps } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Text, Rect } from 'react-konva';
import Konva from 'konva';

interface PixelCanvasProps {
    imageUrl: string;
    colorCount?: number;
    width?: number;
    height?: number;
}

export default function PixelCanvas({ imageUrl, width=50, height=50 }: PixelCanvasProps) {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [imgWidth, setImgWidth] = useState<number>(width);
    const [imgHeight, setImgHeight] = useState<number>(height);
    const [pixelSize, setPixelSize] = useState<number>(10);
    const imageRef = useRef<Konva.Image | null>(null);
    let size = 700;
    let gridMargin = 32;

    useEffect(() => {
        const img = new window.Image();
        img.src = imageUrl;
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            setImage(img);
            setImgWidth(img.width);
            setImgHeight(img.height);

            if (imageRef.current && imageRef.current.getContext()) {
                imageRef.current.getContext().imageSmoothingEnabled = false;
            }
        };
    }, [imageUrl]);

    useEffect(() => {
        setPixelSize(size / imgWidth);
        if (imageRef.current && imageRef.current.getContext()) {
                imageRef.current.getContext().imageSmoothingEnabled = false;
            }
    }, [size, imgWidth]);

    const verticalLines = [];
    const horizontalLines = [];
    for (let i = 0; i < size; i += pixelSize) {
        verticalLines.push([i, 0, i, imgHeight * pixelSize]);
    }
    for (let i = 0; i < imgHeight * pixelSize; i += pixelSize) {
        horizontalLines.push([0, i, imgWidth * pixelSize, i]);
    }

    return (
        <Stage width={imgWidth * pixelSize + gridMargin} height={imgHeight * pixelSize + gridMargin}>
            <Layer>
                <Rect x={0} y={0} width={imgWidth * pixelSize + gridMargin} height={imgHeight * pixelSize + gridMargin} fill='white'/>
                <KonvaImage
                    x={gridMargin / 2}
                    y={gridMargin / 2}
                    ref={imageRef}
                    image={image!}
                    width={imgWidth * pixelSize}
                    height={imgHeight * pixelSize}
                    imageSmoothingEnabled={false}
                />
            </Layer>
            <Layer x={gridMargin / 2} y={gridMargin / 2}>
                {verticalLines.map((number, index) => 
                    <Line points={number}
                    stroke={'black'}
                    strokeWidth={(index % 10) === 0 ? 2 : 0.5}
                    lineCap='round'
                    key={`v-${index}`}/>
                )}
                {horizontalLines.map((number, index) => 
                    <Line points={number}
                    stroke={'black'}
                    strokeWidth={(index % 10) === 0 ? 2 : 0.5}
                    lineCap='round'
                    key={`h-${index}`}/>
                )}
            </Layer>
            <Layer style={{backgroundColor: 'white'}}>
                    {verticalLines.map((number, index) => 
                        <Text text={String(index + 1)} x={number[0] + (gridMargin / 2)} y={imgHeight * pixelSize + (gridMargin / 2) + 2} fontSize={10} key={`tv-${index}`}/>)}
                    {verticalLines.map((number, index) => 
                        <Text text={String(index + 1)} x={number[0] + (gridMargin / 2)} y={2} fontSize={10} key={`tv-${index}`}/>)}
                    {horizontalLines.map((number, index) => 
                        <Text text={String(index + 1)} x={imgWidth * pixelSize + (gridMargin / 2) + 2} y={number[1] + (gridMargin / 2)} fontSize={10} key={`th-${index}`}/>)}
                    {horizontalLines.map((number, index) => 
                        <Text text={String(index + 1)} x={2} y={number[1] + (gridMargin / 2)} fontSize={10} key={`th-${index}`}/>)}
            </Layer>
        </Stage>
            
    );
}


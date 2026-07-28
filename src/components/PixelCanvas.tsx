import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Text, Rect } from 'react-konva';
import Konva from 'konva';

const MAX_GRID_WIDTH = 700;
const MAX_GRID_HEIGHT = 700;
const GRID_MARGIN = 32;

type GridLine = [number, number, number, number];
type GridLabel = {
    key: string;
    text: string;
    x: number;
    y: number;
};

function createGridLines(
    imageWidth: number,
    imageHeight: number,
    pixelSize: number,
): { verticalLines: GridLine[]; horizontalLines: GridLine[] } {
    const verticalLines: GridLine[] = [];
    const horizontalLines: GridLine[] = [];
    const renderedWidth = imageWidth * pixelSize;
    const renderedHeight = imageHeight * pixelSize;

    for (let column = 0; column <= imageWidth; column += 1) {
        const x = column * pixelSize;
        verticalLines.push([x, 0, x, renderedHeight]);
    }

    for (let row = 0; row <= imageHeight; row += 1) {
        const y = row * pixelSize;
        horizontalLines.push([0, y, renderedWidth, y]);
    }

    return { verticalLines, horizontalLines };
}

function createGridLabels(
    verticalLines: GridLine[],
    horizontalLines: GridLine[],
    renderedWidth: number,
    renderedHeight: number,
): GridLabel[] {
    return [
        ...verticalLines.flatMap((line, index) => [
            {
                key: `top-v-${index}`,
                text: String(index + 1),
                x: line[0] + GRID_MARGIN / 2,
                y: 2,
            },
            {
                key: `bottom-v-${index}`,
                text: String(index + 1),
                x: line[0] + GRID_MARGIN / 2,
                y: renderedHeight + GRID_MARGIN / 2 + 2,
            },
        ]),
        ...horizontalLines.flatMap((line, index) => [
            {
                key: `left-h-${index}`,
                text: String(index + 1),
                x: 2,
                y: line[1] + GRID_MARGIN / 2,
            },
            {
                key: `right-h-${index}`,
                text: String(index + 1),
                x: renderedWidth + GRID_MARGIN / 2 + 2,
                y: line[1] + GRID_MARGIN / 2,
            },
        ]),
    ];
}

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
    const imageRef = useRef<Konva.Image | null>(null);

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
        if (imageRef.current && imageRef.current.getContext()) {
            imageRef.current.getContext().imageSmoothingEnabled = false;
        }
    }, [image]);

    const pixelSize = useMemo(
        () => Math.min(MAX_GRID_WIDTH / imgWidth, MAX_GRID_HEIGHT / imgHeight),
        [imgWidth, imgHeight],
    );

    const { verticalLines, horizontalLines } = useMemo(
        () => createGridLines(imgWidth, imgHeight, pixelSize),
        [imgWidth, imgHeight, pixelSize],
    );

    const renderedWidth = imgWidth * pixelSize;
    const renderedHeight = imgHeight * pixelSize;
    const stageWidth = renderedWidth + GRID_MARGIN;
    const stageHeight = renderedHeight + GRID_MARGIN;
    const gridLabels = useMemo(
        () => createGridLabels(verticalLines, horizontalLines, renderedWidth, renderedHeight),
        [verticalLines, horizontalLines, renderedWidth, renderedHeight],
    );

    return (
        <Stage width={stageWidth} height={stageHeight}>
            <Layer>
                <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill='white'/>
                <KonvaImage
                    x={GRID_MARGIN / 2}
                    y={GRID_MARGIN / 2}
                    ref={imageRef}
                    image={image ?? undefined}
                    width={renderedWidth}
                    height={renderedHeight}
                    imageSmoothingEnabled={false}
                />
            </Layer>
            <Layer x={GRID_MARGIN / 2} y={GRID_MARGIN / 2}>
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
                {gridLabels.map((label) => (
                    <Text
                        key={label.key}
                        text={label.text}
                        x={label.x}
                        y={label.y}
                        fontSize={10}
                    />
                ))}
            </Layer>
        </Stage>
            
    );
}


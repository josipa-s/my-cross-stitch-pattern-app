import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pattern, PatternColor } from '../types/pattern';

const PATTERN_WIDTH = 1100;
const GRID_LEFT_MARGIN = 48;
const GRID_TOP_MARGIN = 36;
const GRID_RIGHT_MARGIN = 32;
const GRID_BOTTOM_MARGIN = 20;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;

type ColourView = 'rgb' | 'dmc' | 'symbols';
type SelectedCell = { row: number; column: number; color: PatternColor } | null;

interface PixelCanvasProps {
  pattern: Pattern;
  colourView: ColourView;
}

const cssRgb = (rgb: number[]) => `rgb(${rgb.join(',')})`;

function textColor([r, g, b]: number[]) {
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#111' : '#fff';
}

export default function PixelCanvas({ pattern, colourView }: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({
    x: GRID_LEFT_MARGIN,
    y: GRID_TOP_MARGIN,
  });
  const [selectedCell, setSelectedCell] = useState<SelectedCell>(null);
  const [dragging, setDragging] = useState(false);

  const dragStart = useRef({ x: 0, y: 0 });
  const startPosition = useRef({ x: 0, y: 0 });

  const colors = useMemo(
    () => new Map(pattern.palette.map(color => [color.id, color])),
    [pattern.palette],
  );

  // Cijeli pikselizirani uzorak uvijek ima istu širinu.
  const pixelSize = PATTERN_WIDTH / pattern.width;
  const renderedWidth = PATTERN_WIDTH;
  const renderedHeight = pattern.height * pixelSize;

  function getViewportSize() {
    const viewport = viewportRef.current;

    return {
      width: viewport?.clientWidth || PATTERN_WIDTH + GRID_LEFT_MARGIN + GRID_RIGHT_MARGIN,
      height: viewport?.clientHeight || renderedHeight + GRID_TOP_MARGIN + GRID_BOTTOM_MARGIN,
    };
  }

  function clampPosition(x: number, y: number, currentZoom = zoom) {
    const { width, height } = getViewportSize();

    const scaledWidth = renderedWidth * currentZoom;
    const scaledHeight = renderedHeight * currentZoom;

    const minX = Math.min(
      GRID_LEFT_MARGIN,
      width - GRID_RIGHT_MARGIN - scaledWidth,
    );

    const minY = Math.min(
      GRID_TOP_MARGIN,
      height - GRID_BOTTOM_MARGIN - scaledHeight,
    );

    return {
      x: Math.min(GRID_LEFT_MARGIN, Math.max(minX, x)),
      y: Math.min(GRID_TOP_MARGIN, Math.max(minY, y)),
    };
  }

  function zoomAt(newZoom: number, mouseX: number, mouseY: number) {
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
    if (nextZoom === zoom) return;

    const patternX = (mouseX - position.x) / zoom;
    const patternY = (mouseY - position.y) / zoom;

    const nextX = mouseX - patternX * nextZoom;
    const nextY = mouseY - patternY * nextZoom;

    setZoom(nextZoom);
    setPosition(clampPosition(nextX, nextY, nextZoom));
  }

  function getCellFromMouse(event: React.MouseEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;

    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    const x = (mouseX - position.x) / zoom;
    const y = (mouseY - position.y) / zoom;

    const column = Math.floor(x / pixelSize);
    const row = Math.floor(y / pixelSize);

    if (
      row < 0 ||
      row >= pattern.height ||
      column < 0 ||
      column >= pattern.width
    ) {
      return null;
    }

    const color = colors.get(pattern.grid[row]?.[column]);
    return color ? { row, column, color } : null;
  }

  function handleMouseMove(event: React.MouseEvent<HTMLCanvasElement>) {
    if (dragging) {
      const dx = event.clientX - dragStart.current.x;
      const dy = event.clientY - dragStart.current.y;

      setPosition(clampPosition(
        startPosition.current.x + dx,
        startPosition.current.y + dy,
      ));

      return;
    }

    setSelectedCell(getCellFromMouse(event));
  }

  function handleMouseDown(event: React.MouseEvent<HTMLCanvasElement>) {
    setDragging(true);
    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
    };
    startPosition.current = position;
  }

  function handleMouseUp() {
    setDragging(false);
  }

  function handleMouseLeave() {
    setDragging(false);
    setSelectedCell(null);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      const rect = canvas.getBoundingClientRect();
      const mouseX = event.clientX - rect.left;
      const mouseY = event.clientY - rect.top;

      zoomAt(
        zoom * (event.deltaY > 0 ? 0.9 : 1.1),
        mouseX,
        mouseY,
      );
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [zoom, position]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;

    if (!canvas || !viewport) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const viewportWidth = viewport.clientWidth;
    const viewportHeight = viewport.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = viewportWidth * dpr;
    canvas.height = viewportHeight * dpr;
    canvas.style.width = `${viewportWidth}px`;
    canvas.style.height = `${viewportHeight}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    // Fiksna pozadina
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);

    // =========================================================
    // SLIKA + GRID
    // =========================================================

    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.scale(zoom, zoom);

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, renderedWidth, renderedHeight);

    pattern.grid.forEach((row, rowIndex) => {
      row.forEach((colorId, columnIndex) => {
        const color = colors.get(colorId);
        if (!color) return;

        const rgb = colourView === 'dmc' && color.dmc
          ? color.dmc.rgb
          : color.rgb;

        ctx.fillStyle = cssRgb(rgb);
        ctx.fillRect(
          columnIndex * pixelSize,
          rowIndex * pixelSize,
          pixelSize,
          pixelSize,
        );

        if (colourView === 'symbols' && pixelSize >= 10) {
          const fontSize = Math.min(14, pixelSize * 0.7);

          ctx.fillStyle = textColor(rgb);
          ctx.font = `${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          ctx.fillText(
            color.symbol,
            columnIndex * pixelSize + pixelSize / 2,
            rowIndex * pixelSize + pixelSize / 2,
          );
        }
      });
    });

    // Grid
    ctx.strokeStyle = '#222';

    for (let column = 0; column <= pattern.width; column++) {
      ctx.lineWidth = column % 10 === 0 ? 1.5 : 0.35;
      ctx.beginPath();
      ctx.moveTo(column * pixelSize, 0);
      ctx.lineTo(column * pixelSize, renderedHeight);
      ctx.stroke();
    }

    for (let row = 0; row <= pattern.height; row++) {
      ctx.lineWidth = row % 10 === 0 ? 1.5 : 0.35;
      ctx.beginPath();
      ctx.moveTo(0, row * pixelSize);
      ctx.lineTo(renderedWidth, row * pixelSize);
      ctx.stroke();
    }

    // Selected cell
    if (selectedCell) {
      ctx.strokeStyle = '#ffea00';
      ctx.lineWidth = 2 / zoom;

      ctx.strokeRect(
        selectedCell.column * pixelSize,
        selectedCell.row * pixelSize,
        pixelSize,
        pixelSize,
      );
    }

    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, viewportWidth, GRID_TOP_MARGIN);
    ctx.fillRect(0, 0, GRID_LEFT_MARGIN, viewportHeight);

    ctx.fillStyle = '#111';
    ctx.font = '11px sans-serif';
    ctx.textBaseline = 'middle';

    // Brojevi stupaca
    ctx.textAlign = 'center';

    for (let column = 10; column <= pattern.width; column += 10) {
      const x = position.x + column * pixelSize * zoom;

      if (x >= GRID_LEFT_MARGIN && x <= viewportWidth) {
        ctx.fillText(
          String(column),
          x,
          GRID_TOP_MARGIN / 2,
        );
      }
    }

    // Brojevi redova
    ctx.textAlign = 'right';

    for (let row = 10; row <= pattern.height; row += 10) {
      const y = position.y + row * pixelSize * zoom;

      if (y >= GRID_TOP_MARGIN && y <= viewportHeight) {
        ctx.fillText(
          String(row),
          GRID_LEFT_MARGIN - 8,
          y,
        );
      }
    }

    // Granice zaglavlja
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(GRID_LEFT_MARGIN, 0);
    ctx.lineTo(GRID_LEFT_MARGIN, viewportHeight);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, GRID_TOP_MARGIN);
    ctx.lineTo(viewportWidth, GRID_TOP_MARGIN);
    ctx.stroke();
  }, [
    pattern,
    colors,
    colourView,
    pixelSize,
    renderedHeight,
    zoom,
    position,
    selectedCell,
  ]);

  return (
    <div>
      <p>
        <button
          type="button"
          onClick={() => zoomAt(zoom * 1.25, 400, 300)}
        >
          +
        </button>{' '}

        <button
          type="button"
          onClick={() => zoomAt(zoom / 1.25, 400, 300)}
        >
          −
        </button>{' '}

        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPosition({
              x: GRID_LEFT_MARGIN,
              y: GRID_TOP_MARGIN,
            });
          }}
        >
          Reset
        </button>{' '}

        {Math.round(zoom * 100)}%
      </p>

      <div
        className="pattern-viewport"
        ref={viewportRef}
        style={{
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          style={{
            cursor: dragging ? 'grabbing' : 'grab',
            display: 'block',
            userSelect: 'none',
          }}
        />
      </div>

      {selectedCell && (
        <p aria-live="polite">
          Red {selectedCell.row + 1}, stupac {selectedCell.column + 1}: {selectedCell.color.symbol} —{' '}
          {selectedCell.color.dmc
            ? `DMC ${selectedCell.color.dmc.code} (${selectedCell.color.dmc.name})`
            : cssRgb(selectedCell.color.rgb)}
        </p>
      )}
    </div>
  );
}
import React from 'react';
import { Pattern } from '../types/pattern';

type ColourView = 'rgb' | 'dmc' | 'symbols';

interface ColorLegendProps {
  pattern: Pattern;
  colourView: ColourView;
}

const cssRgb = (rgb: number[]) => `rgb(${rgb.join(',')})`;

function textColor([r, g, b]: number[]) {
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#111' : '#fff';
}

export default function ColorLegend({ pattern, colourView }: ColorLegendProps) {
  if (colourView === 'rgb') return null;

  return (
    <div className="color-legend">
        Color legend
      {pattern.palette.map(color => {
        const rgb = colourView === 'dmc' && color.dmc
          ? color.dmc.rgb
          : color.rgb;

        return (
          <div key={color.id} className="color-legend-item">
            <span
              className="color-legend-swatch"
              style={{
                backgroundColor: cssRgb(rgb),
                color: textColor(rgb),
              }}
            >
              {colourView === 'symbols' ? color.symbol : ''}
            </span>

            <span className="color-legend-label">
              {color.dmc
                ? `DMC ${color.dmc.code} (${color.dmc.name})`
                : 'Nema DMC oznake'}
            </span>
          </div>
        );
      })}
    </div>
  );
}
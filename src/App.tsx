import React, { useEffect, useState } from 'react';
import './App.css';
import ImageUploader from './components/ImageUploader';
import PixelCanvas from './components/PixelCanvas';
import InputComponent from './components/InputComponent';
import OriginalImage from './components/OriginalImage';
import { Pattern } from './types/pattern';
import ColorLegend from './components/ColorLegend';

function App() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [gridWidth, setGridWidth] = useState<number>(10);
  const [gridHeight, setGridHeight] = useState<number>(10);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  const [numberOfColors, setNumberOfColors] = useState<number>(5);
  const [pixelate, setPixelate] = useState<boolean>(false);
  const [pattern, setPattern] = useState<Pattern | null>(null);
  const [colourView, setColourView] = useState<'rgb' | 'dmc' | 'symbols'>('rgb');

  console.log(imageUrl);
  console.log(aspectRatio);
  console.log("Width, height: ", gridWidth, gridHeight);

  useEffect(() => {
    setPixelate(false);
  }, [imageUrl])

  return (
    <div className="App">
      <div className='container'>
        <ImageUploader setImageUrl={setImageUrl} setImageFile={setImageFile}/>
        {imageUrl && !pixelate && <OriginalImage 
        imageUrl={imageUrl} 
        setAspectRatio={setAspectRatio} 
        setWidth={setGridWidth} 
        setHeight={setGridHeight}/>} 
        {pattern && pixelate && <>
          <div role="group" aria-label="Prikaz boja">
            <button type="button" onClick={() => setColourView('rgb')} disabled={colourView === 'rgb'}>
              RGB prikaz
            </button>
            <button type="button" onClick={() => setColourView('dmc')} disabled={colourView === 'dmc'}>
              DMC prikaz
            </button>
            <button type="button" onClick={() => setColourView('symbols')} disabled={colourView === 'symbols'}>
              Simboli
            </button>
          </div>
          <PixelCanvas
            pattern={pattern}
            colourView={colourView} />
            <ColorLegend
            pattern={pattern}
            colourView={colourView} />
        </>}
        <InputComponent 
          imageFile={imageFile}
          onSubmit={(w, h, c, result) => {
            setGridWidth(w);
            setGridHeight(h);
            setNumberOfColors(c);
            setPixelate(true);
            setPattern(result || null);
            setColourView('rgb');
          }} 
          aspectRatio={aspectRatio} 
        />
      </div>
    </div>
  );
}

export default App;

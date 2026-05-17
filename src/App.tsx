import React, { useEffect, useState } from 'react';
import './App.css';
import ImageUploader from './components/ImageUploader';
import PixelCanvas from './components/PixelCanvas';
import InputComponent from './components/InputComponent';
import OriginalImage from './components/OriginalImage';

function App() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [gridWidth, setGridWidth] = useState<number>(10);
  const [gridHeight, setGridHeight] = useState<number>(10);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  const [numberOfColors, setNumberOfColors] = useState<number>(5);
  const [pixelate, setPixelate] = useState<boolean>(false);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);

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
        {resultImageUrl && pixelate && <PixelCanvas 
          imageUrl={resultImageUrl} 
          width={gridWidth} 
          height={gridHeight}
          colorCount={numberOfColors} />}
        <InputComponent 
          imageFile={imageFile}
          onSubmit={(w, h, c, resultUrl) => {
            setGridWidth(w);
            setGridHeight(h);
            setNumberOfColors(c);
            setPixelate(true);
            setResultImageUrl(resultUrl || null);
          }} 
          aspectRatio={aspectRatio} 
        />
      </div>
    </div>
  );
}

export default App;

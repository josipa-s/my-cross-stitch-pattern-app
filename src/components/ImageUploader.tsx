import React, { useState, ChangeEvent } from 'react';

interface ImageUploaderProps {
  setImageUrl: (url: string) => void;
  setImageFile: (file: File | null) => void;
}

export default function ImageUploader({ setImageUrl, setImageFile }: ImageUploaderProps) {
 // const [imageUrl, setImageUrl] = useState<string | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setImageFile(file);
    if (file) {
      setImageUrl(URL.createObjectURL(file));
    } else {
      setImageUrl("");
    }
  };

  return (
    <div>
      <input type="file" accept="image/*" onChange={handleFileChange} />
      {//imageUrl && <img src={imageUrl} alt="Preview" style={{ maxWidth: '300px', marginTop: '10px' }} />
      }
    </div>
  );
}

import React, { useState, ChangeEvent, useEffect, useRef, ComponentProps } from 'react';
import { ImportsNotUsedAsValues } from 'typescript';

interface InputComponentProps {
    imageFile: File | null;
    aspectRatio: number;
    onSubmit: (
        width: number,
        height: number,
        numberOfColors: number,
        results?: { rgbImageUrl: string; dmcImageUrl: string },
    ) => void;
}
export default function InputComponent({ aspectRatio, onSubmit, imageFile }: InputComponentProps) {
    const [width, setWidth] = useState<number>(100);
    const [height, setHeight] = useState<number>(100);
    const [numberOfColors, setNumberOfColors] = useState<number>(5);

    useEffect(() => {
        setWidth(100);
        setHeight(Math.round(100 / aspectRatio));
    }, [aspectRatio]);

    const [loading, setLoading] = useState<boolean>(false);
    const handleSubmit = async (e: React.FormEvent) => {
        setWidth(Math.round(width));
        setHeight(Math.round(height));
        e.preventDefault();
        if (!imageFile) {
            alert('Odaberi sliku!');
            return;
        }
        setLoading(true);
        const formData = new FormData();
        formData.append('image', imageFile);
        formData.append('width', String(width));
        formData.append('height', String(height));
        formData.append('num_colors', String(numberOfColors));
        try {
            const response = await fetch('http://localhost:5000/upload-image', {
                method: 'POST',
                body: formData
            });
            if (!response.ok) throw new Error('Greška kod slanja!');
            const result = await response.json();
            onSubmit(width, height, numberOfColors, {
                rgbImageUrl: result.rgb_image,
                dmcImageUrl: result.dmc_image,
            });
        } catch (err) {
            console.log(width, height, numberOfColors);

            alert('Greška kod komunikacije s backendom!');
        } finally {
            setLoading(false);
        }
    };

    const handleWidthChange = (width: number) => {
        setWidth(width);
        setHeight(Math.round((1 / aspectRatio) * width));
    }

    const handleHeightChange = (height: number) => {
        setHeight(height);
        setWidth(Math.round(aspectRatio * height));
    }

    return(
        <div>
            <form onSubmit={handleSubmit} style={{width:'300px'}}>
                <fieldset>
                    <label>
                        Grid width:
                        <input 
                        name='width'
                        type='number'
                        value={width}
                        id='width'
                        onChange={(e) => handleWidthChange(Number(e.target.value))}
                        />
                    </label>
                    <label>
                        Grid height:
                        <input
                        name='height'
                        type='number'
                        value={height}
                        id='height'
                        onChange={(e) =>handleHeightChange(Number(e.target.value))}
                        />
                    </label>
                    <label>
                        Number of colors:
                        <input
                        name='num_colors'
                        type='number'
                        value={numberOfColors}
                        onChange={(e) => setNumberOfColors(Number(e.target.value))}
                        />
                    </label>
                </fieldset>
                <button type='submit' disabled={loading}>
                    {loading ? 'Šaljem...' : 'Pošalji na backend'}
                </button>
            </form>
        </div>
    )
}

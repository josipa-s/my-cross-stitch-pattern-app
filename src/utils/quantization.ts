import * as iq from 'image-q'

export function quantizeImage(imageData: ImageData, colorCount: number): ImageData {
    const inPointContainer = iq.utils.PointContainer.fromImageData(imageData);
    const palette = iq.buildPaletteSync([inPointContainer], {
        colorDistanceFormula: 'pngquant',
        paletteQuantization: 'neuquant',
        colors: colorCount
    });
    const outPointContainer = iq.applyPaletteSync(inPointContainer, palette, {
        colorDistanceFormula: 'pngquant',
        imageQuantization: 'floyd-steinberg'
    });
    const width = outPointContainer.getWidth();
    const height = outPointContainer.getHeight();
    const uint32array = outPointContainer.toUint32Array();

    // Pretvori Uint32Array (ARGB) u Uint8ClampedArray (RGBA)
    const data = new Uint8ClampedArray(width * height * 4);

    for (let i = 0; i < uint32array.length; i++) {
        const argb = uint32array[i];

        // ARGB → RGBA
        const a = (argb >> 24) & 0xff;
        const r = (argb >> 16) & 0xff;
        const g = (argb >> 8) & 0xff;
        const b = argb & 0xff;

        data[i * 4 + 0] = r;
        data[i * 4 + 1] = g;
        data[i * 4 + 2] = b;
        data[i * 4 + 3] = a;
    }

    return new ImageData(data, width, height);
}
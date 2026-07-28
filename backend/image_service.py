from typing import BinaryIO

import numpy as np
from PIL import Image, ImageCms, UnidentifiedImageError, ImageFilter
from sklearn.cluster import MiniBatchKMeans

GAUSSIAN_NOISE_STDDEV = 1.5


class ImageProcessingError(ValueError):
    """Raised when an uploaded image cannot be converted into a pattern."""


def add_gaussian_noise(image: Image.Image, standard_deviation: float) -> Image.Image:
    """Add subtle RGB noise before palette reduction to reduce visible colour banding."""
    pixels = np.asarray(image, dtype=np.int16)
    noise = np.random.default_rng().normal(0, standard_deviation, pixels.shape)
    noisy_pixels = np.clip(pixels + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(noisy_pixels, mode="RGB")


def pixelate_image(
    image_file: BinaryIO,
    width: int | None,
    height: int | None,
    num_colors: int | None,
) -> Image.Image:
    """Resize an image and reduce its palette by clustering colours in Lab space."""
    if width is None or height is None or width < 1 or height < 1:
        raise ImageProcessingError("Width and height must be positive integers.")
    if num_colors is None or not 1 <= num_colors <= 256:
        raise ImageProcessingError("Number of colors must be between 1 and 256.")

    try:
        image = Image.open(image_file).convert("RGB")
    except (UnidentifiedImageError, OSError) as error:
        raise ImageProcessingError("The uploaded file is not a valid image.") from error

    noisy_image = image.filter(ImageFilter.GaussianBlur(radius=0.6))
    image_small = noisy_image.resize((width, height), resample=Image.Resampling.BOX)
    srgb_profile = ImageCms.createProfile("sRGB")
    lab_profile = ImageCms.createProfile("LAB")
    to_lab = ImageCms.buildTransformFromOpenProfiles(srgb_profile, lab_profile, "RGB", "LAB")
    lab_image = ImageCms.applyTransform(image_small, to_lab)

    lab_pixels = np.asarray(lab_image, dtype=np.float64).reshape(-1, 3)
    # Pillow stores L in 0..255 and a/b with an offset of 128. Normalize to CIE Lab units
    # so KMeans uses comparable distances for all three components.
    lab_pixels[:, 0] *= 100 / 255
    lab_pixels[:, 1:] -= 128

    cluster_count = min(num_colors, len(lab_pixels))
    model = MiniBatchKMeans(
        n_clusters=cluster_count,
        batch_size=1024,
        n_init=10,
        random_state=0,
        max_iter=100
    )
    labels = model.fit_predict(lab_pixels)
    quantized_lab = model.cluster_centers_[labels]
    quantized_lab[:, 0] *= 255 / 100
    quantized_lab[:, 1:] += 128

    quantized_lab_image = Image.fromarray(
        np.clip(quantized_lab, 0, 255).astype(np.uint8).reshape(height, width, 3),
        mode="LAB",
    )
    to_srgb = ImageCms.buildTransformFromOpenProfiles(lab_profile, srgb_profile, "LAB", "RGB")
    return ImageCms.applyTransform(quantized_lab_image, to_srgb)

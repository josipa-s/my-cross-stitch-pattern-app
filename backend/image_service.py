import json
import logging
from pathlib import Path
from typing import Any, BinaryIO

import numpy as np

# colormath still uses numpy.asscalar internally; NumPy 2 removed that alias.
if not hasattr(np, "asscalar"):
    np.asscalar = lambda value: value.item()  # type: ignore[attr-defined]

from colormath.color_diff import delta_e_cie2000
from colormath.color_objects import LabColor
from PIL import Image, UnidentifiedImageError
from sklearn.cluster import MiniBatchKMeans

GAUSSIAN_NOISE_STDDEV = 1.5
DATA_DIRECTORY = Path(__file__).resolve().parents[1] / "data"
LOGGER = logging.getLogger(__name__)


class ImageProcessingError(ValueError):
    """Raised when an uploaded image cannot be converted into a pattern."""


def rgb_array_to_lab(rgb: np.ndarray) -> np.ndarray:
    """Convert sRGB (0..255) to CIE Lab (D65) without 8-bit ICC encoding."""
    srgb = np.asarray(rgb, dtype=np.float64) / 255.0
    linear_rgb = np.where(
        srgb <= 0.04045,
        srgb / 12.92,
        ((srgb + 0.055) / 1.055) ** 2.4,
    )
    xyz = linear_rgb @ np.array(
        [[0.4124564, 0.3575761, 0.1804375],
         [0.2126729, 0.7151522, 0.0721750],
         [0.0193339, 0.1191920, 0.9503041]]
    ).T
    xyz /= np.array([0.95047, 1.0, 1.08883])

    delta = 6 / 29
    f_xyz = np.where(xyz > delta**3, np.cbrt(xyz), xyz / (3 * delta**2) + 4 / 29)
    return np.stack(
        (
            116 * f_xyz[..., 1] - 16,
            500 * (f_xyz[..., 0] - f_xyz[..., 1]),
            200 * (f_xyz[..., 1] - f_xyz[..., 2]),
        ),
        axis=-1,
    )


def lab_array_to_rgb(lab: np.ndarray) -> np.ndarray:
    """Convert CIE Lab (D65) back to clipped 8-bit sRGB."""
    lab = np.asarray(lab, dtype=np.float64)
    fy = (lab[..., 0] + 16) / 116
    fx = lab[..., 1] / 500 + fy
    fz = fy - lab[..., 2] / 200
    delta = 6 / 29

    def inverse_f(value: np.ndarray) -> np.ndarray:
        return np.where(value > delta, value**3, 3 * delta**2 * (value - 4 / 29))

    xyz = np.stack((inverse_f(fx), inverse_f(fy), inverse_f(fz)), axis=-1)
    xyz *= np.array([0.95047, 1.0, 1.08883])
    linear_rgb = xyz @ np.array(
        [[3.2404542, -1.5371385, -0.4985314],
         [-0.9692660, 1.8760108, 0.0415560],
         [0.0556434, -0.2040259, 1.0572252]]
    ).T
    srgb = np.where(
        linear_rgb <= 0.0031308,
        12.92 * linear_rgb,
        1.055 * np.power(np.maximum(linear_rgb, 0), 1 / 2.4) - 0.055,
    )
    return np.clip(np.rint(srgb * 255), 0, 255).astype(np.uint8)


def rgb_to_lab(rgb: tuple[int, int, int]) -> tuple[float, float, float]:
    """Convert one sRGB colour using the exact same conversion as image pixels."""
    return tuple(float(value) for value in rgb_array_to_lab(np.asarray(rgb))[...])


def load_dmc_palette(path: Path = DATA_DIRECTORY / "dmc_palette.json") -> list[dict]:
    """Load and validate the usable DMC colours, adding their Lab representation."""
    try:
        with path.open(encoding="utf-8") as file:
            palette = json.load(file)
    except (OSError, json.JSONDecodeError) as error:
        raise RuntimeError(f"Unable to load DMC palette from {path}.") from error

    if not isinstance(palette, list) or not palette:
        raise RuntimeError("DMC palette must contain at least one colour.")

    codes: set[str] = set()
    for color in palette:
        code = color.get("code")
        rgb = color.get("rgb")
        if not isinstance(code, str) or not code or code in codes:
            raise RuntimeError("DMC palette contains a missing or duplicate FlossID.")
        if (
            not isinstance(rgb, list)
            or len(rgb) != 3
            or not all(isinstance(value, int) and 0 <= value <= 255 for value in rgb)
        ):
            raise RuntimeError(f"DMC colour {code} has invalid RGB values.")
        codes.add(code)
        color["lab"] = list(rgb_to_lab(tuple(rgb)))

    return palette


def rank_dmc_candidates(
    cluster_color: np.ndarray,
    dmc_palette: list[dict],
    limit: int = 5,
) -> list[tuple[dict, float]]:
    """Return the closest DMC floss candidates, ordered by DeltaE2000."""
    cluster_lab = LabColor(*cluster_color.tolist())
    candidates = [
        (dmc, float(delta_e_cie2000(cluster_lab, LabColor(*dmc["lab"]))))
        for dmc in dmc_palette
    ]
    return sorted(candidates, key=lambda candidate: candidate[1])[:limit]


def map_to_dmc(cluster_color: np.ndarray, dmc_palette: list[dict]) -> tuple[dict, float]:
    """Return the perceptually nearest DMC floss colour for a Lab cluster centre."""
    return rank_dmc_candidates(cluster_color, dmc_palette, limit=1)[0]


DMC_PALETTE = load_dmc_palette()


def add_gaussian_noise(image: Image.Image, standard_deviation: float) -> Image.Image:
    """Add subtle RGB noise before palette reduction to reduce visible colour banding."""
    pixels = np.asarray(image, dtype=np.int16)
    noise = np.random.default_rng().normal(0, standard_deviation, pixels.shape)
    noisy_pixels = np.clip(pixels + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(noisy_pixels, mode="RGB")


def symbol_for_index(index: int) -> str:
    """Return a compact, stable pattern symbol (A..Z, AA..AZ, ...)."""
    symbol = ""
    number = index
    while True:
        symbol = chr(ord("A") + number % 26) + symbol
        number = number // 26 - 1
        if number < 0:
            return symbol


def generate_pattern(
    image_file: BinaryIO,
    width: int | None,
    height: int | None,
    num_colors: int | None,
) -> dict[str, Any]:
    """Convert an image into a versioned, frontend-ready cross-stitch pattern."""
    if width is None or height is None or width < 1 or height < 1:
        raise ImageProcessingError("Width and height must be positive integers.")
    if num_colors is None or not 1 <= num_colors <= 256:
        raise ImageProcessingError("Number of colors must be between 1 and 256.")

    try:
        image = Image.open(image_file).convert("RGB")
    except (UnidentifiedImageError, OSError) as error:
        raise ImageProcessingError("The uploaded file is not a valid image.") from error

    source_width, source_height = image.size

    # Preserve source hues; blurring here creates desaturated mixed colours.
    image_small = image.resize((width, height), resample=Image.Resampling.BOX)
    lab_pixels = rgb_array_to_lab(np.asarray(image_small)).reshape(-1, 3)

    cluster_count = min(num_colors, len(lab_pixels))
    model = MiniBatchKMeans(
        n_clusters=cluster_count,
        batch_size=1024,
        n_init=10,
        random_state=0,
        max_iter=100
    )
    labels = model.fit_predict(lab_pixels)
    ranked_candidates = [rank_dmc_candidates(cluster, DMC_PALETTE) for cluster in model.cluster_centers_]
    dmc_palette_mapping = [candidates[0][0] for candidates in ranked_candidates]
    for cluster, candidates in zip(model.cluster_centers_, ranked_candidates):
        LOGGER.warning(
            "DMC mapping: KMeans RGB=%s, Lab=%s\nTop 5 DMC candidates: %s",
            lab_array_to_rgb(cluster).tolist(),
            np.round(cluster, 2).tolist(),
            [
                {
                    "code": dmc["code"],
                    "name": dmc["name"],
                    "rgb": dmc["rgb"],
                    "delta_e_2000": round(distance, 3),
                }
                for dmc, distance in candidates
            ],
        )
    cluster_rgb = lab_array_to_rgb(model.cluster_centers_)
    stitches = np.bincount(labels, minlength=cluster_count)
    palette = [
        {
            "id": index,
            "symbol": symbol_for_index(index),
            # Keep the original KMeans result as well as the chosen DMC match.
            "rgb": cluster_rgb[index].tolist(),
            "dmc": {
                key: dmc_palette_mapping[index][key]
                for key in ("code", "name", "rgb")
            },
            "stitches": int(stitches[index]),
        }
        for index in range(cluster_count)
    ]

    return {
        "version": 1,
        "width": width,
        "height": height,
        "source": {"width": source_width, "height": source_height},
        "settings": {"colors": cluster_count, "palette": "DMC"},
        "palette": palette,
        "grid": labels.reshape(height, width).tolist(),
    }


def pixelate_image(
    image_file: BinaryIO,
    width: int | None,
    height: int | None,
    num_colors: int | None,
) -> Image.Image:
    """Backward-compatible RGB-only image generator."""
    pattern = generate_pattern(image_file, width, height, num_colors)
    colors = np.asarray([color["rgb"] for color in pattern["palette"]], dtype=np.uint8)
    pixels = colors[np.asarray(pattern["grid"], dtype=np.intp)]
    return Image.fromarray(pixels, mode="RGB")

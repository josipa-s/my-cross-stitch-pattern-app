import base64
import io

from flask import Flask, jsonify, request
from flask_cors import CORS

try:
    from .image_service import ImageProcessingError, generate_pattern_images
except ImportError:
    from image_service import ImageProcessingError, generate_pattern_images

app = Flask(__name__)
CORS(app)


def image_data_url(image) -> str:
    image_file = io.BytesIO()
    image.save(image_file, "PNG")
    encoded = base64.b64encode(image_file.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"

@app.route("/")
def hello_world():
    return "<p>Hello, World!</p>"

@app.route("/upload-image", methods=["POST"])
def upload_image():
    file = request.files.get('image')
    width = request.form.get('width', type=int)
    height = request.form.get('height', type=int)
    num_colors = request.form.get('num_colors', default=16, type=int)

    if file is None or file.filename == '':
        return jsonify(error="Image file is required."), 400

    try:
        rgb_image, dmc_image, dmc_legend = generate_pattern_images(file, width, height, num_colors)
    except ImageProcessingError as error:
        return jsonify(error=str(error)), 400

    return jsonify(
        rgb_image=image_data_url(rgb_image),
        dmc_image=image_data_url(dmc_image),
        dmc_legend=dmc_legend,
    )
    

if __name__ == '__main__':
    app.run(debug=True)

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
import io

try:
    from .image_service import ImageProcessingError, pixelate_image
except ImportError:
    from image_service import ImageProcessingError, pixelate_image

app = Flask(__name__)
CORS(app)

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
        pixelated = pixelate_image(file, width, height, num_colors)
    except ImageProcessingError as error:
        return jsonify(error=str(error)), 400

    img_io = io.BytesIO()
    pixelated.save(img_io, 'PNG')
    img_io.seek(0)
    return send_file(img_io, mimetype='image/png')
    

if __name__ == '__main__':
    app.run(debug=True)

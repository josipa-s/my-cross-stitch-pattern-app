from flask import Flask, jsonify, request
from flask_cors import CORS

try:
    from .image_service import ImageProcessingError, generate_pattern
except ImportError:
    from image_service import ImageProcessingError, generate_pattern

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
        pattern = generate_pattern(file, width, height, num_colors)
    except ImageProcessingError as error:
        return jsonify(error=str(error)), 400

    return jsonify(pattern)
    

if __name__ == '__main__':
    app.run(debug=True)

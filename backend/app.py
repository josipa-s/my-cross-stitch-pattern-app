from flask import Flask, request, send_file
from flask_cors import CORS
from PIL import Image
import io

app = Flask(__name__)
CORS(app)

@app.route("/")
def hello_world():
    return "<p>Hello, World!</p>"

def pixelate_image(image, width, height, num_colors):
    image = Image.open(image).convert("RGB")
    image_small = image.resize((width, height), resample=Image.NEAREST)
    image_quantized = image_small.quantize(colors=num_colors, method=Image.MAXCOVERAGE).convert("RGB")
    print(width, height)
    return image_quantized

@app.route("/upload-image", methods=["POST"])
def upload_image():
    file = request.files['image']
    width = request.form.get('width', type=int)
    height = request.form.get('height', type=int)
    num_colors = request.form.get('num_colors', default=16, type=int)
    pixelated = pixelate_image(file, width, height, num_colors)
    img_io = io.BytesIO()
    pixelated.save(img_io, 'PNG')
    img_io.seek(0)
    return send_file(img_io, mimetype='image/png')
    

if __name__ == '__main__':
    app.run(debug=True)
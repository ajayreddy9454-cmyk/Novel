import os
from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from extensions import db
from routes.auth_routes import auth_bp
from routes.novel_routes import novel_bp
from routes.season_routes import season_bp
from routes.episode_routes import episode_bp
from routes.media_routes import media_bp
from routes.reader_routes import reader_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(os.path.join(app.config["UPLOAD_FOLDER"], "images"), exist_ok=True)
    os.makedirs(os.path.join(app.config["UPLOAD_FOLDER"], "audio"), exist_ok=True)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}}, supports_credentials=True)
    db.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(novel_bp)
    app.register_blueprint(season_bp)
    app.register_blueprint(episode_bp)
    app.register_blueprint(media_bp)
    app.register_blueprint(reader_bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "service": "STORYVERSE"}), 200

    with app.app_context():
        db.create_all()
        from seed import seed_initial_data
        seed_initial_data()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)

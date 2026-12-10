import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_from_directory
from werkzeug.utils import secure_filename
from extensions import db
from models import MediaFile, AudioFile
from auth import admin_required

media_bp = Blueprint("media", __name__, url_prefix="/api")


def _allowed_ext(filename, allowed_set):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in allowed_set


@media_bp.route("/uploads/<path:subpath>", methods=["GET"])
def serve_upload(subpath):
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], subpath)


@media_bp.route("/media", methods=["GET"])
@admin_required
def list_media():
    category = request.args.get("category")
    q = MediaFile.query
    if category and category != "all":
        q = q.filter(MediaFile.category == category)
    files = q.order_by(MediaFile.created_at.desc()).all()
    return jsonify({"media": [f.to_dict() for f in files]}), 200


@media_bp.route("/media/upload", methods=["POST"])
@admin_required
def upload_media():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400
    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "Empty filename"}), 400
    if not _allowed_ext(file.filename, current_app.config["ALLOWED_IMAGE_EXTENSIONS"]):
        return jsonify({"error": "Unsupported image format"}), 400

    orig = secure_filename(file.filename)
    ext = orig.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    images_dir = os.path.join(current_app.config["UPLOAD_FOLDER"], "images")
    os.makedirs(images_dir, exist_ok=True)
    save_path = os.path.join(images_dir, unique_name)
    file.save(save_path)
    size_bytes = os.path.getsize(save_path)

    media = MediaFile(
        filename=unique_name,
        original_name=orig,
        url=f"/api/uploads/images/{unique_name}",
        category=request.form.get("category", "story_image"),
        mime_type=file.mimetype,
        size_bytes=size_bytes,
    )
    db.session.add(media)
    db.session.commit()
    return jsonify({"media": media.to_dict()}), 201


@media_bp.route("/media/<int:media_id>", methods=["PUT"])
@admin_required
def rename_media(media_id):
    media = MediaFile.query.get_or_404(media_id)
    data = request.get_json() or {}
    if "original_name" in data and data["original_name"].strip():
        media.original_name = data["original_name"].strip()
    db.session.commit()
    return jsonify({"media": media.to_dict()}), 200


@media_bp.route("/media/<int:media_id>", methods=["DELETE"])
@admin_required
def delete_media(media_id):
    media = MediaFile.query.get_or_404(media_id)
    file_path = os.path.join(current_app.config["UPLOAD_FOLDER"], "images", media.filename)
    if os.path.exists(file_path):
        os.remove(file_path)
    db.session.delete(media)
    db.session.commit()
    return jsonify({"message": "Media deleted"}), 200


@media_bp.route("/audio", methods=["GET"])
@admin_required
def list_audio():
    files = AudioFile.query.order_by(AudioFile.created_at.desc()).all()
    return jsonify({"audio": [f.to_dict() for f in files]}), 200


@media_bp.route("/audio/upload", methods=["POST"])
@admin_required
def upload_audio():
    if "file" not in request.files:
        return jsonify({"error": "No audio file provided"}), 400
    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "Empty filename"}), 400
    if not _allowed_ext(file.filename, current_app.config["ALLOWED_AUDIO_EXTENSIONS"]):
        return jsonify({"error": "Unsupported audio format (use MP3, WAV, OGG, M4A, AAC)"}), 400

    orig = secure_filename(file.filename)
    ext = orig.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    audio_dir = os.path.join(current_app.config["UPLOAD_FOLDER"], "audio")
    os.makedirs(audio_dir, exist_ok=True)
    save_path = os.path.join(audio_dir, unique_name)
    file.save(save_path)
    size_bytes = os.path.getsize(save_path)

    audio = AudioFile(
        filename=unique_name,
        original_name=orig,
        url=f"/api/uploads/audio/{unique_name}",
        mime_type=file.mimetype,
        size_bytes=size_bytes,
    )
    db.session.add(audio)
    db.session.commit()
    return jsonify({"audio": audio.to_dict()}), 201


@media_bp.route("/audio/<int:audio_id>", methods=["DELETE"])
@admin_required
def delete_audio(audio_id):
    audio = AudioFile.query.get_or_404(audio_id)
    file_path = os.path.join(current_app.config["UPLOAD_FOLDER"], "audio", audio.filename)
    if os.path.exists(file_path):
        os.remove(file_path)
    db.session.delete(audio)
    db.session.commit()
    return jsonify({"message": "Audio deleted"}), 200

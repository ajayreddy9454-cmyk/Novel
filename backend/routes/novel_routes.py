import re
from flask import Blueprint, request, jsonify
from extensions import db
from models import Novel
from auth import admin_required, get_current_user

novel_bp = Blueprint("novels", __name__, url_prefix="/api/novels")


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return slug or "novel"


@novel_bp.route("", methods=["GET"])
def list_novels():
    user = get_current_user()
    is_admin = user and user.role == "admin"
    include_all = request.args.get("all") == "true" and is_admin

    query = Novel.query
    if not include_all:
        query = query.filter(Novel.status == "published")

    genre = request.args.get("genre")
    if genre and genre != "All":
        query = query.filter(Novel.genre == genre)

    novels = query.order_by(Novel.display_order.asc(), Novel.created_at.desc()).all()
    return jsonify({"novels": [n.to_dict() for n in novels]}), 200


@novel_bp.route("/<int:novel_id>", methods=["GET"])
def get_novel(novel_id):
    user = get_current_user()
    is_admin = user and user.role == "admin"

    novel = Novel.query.get_or_404(novel_id)
    if novel.status != "published" and not is_admin:
        return jsonify({"error": "Novel not found"}), 404

    data = novel.to_dict(include_seasons=True)
    # Note: Empty/draft episodes remain visible as "Coming Soon" per requirements,
    # but their content is never exposed to readers via episode detail routes.
    return jsonify({"novel": data}), 200


@novel_bp.route("", methods=["POST"])
@admin_required
def create_novel():
    data = request.get_json() or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Novel title is required"}), 400

    base_slug = slugify(title)
    slug = base_slug
    counter = 1
    while Novel.query.filter_by(slug=slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    max_order = db.session.query(db.func.max(Novel.display_order)).scalar() or 0

    novel = Novel(
        title=title,
        slug=slug,
        cover_image=data.get("cover_image") or "/images/cover-crown-of-ashes.png",
        description=data.get("description") or "",
        genre=data.get("genre") or "Historical Fantasy",
        author_name=data.get("author_name") or "The Royal Chronicler",
        status=data.get("status") or "published",
        is_featured=bool(data.get("is_featured", False)),
        display_order=data.get("display_order", max_order + 1),
    )
    if novel.is_featured:
        Novel.query.update({Novel.is_featured: False})

    db.session.add(novel)
    db.session.commit()
    return jsonify({"novel": novel.to_dict()}), 201


@novel_bp.route("/<int:novel_id>", methods=["PUT"])
@admin_required
def update_novel(novel_id):
    novel = Novel.query.get_or_404(novel_id)
    data = request.get_json() or {}

    for field in ["title", "cover_image", "description", "genre", "author_name", "status", "display_order"]:
        if field in data:
            setattr(novel, field, data[field])

    if "is_featured" in data:
        if data["is_featured"]:
            Novel.query.filter(Novel.id != novel.id).update({Novel.is_featured: False})
        novel.is_featured = bool(data["is_featured"])

    db.session.commit()
    return jsonify({"novel": novel.to_dict()}), 200


@novel_bp.route("/<int:novel_id>", methods=["DELETE"])
@admin_required
def delete_novel(novel_id):
    novel = Novel.query.get_or_404(novel_id)
    db.session.delete(novel)
    db.session.commit()
    return jsonify({"message": "Novel deleted"}), 200

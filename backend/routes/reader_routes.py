from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, g
from extensions import db
from models import (
    Novel, Season, Episode, Bookmark, ReadingProgress,
    Comment, Setting, MediaFile, AudioFile
)
from auth import login_required, admin_required, get_current_user

reader_bp = Blueprint("reader", __name__, url_prefix="/api")


@reader_bp.route("/search", methods=["GET"])
def global_search():
    q = (request.args.get("q") or "").strip()
    if not q:
        return jsonify({"novels": [], "episodes": []}), 200

    like = f"%{q}%"
    novels = (
        Novel.query.filter(
            Novel.status == "published",
            (Novel.title.ilike(like)) | (Novel.description.ilike(like)) | (Novel.genre.ilike(like)),
        )
        .limit(10)
        .all()
    )
    episodes = (
        Episode.query.join(Novel, Episode.novel_id == Novel.id)
        .filter(
            Episode.status == "published",
            Novel.status == "published",
            (Episode.title.ilike(like)) | (Episode.summary.ilike(like)),
        )
        .limit(15)
        .all()
    )
    ep_list = []
    for ep in episodes:
        d = ep.to_dict()
        d["novel_title"] = ep.season.novel.title if ep.season and ep.season.novel else ""
        d["season_number"] = ep.season.season_number if ep.season else 1
        ep_list.append(d)

    return jsonify({
        "novels": [n.to_dict() for n in novels],
        "episodes": ep_list,
    }), 200


@reader_bp.route("/reader/bookmarks", methods=["GET"])
@login_required
def list_bookmarks():
    bms = Bookmark.query.filter_by(user_id=g.current_user.id).order_by(Bookmark.created_at.desc()).all()
    items = []
    for bm in bms:
        ep = Episode.query.get(bm.episode_id)
        if ep and (ep.status == "published" or g.current_user.role == "admin"):
            d = ep.to_dict()
            d["novel_title"] = ep.season.novel.title if ep.season and ep.season.novel else ""
            d["novel_cover"] = ep.season.novel.cover_image if ep.season and ep.season.novel else ""
            d["season_number"] = ep.season.season_number if ep.season else 1
            d["bookmarked_at"] = bm.created_at.isoformat() if bm.created_at else None
            items.append(d)
    return jsonify({"bookmarks": items}), 200


@reader_bp.route("/reader/bookmarks/<int:episode_id>", methods=["POST"])
@login_required
def toggle_bookmark(episode_id):
    Episode.query.get_or_404(episode_id)
    existing = Bookmark.query.filter_by(user_id=g.current_user.id, episode_id=episode_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
        return jsonify({"bookmarked": False}), 200
    bm = Bookmark(user_id=g.current_user.id, episode_id=episode_id)
    db.session.add(bm)
    db.session.commit()
    return jsonify({"bookmarked": True}), 201


@reader_bp.route("/reader/progress", methods=["GET"])
@login_required
def get_reading_history():
    rows = (
        ReadingProgress.query.filter_by(user_id=g.current_user.id)
        .order_by(ReadingProgress.last_read_at.desc())
        .all()
    )
    items = []
    for r in rows:
        novel = Novel.query.get(r.novel_id)
        ep = Episode.query.get(r.episode_id)
        if novel and ep and novel.status == "published":
            items.append({
                **r.to_dict(),
                "novel_title": novel.title,
                "novel_cover": novel.cover_image,
                "episode_title": ep.title,
                "episode_number": ep.episode_number,
                "season_number": ep.season.season_number if ep.season else 1,
            })
    return jsonify({"history": items}), 200


@reader_bp.route("/reader/progress", methods=["POST"])
@login_required
def save_reading_progress():
    data = request.get_json() or {}
    novel_id = data.get("novel_id")
    episode_id = data.get("episode_id")
    progress_percent = float(data.get("progress_percent", 0))
    if not novel_id or not episode_id:
        return jsonify({"error": "novel_id and episode_id are required"}), 400

    row = ReadingProgress.query.filter_by(user_id=g.current_user.id, novel_id=novel_id).first()
    if not row:
        row = ReadingProgress(
            user_id=g.current_user.id,
            novel_id=novel_id,
            episode_id=episode_id,
            progress_percent=progress_percent,
        )
        db.session.add(row)
    else:
        row.episode_id = episode_id
        row.progress_percent = max(0.0, min(100.0, progress_percent))
        row.last_read_at = datetime.now(timezone.utc)

    db.session.commit()
    return jsonify({"progress": row.to_dict()}), 200


@reader_bp.route("/episodes/<int:episode_id>/comments", methods=["GET"])
def list_comments(episode_id):
    user = get_current_user()
    is_admin = user and user.role == "admin"
    q = Comment.query.filter_by(episode_id=episode_id)
    if not is_admin:
        q = q.filter_by(is_approved=True)
    comments = q.order_by(Comment.created_at.desc()).all()
    return jsonify({"comments": [c.to_dict() for c in comments]}), 200


@reader_bp.route("/episodes/<int:episode_id>/comments", methods=["POST"])
@login_required
def add_comment(episode_id):
    Episode.query.get_or_404(episode_id)
    data = request.get_json() or {}
    body = (data.get("body") or "").strip()
    if not body:
        return jsonify({"error": "Comment cannot be empty"}), 400
    c = Comment(episode_id=episode_id, user_id=g.current_user.id, body=body, is_approved=True)
    db.session.add(c)
    db.session.commit()
    return jsonify({"comment": c.to_dict()}), 201


@reader_bp.route("/comments/<int:comment_id>", methods=["DELETE"])
@admin_required
def delete_comment(comment_id):
    c = Comment.query.get_or_404(comment_id)
    db.session.delete(c)
    db.session.commit()
    return jsonify({"message": "Comment deleted"}), 200


@reader_bp.route("/settings", methods=["GET"])
def get_settings():
    rows = Setting.query.all()
    result = {r.key: r.value for r in rows}
    return jsonify({"settings": result}), 200


@reader_bp.route("/settings", methods=["PUT"])
@admin_required
def update_settings():
    data = request.get_json() or {}
    for key, val in data.items():
        row = Setting.query.filter_by(key=key).first()
        if not row:
            row = Setting(key=key, value=val)
            db.session.add(row)
        else:
            row.value = val
    db.session.commit()
    return jsonify({"settings": {r.key: r.value for r in Setting.query.all()}}), 200


@reader_bp.route("/admin/stats", methods=["GET"])
@admin_required
def admin_stats():
    total_novels = Novel.query.count()
    total_seasons = Season.query.count()
    total_episodes = Episode.query.count()
    published_episodes = Episode.query.filter_by(status="published").count()
    draft_episodes = Episode.query.filter(Episode.status != "published").count()
    total_words = db.session.query(db.func.sum(Episode.word_count)).scalar() or 0
    last_ep = Episode.query.order_by(Episode.updated_at.desc()).first()

    return jsonify({
        "stats": {
            "total_novels": total_novels,
            "total_seasons": total_seasons,
            "total_episodes": total_episodes,
            "published_episodes": published_episodes,
            "draft_episodes": draft_episodes,
            "total_words": int(total_words),
            "media_count": MediaFile.query.count(),
            "audio_count": AudioFile.query.count(),
            "last_edited_episode": last_ep.to_dict() if last_ep else None,
        }
    }), 200


@reader_bp.route("/admin/backup", methods=["GET"])
@admin_required
def export_backup():
    novels = [n.to_dict(include_seasons=True) for n in Novel.query.all()]
    for n in novels:
        for s in n.get("seasons", []):
            for ep in s.get("episodes", []):
                ep_obj = Episode.query.get(ep["id"])
                if ep_obj and ep_obj.content:
                    ep["content"] = ep_obj.content.to_dict()
    settings = {r.key: r.value for r in Setting.query.all()}
    return jsonify({
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "novels": novels,
        "settings": settings,
    }), 200

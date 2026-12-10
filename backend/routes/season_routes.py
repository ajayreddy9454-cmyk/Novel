from flask import Blueprint, request, jsonify
from extensions import db
from models import Novel, Season, Episode, EpisodeContent
from auth import admin_required

season_bp = Blueprint("seasons", __name__, url_prefix="/api/seasons")


@season_bp.route("", methods=["POST"])
@admin_required
def create_season():
    data = request.get_json() or {}
    novel_id = data.get("novel_id")
    if not novel_id:
        return jsonify({"error": "novel_id is required"}), 400

    novel = Novel.query.get_or_404(novel_id)
    existing_max = (
        db.session.query(db.func.max(Season.season_number))
        .filter_by(novel_id=novel.id)
        .scalar()
        or 0
    )
    season_number = int(data.get("season_number") or (existing_max + 1))
    episode_count = int(data.get("episode_count", 10))
    episode_count = max(0, min(episode_count, 100))

    season = Season(
        novel_id=novel.id,
        season_number=season_number,
        title=(data.get("title") or f"Season {season_number}").strip(),
        description=data.get("description") or "",
    )
    db.session.add(season)
    db.session.flush()

    # Automatically create empty episodes (default 10)
    for i in range(1, episode_count + 1):
        ep = Episode(
            season_id=season.id,
            novel_id=novel.id,
            episode_number=i,
            display_order=i,
            title=f"Episode {i:02d}",
            status="draft",
        )
        db.session.add(ep)
        db.session.flush()
        content = EpisodeContent(
            episode_id=ep.id,
            content_json={"type": "doc", "content": [{"type": "paragraph"}]},
            content_html="<p></p>",
            plain_text="",
        )
        db.session.add(content)

    db.session.commit()
    return jsonify({"season": season.to_dict(include_episodes=True)}), 201


@season_bp.route("/<int:season_id>", methods=["PUT"])
@admin_required
def update_season(season_id):
    season = Season.query.get_or_404(season_id)
    data = request.get_json() or {}
    if "title" in data:
        season.title = data["title"]
    if "description" in data:
        season.description = data["description"]
    if "season_number" in data:
        season.season_number = int(data["season_number"])
    db.session.commit()
    return jsonify({"season": season.to_dict(include_episodes=True)}), 200


@season_bp.route("/<int:season_id>", methods=["DELETE"])
@admin_required
def delete_season(season_id):
    season = Season.query.get_or_404(season_id)
    db.session.delete(season)
    db.session.commit()
    return jsonify({"message": "Season deleted"}), 200

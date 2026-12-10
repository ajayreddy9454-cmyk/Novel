import io
import re
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, send_file
from extensions import db
from models import Episode, EpisodeContent, Season, Novel
from auth import admin_required, get_current_user

episode_bp = Blueprint("episodes", __name__, url_prefix="/api/episodes")


def extract_text_from_tiptap(node):
    if not isinstance(node, dict):
        return ""
    if node.get("type") == "text":
        return node.get("text", "")
    parts = []
    for child in node.get("content", []):
        parts.append(extract_text_from_tiptap(child))
    sep = "\n" if node.get("type") in {"paragraph", "heading", "blockquote", "listItem"} else ""
    return sep.join(p for p in parts if p)


@episode_bp.route("/recent", methods=["GET"])
def recent_episodes():
    limit = min(int(request.args.get("limit", 6)), 20)
    episodes = (
        Episode.query.join(Novel, Episode.novel_id == Novel.id)
        .filter(Episode.status == "published", Novel.status == "published")
        .order_by(Episode.published_at.desc(), Episode.updated_at.desc())
        .limit(limit)
        .all()
    )
    results = []
    for ep in episodes:
        d = ep.to_dict()
        d["novel_title"] = ep.season.novel.title if ep.season and ep.season.novel else ""
        d["season_number"] = ep.season.season_number if ep.season else 1
        results.append(d)
    return jsonify({"episodes": results}), 200


@episode_bp.route("/<int:episode_id>", methods=["GET"])
def get_episode(episode_id):
    user = get_current_user()
    is_admin = user and user.role == "admin"

    ep = Episode.query.get_or_404(episode_id)
    if ep.status != "published" and not is_admin:
        return jsonify({"error": "This chronicle has not yet been unveiled."}), 403

    data = ep.to_dict(include_content=True)
    season = ep.season
    novel = season.novel if season else None

    # Find previous and next published episodes (or all if admin)
    if novel:
        all_eps = (
            Episode.query.join(Season, Episode.season_id == Season.id)
            .filter(Episode.novel_id == novel.id)
            .order_by(Season.season_number.asc(), Episode.display_order.asc(), Episode.episode_number.asc())
            .all()
        )
        nav_eps = all_eps if is_admin else [e for e in all_eps if e.status == "published"]
        idx = next((i for i, e in enumerate(nav_eps) if e.id == ep.id), None)
        data["prev_episode_id"] = nav_eps[idx - 1].id if idx is not None and idx > 0 else None
        data["next_episode_id"] = nav_eps[idx + 1].id if idx is not None and idx + 1 < len(nav_eps) else None
        data["novel"] = novel.to_dict()
        data["season"] = season.to_dict()

    return jsonify({"episode": data}), 200


@episode_bp.route("", methods=["POST"])
@admin_required
def create_episode():
    data = request.get_json() or {}
    season_id = data.get("season_id")
    if not season_id:
        return jsonify({"error": "season_id is required"}), 400

    season = Season.query.get_or_404(season_id)
    max_num = (
        db.session.query(db.func.max(Episode.episode_number))
        .filter_by(season_id=season.id)
        .scalar()
        or 0
    )
    max_order = (
        db.session.query(db.func.max(Episode.display_order))
        .filter_by(season_id=season.id)
        .scalar()
        or 0
    )
    ep_num = int(data.get("episode_number") or (max_num + 1))

    ep = Episode(
        season_id=season.id,
        novel_id=season.novel_id,
        episode_number=ep_num,
        custom_number_label=data.get("custom_number_label"),
        display_order=max_order + 1,
        title=(data.get("title") or f"Episode {ep_num:02d}").strip(),
        summary=data.get("summary") or "",
        thumbnail_url=data.get("thumbnail_url"),
        status=data.get("status") or "draft",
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
    return jsonify({"episode": ep.to_dict(include_content=True)}), 201


@episode_bp.route("/<int:episode_id>", methods=["PUT"])
@admin_required
def update_episode(episode_id):
    ep = Episode.query.get_or_404(episode_id)
    data = request.get_json() or {}

    for field in [
        "title",
        "summary",
        "thumbnail_url",
        "episode_number",
        "custom_number_label",
        "display_order",
        "audio_file_id",
        "audio_volume",
        "audio_autoplay",
        "audio_loop",
    ]:
        if field in data:
            setattr(ep, field, data[field])

    if "status" in data:
        new_status = data["status"]
        if new_status == "published" and ep.status != "published" and not ep.published_at:
            ep.published_at = datetime.now(timezone.utc)
        ep.status = new_status

    if "scheduled_at" in data and data["scheduled_at"]:
        try:
            ep.scheduled_at = datetime.fromisoformat(data["scheduled_at"].replace("Z", "+00:00"))
        except ValueError:
            pass

    db.session.commit()
    return jsonify({"episode": ep.to_dict(include_content=True)}), 200


@episode_bp.route("/<int:episode_id>/content", methods=["PUT"])
@admin_required
def save_episode_content(episode_id):
    ep = Episode.query.get_or_404(episode_id)
    data = request.get_json() or {}

    content_json = data.get("content_json")
    content_html = data.get("content_html", "")
    plain_text = data.get("plain_text")

    if plain_text is None and isinstance(content_json, dict):
        plain_text = extract_text_from_tiptap(content_json)

    words = len(re.findall(r"\b\w+\b", plain_text or ""))
    ep.word_count = words
    ep.reading_time_minutes = max(1, round(words / 220))

    if "title" in data and data["title"].strip():
        ep.title = data["title"].strip()

    if not ep.content:
        ep.content = EpisodeContent(episode_id=ep.id)
        db.session.add(ep.content)

    if content_json is not None:
        ep.content.content_json = content_json
    ep.content.content_html = content_html
    ep.content.plain_text = plain_text or ""

    db.session.commit()
    return jsonify({
        "episode": ep.to_dict(include_content=True),
        "saved_at": datetime.now(timezone.utc).isoformat(),
    }), 200


@episode_bp.route("/reorder", methods=["PUT"])
@admin_required
def reorder_episodes():
    data = request.get_json() or {}
    ordered_ids = data.get("episode_ids", [])
    for idx, ep_id in enumerate(ordered_ids, start=1):
        ep = Episode.query.get(ep_id)
        if ep:
            ep.display_order = idx
    db.session.commit()
    return jsonify({"message": "Episodes reordered"}), 200


@episode_bp.route("/<int:episode_id>", methods=["DELETE"])
@admin_required
def delete_episode(episode_id):
    ep = Episode.query.get_or_404(episode_id)
    db.session.delete(ep)
    db.session.commit()
    return jsonify({"message": "Episode deleted"}), 200


def _render_tiptap_to_pdf_flowables(content_json, styles):
    from reportlab.platypus import Paragraph, Spacer, PageBreak
    flowables = []
    if not isinstance(content_json, dict):
        return flowables

    for node in content_json.get("content", []):
        ntype = node.get("type")
        if ntype == "pageBreak":
            flowables.append(PageBreak())
        elif ntype == "heading":
            txt = extract_text_from_tiptap(node)
            if txt.strip():
                flowables.append(Paragraph(txt, styles["Heading2"]))
                flowables.append(Spacer(1, 8))
        elif ntype == "paragraph":
            txt = extract_text_from_tiptap(node)
            if txt.strip():
                flowables.append(Paragraph(txt, styles["BodyText"]))
                flowables.append(Spacer(1, 8))
        elif ntype == "storyImage":
            cap = node.get("attrs", {}).get("caption") or node.get("attrs", {}).get("alt") or "Illustration"
            flowables.append(Paragraph(f"<i>[Illustration: {cap}]</i>", styles["Italic"]))
            flowables.append(Spacer(1, 10))
        elif ntype in {"bulletList", "orderedList"}:
            for item in node.get("content", []):
                txt = extract_text_from_tiptap(item)
                if txt.strip():
                    flowables.append(Paragraph(f"• {txt}", styles["BodyText"]))
            flowables.append(Spacer(1, 6))
    return flowables


@episode_bp.route("/<int:episode_id>/export/pdf", methods=["GET"])
def export_episode_pdf(episode_id):
    user = get_current_user()
    is_admin = user and user.role == "admin"
    ep = Episode.query.get_or_404(episode_id)
    if ep.status != "published" and not is_admin:
        return jsonify({"error": "Episode not published"}), 403

    from reportlab.lib.pagesizes import LETTER
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=LETTER, title=ep.title)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(ep.season.novel.title if ep.season and ep.season.novel else "STORYVERSE", styles["Heading3"]),
        Paragraph(ep.title, styles["Title"]),
        Spacer(1, 18),
    ]
    if ep.content and ep.content.content_json:
        story.extend(_render_tiptap_to_pdf_flowables(ep.content.content_json, styles))
    doc.build(story)
    buffer.seek(0)
    filename = f"episode-{ep.episode_number:02d}.pdf"
    return send_file(buffer, as_attachment=True, download_name=filename, mimetype="application/pdf")


@episode_bp.route("/<int:episode_id>/export/docx", methods=["GET"])
def export_episode_docx(episode_id):
    user = get_current_user()
    is_admin = user and user.role == "admin"
    ep = Episode.query.get_or_404(episode_id)
    if ep.status != "published" and not is_admin:
        return jsonify({"error": "Episode not published"}), 403

    from docx import Document

    doc = Document()
    if ep.season and ep.season.novel:
        doc.add_heading(ep.season.novel.title, level=2)
    doc.add_heading(ep.title, level=1)

    content_json = ep.content.content_json if ep.content else {}
    for node in (content_json or {}).get("content", []):
        ntype = node.get("type")
        if ntype == "pageBreak":
            doc.add_page_break()
        elif ntype == "heading":
            level = node.get("attrs", {}).get("level", 2)
            doc.add_heading(extract_text_from_tiptap(node), level=min(max(level, 1), 4))
        elif ntype == "paragraph":
            txt = extract_text_from_tiptap(node)
            if txt.strip():
                doc.add_paragraph(txt)
        elif ntype == "storyImage":
            cap = node.get("attrs", {}).get("caption") or node.get("attrs", {}).get("alt") or "Illustration"
            doc.add_paragraph(f"[Illustration: {cap}]")

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    filename = f"episode-{ep.episode_number:02d}.docx"
    return send_file(
        buffer,
        as_attachment=True,
        download_name=filename,
        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


@episode_bp.route("/novel/<int:novel_id>/export/pdf", methods=["GET"])
def export_novel_pdf(novel_id):
    user = get_current_user()
    is_admin = user and user.role == "admin"
    novel = Novel.query.get_or_404(novel_id)
    if novel.status != "published" and not is_admin:
        return jsonify({"error": "Novel not found"}), 404

    from reportlab.lib.pagesizes import LETTER
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=LETTER, title=novel.title)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(novel.title, styles["Title"]),
        Paragraph(f"By {novel.author_name}", styles["Heading3"]),
        Spacer(1, 14),
        Paragraph(novel.description or "", styles["BodyText"]),
        PageBreak(),
    ]

    for season in sorted(novel.seasons, key=lambda s: s.season_number):
        story.append(Paragraph(season.title or f"Season {season.season_number}", styles["Heading1"]))
        story.append(Spacer(1, 12))
        for ep in sorted(season.episodes, key=lambda e: (e.display_order, e.episode_number)):
            if ep.status != "published" and not is_admin:
                continue
            story.append(Paragraph(ep.title, styles["Heading2"]))
            story.append(Spacer(1, 8))
            if ep.content and ep.content.content_json:
                story.extend(_render_tiptap_to_pdf_flowables(ep.content.content_json, styles))
            story.append(PageBreak())

    doc.build(story)
    buffer.seek(0)
    return send_file(buffer, as_attachment=True, download_name=f"{novel.slug}.pdf", mimetype="application/pdf")

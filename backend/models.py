from datetime import datetime, timezone
from extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="reader")  # 'admin' or 'reader'
    display_name = db.Column(db.String(120), nullable=True)
    avatar_url = db.Column(db.String(500), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    bookmarks = db.relationship("Bookmark", backref="user", lazy=True, cascade="all, delete-orphan")
    reading_progress = db.relationship("ReadingProgress", backref="user", lazy=True, cascade="all, delete-orphan")
    comments = db.relationship("Comment", backref="user", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "role": self.role,
            "display_name": self.display_name or self.username,
            "avatar_url": self.avatar_url,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Novel(db.Model):
    __tablename__ = "novels"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    slug = db.Column(db.String(220), unique=True, nullable=False)
    cover_image = db.Column(db.String(500), nullable=True)
    description = db.Column(db.Text, nullable=True)
    genre = db.Column(db.String(100), nullable=False, default="Historical Fantasy")
    author_name = db.Column(db.String(120), nullable=False, default="The Royal Chronicler")
    status = db.Column(db.String(30), nullable=False, default="published")  # 'draft', 'published', 'archived'
    is_featured = db.Column(db.Boolean, default=False)
    display_order = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    seasons = db.relationship(
        "Season",
        backref="novel",
        lazy=True,
        order_by="Season.season_number",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_seasons=False):
        seasons_list = sorted(self.seasons, key=lambda s: s.season_number)
        total_episodes = sum(len(s.episodes) for s in seasons_list)
        published_episodes = sum(
            1 for s in seasons_list for e in s.episodes if e.status == "published"
        )
        data = {
            "id": self.id,
            "title": self.title,
            "slug": self.slug,
            "cover_image": self.cover_image,
            "description": self.description,
            "genre": self.genre,
            "author_name": self.author_name,
            "status": self.status,
            "is_featured": self.is_featured,
            "display_order": self.display_order,
            "season_count": len(seasons_list),
            "episode_count": total_episodes,
            "published_episode_count": published_episodes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_seasons:
            data["seasons"] = [s.to_dict(include_episodes=True) for s in seasons_list]
        return data


class Season(db.Model):
    __tablename__ = "seasons"

    id = db.Column(db.Integer, primary_key=True)
    novel_id = db.Column(db.Integer, db.ForeignKey("novels.id"), nullable=False)
    season_number = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(200), nullable=True)
    description = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    episodes = db.relationship(
        "Episode",
        backref="season",
        lazy=True,
        order_by="Episode.display_order, Episode.episode_number",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_episodes=False):
        eps = sorted(self.episodes, key=lambda e: (e.display_order, e.episode_number))
        data = {
            "id": self.id,
            "novel_id": self.novel_id,
            "season_number": self.season_number,
            "title": self.title or f"Season {self.season_number}",
            "description": self.description,
            "episode_count": len(eps),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_episodes:
            data["episodes"] = [e.to_dict() for e in eps]
        return data


class AudioFile(db.Model):
    __tablename__ = "audio_files"

    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    original_name = db.Column(db.String(255), nullable=False)
    url = db.Column(db.String(500), nullable=False)
    mime_type = db.Column(db.String(100), nullable=True)
    size_bytes = db.Column(db.Integer, default=0)
    duration_seconds = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "filename": self.filename,
            "original_name": self.original_name,
            "url": self.url,
            "mime_type": self.mime_type,
            "size_bytes": self.size_bytes,
            "duration_seconds": self.duration_seconds,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class MediaFile(db.Model):
    __tablename__ = "media_files"

    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    original_name = db.Column(db.String(255), nullable=False)
    url = db.Column(db.String(500), nullable=False)
    category = db.Column(db.String(50), default="story_image")  # 'story_image', 'novel_cover', 'episode_cover'
    mime_type = db.Column(db.String(100), nullable=True)
    size_bytes = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "filename": self.filename,
            "original_name": self.original_name,
            "url": self.url,
            "category": self.category,
            "mime_type": self.mime_type,
            "size_bytes": self.size_bytes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Episode(db.Model):
    __tablename__ = "episodes"

    id = db.Column(db.Integer, primary_key=True)
    season_id = db.Column(db.Integer, db.ForeignKey("seasons.id"), nullable=False)
    novel_id = db.Column(db.Integer, db.ForeignKey("novels.id"), nullable=False)
    episode_number = db.Column(db.Integer, nullable=False)
    custom_number_label = db.Column(db.String(50), nullable=True)
    display_order = db.Column(db.Integer, default=0)
    title = db.Column(db.String(250), nullable=False)
    summary = db.Column(db.Text, nullable=True)
    thumbnail_url = db.Column(db.String(500), nullable=True)
    status = db.Column(db.String(30), nullable=False, default="draft")  # 'draft', 'published', 'scheduled'
    published_at = db.Column(db.DateTime(timezone=True), nullable=True)
    scheduled_at = db.Column(db.DateTime(timezone=True), nullable=True)

    # Audio settings per episode
    audio_file_id = db.Column(db.Integer, db.ForeignKey("audio_files.id"), nullable=True)
    audio_volume = db.Column(db.Float, default=0.5)
    audio_autoplay = db.Column(db.Boolean, default=False)
    audio_loop = db.Column(db.Boolean, default=True)

    word_count = db.Column(db.Integer, default=0)
    reading_time_minutes = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    content = db.relationship("EpisodeContent", backref="episode", uselist=False, cascade="all, delete-orphan")
    audio_file = db.relationship("AudioFile", lazy=True)
    bookmarks = db.relationship("Bookmark", backref="episode", lazy=True, cascade="all, delete-orphan")
    comments = db.relationship("Comment", backref="episode", lazy=True, cascade="all, delete-orphan")

    def to_dict(self, include_content=False):
        data = {
            "id": self.id,
            "season_id": self.season_id,
            "novel_id": self.novel_id,
            "episode_number": self.episode_number,
            "custom_number_label": self.custom_number_label,
            "display_order": self.display_order,
            "title": self.title,
            "summary": self.summary,
            "thumbnail_url": self.thumbnail_url,
            "status": self.status,
            "published_at": self.published_at.isoformat() if self.published_at else None,
            "scheduled_at": self.scheduled_at.isoformat() if self.scheduled_at else None,
            "audio_file_id": self.audio_file_id,
            "audio_file": self.audio_file.to_dict() if self.audio_file else None,
            "audio_volume": self.audio_volume,
            "audio_autoplay": self.audio_autoplay,
            "audio_loop": self.audio_loop,
            "word_count": self.word_count,
            "reading_time_minutes": self.reading_time_minutes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_content and self.content:
            data["content"] = self.content.to_dict()
        return data


class EpisodeContent(db.Model):
    __tablename__ = "episode_contents"

    id = db.Column(db.Integer, primary_key=True)
    episode_id = db.Column(db.Integer, db.ForeignKey("episodes.id"), unique=True, nullable=False)
    content_json = db.Column(db.JSON, nullable=False, default=dict)
    content_html = db.Column(db.Text, nullable=True)
    plain_text = db.Column(db.Text, nullable=True)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "episode_id": self.episode_id,
            "content_json": self.content_json,
            "content_html": self.content_html,
            "plain_text": self.plain_text,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Bookmark(db.Model):
    __tablename__ = "bookmarks"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    episode_id = db.Column(db.Integer, db.ForeignKey("episodes.id"), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    __table_args__ = (db.UniqueConstraint("user_id", "episode_id", name="uq_user_episode_bookmark"),)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "episode_id": self.episode_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class ReadingProgress(db.Model):
    __tablename__ = "reading_progress"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    novel_id = db.Column(db.Integer, db.ForeignKey("novels.id"), nullable=False)
    episode_id = db.Column(db.Integer, db.ForeignKey("episodes.id"), nullable=False)
    progress_percent = db.Column(db.Float, default=0.0)
    last_read_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    __table_args__ = (db.UniqueConstraint("user_id", "novel_id", name="uq_user_novel_progress"),)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "novel_id": self.novel_id,
            "episode_id": self.episode_id,
            "progress_percent": self.progress_percent,
            "last_read_at": self.last_read_at.isoformat() if self.last_read_at else None,
        }


class Comment(db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    episode_id = db.Column(db.Integer, db.ForeignKey("episodes.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    body = db.Column(db.Text, nullable=False)
    is_approved = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "episode_id": self.episode_id,
            "user_id": self.user_id,
            "author_name": self.user.display_name or self.user.username if self.user else "Reader",
            "body": self.body,
            "is_approved": self.is_approved,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Setting(db.Model):
    __tablename__ = "settings"

    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.JSON, nullable=False, default=dict)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    def to_dict(self):
        return {"key": self.key, "value": self.value}

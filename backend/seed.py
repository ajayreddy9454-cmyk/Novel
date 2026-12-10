import os
from datetime import datetime, timezone
from extensions import db
from models import User, Novel, Season, Episode, EpisodeContent, Setting
from auth import hash_password


def _make_sample_content(title, paragraphs, image_url=None, image_caption=None):
    nodes = [
        {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": title}]}
    ]
    for idx, p in enumerate(paragraphs):
        nodes.append({"type": "paragraph", "content": [{"type": "text", "text": p}]})
        if idx == 1 and image_url:
            nodes.append({
                "type": "storyImage",
                "attrs": {
                    "src": image_url,
                    "alt": image_caption or title,
                    "caption": image_caption or "",
                    "align": "center",
                    "width": "85%",
                },
            })
        if idx == 2:
            nodes.append({"type": "pageBreak"})

    plain = "\n\n".join(paragraphs)
    return {
        "type": "doc",
        "content": nodes,
    }, plain


def seed_initial_data():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@storyverse.com").lower()
    admin_pw = os.environ.get("ADMIN_PASSWORD", "RoyalCrown2026!")

    if not User.query.filter_by(role="admin").first():
        admin = User(
            username="royal_chronicler",
            email=admin_email,
            password_hash=hash_password(admin_pw),
            role="admin",
            display_name="The Royal Chronicler",
        )
        db.session.add(admin)

    if not User.query.filter_by(email="reader@storyverse.com").first():
        reader = User(
            username="lady_eleanor",
            email="reader@storyverse.com",
            password_hash=hash_password("Reader123!"),
            role="reader",
            display_name="Lady Eleanor",
        )
        db.session.add(reader)

    if not Setting.query.filter_by(key="website").first():
        db.session.add(Setting(key="website", value={
            "site_title": "STORYVERSE",
            "tagline": "Empires rise. Kingdoms fall. Legends remain.",
            "author_name": "The Royal Chronicler",
            "author_bio": "Keeper of the Obsidian Archives, chronicling forgotten dynasties, fallen crowns, and whispers echoing through ancient stone halls.",
            "comments_enabled": True,
        }))

    if Novel.query.count() == 0:
        novels_data = [
            {
                "title": "The Crown of Ashes",
                "slug": "the-crown-of-ashes",
                "cover_image": "/images/cover-crown-of-ashes.jpg",
                "genre": "Medieval Epic",
                "author_name": "The Royal Chronicler",
                "is_featured": True,
                "display_order": 1,
                "description": "When the High King falls without an heir, three rival houses descend upon the Citadel of Valenmoor—where every oath is written in ash and every throne is bought in blood.",
                "ep_titles": [
                    "The Last Ember of Valenmoor",
                    "Oaths Beneath the Iron Vault",
                    "The Crimson Envoy",
                ],
            },
            {
                "title": "The Obsidian Chronicle",
                "slug": "the-obsidian-chronicle",
                "cover_image": "/images/cover-obsidian-chronicle.jpg",
                "genre": "Dark Historical",
                "author_name": "The Royal Chronicler",
                "is_featured": False,
                "display_order": 2,
                "description": "Deep within the Forbidden Scriptorium, an apprentice scribe uncovers a sealed ledger detailing a century of erased monarchs and the silent order that guarded their secrets.",
                "ep_titles": [
                    "Ink of the First Sovereign",
                    "The Seventh Seal",
                ],
            },
            {
                "title": "Throne of Burgundy & Stone",
                "slug": "throne-of-burgundy-and-stone",
                "cover_image": "/images/cover-burgundy-throne.jpg",
                "genre": "Royal Intrigue",
                "author_name": "The Royal Chronicler",
                "is_featured": False,
                "display_order": 3,
                "description": "Behind the velvet banners of the Winter Court, Queen Isolde must outmaneuver her own council before the solstice bells toll treason.",
                "ep_titles": [
                    "Bells of the Winter Court",
                ],
            },
        ]

        sample_paragraphs = [
            "The torchlight along the eastern battlements guttered against the mountain wind, casting long, trembling shadows across the ancient flagstones. Below the parapet, the valley lay drowned in silver fog, as though the kingdom itself were holding its breath before the dawn.",
            "King Aldric had not spoken since the bells of the High Sept tolled midnight. Upon the obsidian table between us rested the broken signet—its gold filigree blackened by hearth-smoke, its crest split cleanly in two.",
            "\"Empires do not fall in a single battle,\" he murmured at last, his voice scarcely louder than the rain tapping against the leaded glass. \"They unravel in quiet rooms, one forgotten promise at a time.\"",
            "Beyond the arched doorway, the footsteps of the Crimson Guard echoed down the colonnade. Whatever lay sealed inside the royal archives could no longer wait until morning.",
        ]

        for n_info in novels_data:
            novel = Novel(
                title=n_info["title"],
                slug=n_info["slug"],
                cover_image=n_info["cover_image"],
                genre=n_info["genre"],
                author_name=n_info["author_name"],
                description=n_info["description"],
                status="published",
                is_featured=n_info["is_featured"],
                display_order=n_info["display_order"],
            )
            db.session.add(novel)
            db.session.flush()

            season1 = Season(
                novel_id=novel.id,
                season_number=1,
                title="Season I — The Gathering Storm",
                description="The opening chronicle of the realm.",
            )
            db.session.add(season1)
            db.session.flush()

            # Create 10 episodes per season (first few published, remaining as Coming Soon)
            for ep_num in range(1, 11):
                is_pub = ep_num <= len(n_info["ep_titles"])
                ep_title = n_info["ep_titles"][ep_num - 1] if is_pub else f"Episode {ep_num:02d}"
                ep = Episode(
                    season_id=season1.id,
                    novel_id=novel.id,
                    episode_number=ep_num,
                    display_order=ep_num,
                    title=ep_title,
                    summary=(
                        "Torchlight flickers over the high battlements as ancient oaths are tested."
                        if is_pub
                        else "This chapter rests within the royal archives, awaiting its hour."
                    ),
                    thumbnail_url="/images/hero-castle.jpg" if is_pub else None,
                    status="published" if is_pub else "draft",
                    published_at=datetime.now(timezone.utc) if is_pub else None,
                )
                db.session.add(ep)
                db.session.flush()

                if is_pub:
                    c_json, plain = _make_sample_content(
                        ep_title,
                        sample_paragraphs,
                        image_url="/images/hero-castle.jpg",
                        image_caption="The Citadel of Valenmoor under the midnight storm",
                    )
                    ep.word_count = len(plain.split())
                    ep.reading_time_minutes = max(1, round(ep.word_count / 200))
                    db.session.add(EpisodeContent(
                        episode_id=ep.id,
                        content_json=c_json,
                        content_html="",
                        plain_text=plain,
                    ))
                else:
                    db.session.add(EpisodeContent(
                        episode_id=ep.id,
                        content_json={"type": "doc", "content": [{"type": "paragraph"}]},
                        content_html="<p></p>",
                        plain_text="",
                    ))

    db.session.commit()

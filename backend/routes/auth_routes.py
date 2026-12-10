from flask import Blueprint, request, jsonify, g
from extensions import db
from models import User
from auth import hash_password, verify_password, create_access_token, login_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    display_name = (data.get("display_name") or username).strip()

    if not username or not email or len(password) < 6:
        return jsonify({"error": "Username, email, and a password of at least 6 characters are required"}), 400

    if User.query.filter((User.username == username) | (User.email == email)).first():
        return jsonify({"error": "Username or email already exists"}), 409

    # Never allow client to self-assign admin role
    user = User(
        username=username,
        email=email,
        password_hash=hash_password(password),
        role="reader",
        display_name=display_name,
    )
    db.session.add(user)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    identifier = (data.get("email") or data.get("username") or "").strip()
    password = data.get("password") or ""

    if not identifier or not password:
        return jsonify({"error": "Email/username and password are required"}), 400

    user = User.query.filter(
        (User.email == identifier.lower()) | (User.username == identifier)
    ).first()

    if not user or not verify_password(password, user.password_hash):
        return jsonify({"error": "Invalid credentials"}), 401

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 200


@auth_bp.route("/me", methods=["GET"])
@login_required
def me():
    return jsonify({"user": g.current_user.to_dict()}), 200


@auth_bp.route("/account", methods=["PUT"])
@login_required
def update_account():
    data = request.get_json() or {}
    user = g.current_user

    if "display_name" in data and data["display_name"].strip():
        user.display_name = data["display_name"].strip()

    if "new_password" in data and data["new_password"]:
        current_password = data.get("current_password") or ""
        if not verify_password(current_password, user.password_hash):
            return jsonify({"error": "Current password is incorrect"}), 400
        if len(data["new_password"]) < 6:
            return jsonify({"error": "New password must be at least 6 characters"}), 400
        user.password_hash = hash_password(data["new_password"])

    db.session.commit()
    return jsonify({"user": user.to_dict()}), 200

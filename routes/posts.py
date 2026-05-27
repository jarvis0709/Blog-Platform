from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.post import Post
from models.user import User
from extensions import db
from utils.validators import validate_post

posts_bp = Blueprint('posts', __name__)

@posts_bp.route('/', methods=['GET'])
def get_posts():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 9, type=int)
    search = request.args.get('q', '').strip()

    query = Post.query
    if search:
        query = query.filter(Post.title.ilike(f'%{search}%'))

    pagination = query.order_by(Post.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        'posts': [p.to_dict(include_content=False) for p in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
        'per_page': per_page
    }), 200

@posts_bp.route('/<int:post_id>', methods=['GET'])
def get_post(post_id):
    post = Post.query.get_or_404(post_id)
    return jsonify({
        'post': post.to_dict(include_content=True),
        'comments': [c.to_dict() for c in post.comments]
    }), 200

@posts_bp.route('/', methods=['POST'])
@jwt_required()
def create_post():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    errors = validate_post(data.get('title', ''), data.get('content', ''))
    if errors:
        return jsonify({'error': 'Validation failed', 'details': errors}), 400

    user_id = get_jwt_identity()
    post = Post(
        title=data['title'].strip(),
        content=data['content'].strip(),
        user_id=user_id
    )
    db.session.add(post)
    db.session.commit()

    return jsonify({
        'message': 'Post created successfully',
        'post': post.to_dict()
    }), 201

@posts_bp.route('/<int:post_id>', methods=['PUT'])
@jwt_required()
def update_post(post_id):
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    errors = validate_post(data.get('title', ''), data.get('content', ''))
    if errors:
        return jsonify({'error': 'Validation failed', 'details': errors}), 400

    user_id = get_jwt_identity()
    post = Post.query.get_or_404(post_id)

    if post.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403

    post.title = data['title'].strip()
    post.content = data['content'].strip()
    db.session.commit()

    return jsonify({
        'message': 'Post updated successfully',
        'post': post.to_dict()
    }), 200

@posts_bp.route('/<int:post_id>', methods=['DELETE'])
@jwt_required()
def delete_post(post_id):
    user_id = get_jwt_identity()
    post = Post.query.get_or_404(post_id)

    if post.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403

    db.session.delete(post)
    db.session.commit()

    return jsonify({'message': 'Post deleted successfully'}), 200

@posts_bp.route('/user/<int:user_id>', methods=['GET'])
def get_user_posts(user_id):
    user = User.query.get_or_404(user_id)
    posts = user.posts.order_by(Post.created_at.desc()).all()
    return jsonify({
        'posts': [p.to_dict(include_content=False) for p in posts]
    }), 200

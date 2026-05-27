from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.comment import Comment
from models.post import Post
from extensions import db

comments_bp = Blueprint('comments', __name__)

@comments_bp.route('/post/<int:post_id>', methods=['GET'])
def get_comments(post_id):
    post = Post.query.get_or_404(post_id)
    comments = post.comments.all()
    return jsonify({
        'comments': [c.to_dict() for c in comments]
    }), 200

@comments_bp.route('/post/<int:post_id>', methods=['POST'])
@jwt_required()
def add_comment(post_id):
    data = request.get_json()
    if not data or not data.get('content') or len(data['content'].strip()) < 1:
        return jsonify({'error': 'Comment content is required'}), 400

    post = Post.query.get_or_404(post_id)
    user_id = get_jwt_identity()

    comment = Comment(
        content=data['content'].strip(),
        user_id=user_id,
        post_id=post_id
    )
    db.session.add(comment)
    db.session.commit()

    return jsonify({
        'message': 'Comment added successfully',
        'comment': comment.to_dict()
    }), 201

@comments_bp.route('/<int:comment_id>', methods=['DELETE'])
@jwt_required()
def delete_comment(comment_id):
    user_id = get_jwt_identity()
    comment = Comment.query.get_or_404(comment_id)

    if comment.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403

    db.session.delete(comment)
    db.session.commit()

    return jsonify({'message': 'Comment deleted successfully'}), 200

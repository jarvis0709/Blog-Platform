import re

EMAIL_REGEX = re.compile(r'^[\w\.-]+@[\w\.-]+\.\w+$')

def validate_email(email):
    return bool(email and EMAIL_REGEX.match(email))

def validate_username(username):
    return bool(username and len(username.strip()) >= 3)

def validate_password(password):
    return bool(password and len(password) >= 6)

def validate_post(title, content):
    errors = {}
    if not title or len(title.strip()) < 3:
        errors['title'] = 'Title must be at least 3 characters'
    if not content or len(content.strip()) < 10:
        errors['content'] = 'Content must be at least 10 characters'
    return errors

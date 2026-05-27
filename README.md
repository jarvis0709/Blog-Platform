# Blog Platform

A production-ready blogging platform built with Flask for internship projects.

## Features
- JWT Authentication (Register, Login, Logout)
- Create, Read, Update, Delete blog posts
- Comment system with add/delete
- Responsive modern UI with Bootstrap 5
- Toast notifications, loading states, empty states
- Docker & Docker Compose ready

## Quick Start

### Local Development
```bash
# Create virtual environment
python -m venv venv

# Activate (Linux/Mac)
source venv/bin/activate
# Activate (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the app
python app.py
```
Visit: http://localhost:5000

### Docker
```bash
docker-compose up --build -d
```
Visit: http://localhost:5000

## Deployment
- **Render**: Use the Dockerfile, set environment variables
- **Railway**: Connect repo, set `DATABASE_URL` and secrets
- **VPS**: Clone, run `docker-compose up -d`

## Environment Variables
Copy `.env.example` to `.env` and update values:
- `SECRET_KEY` - Flask secret key
- `JWT_SECRET_KEY` - JWT signing key
- `DATABASE_URL` - SQLite path (default: `sqlite:///blog.db`)

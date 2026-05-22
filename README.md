# Blog Platform

## Setup

```bash
cd backend
npm install
npm start
```

Then open `frontend/index.html` in your browser (or serve it with any static server).

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | - | Register |
| POST | /api/auth/login | - | Login |
| GET | /api/posts | - | List posts |
| GET | /api/posts/:id | - | Get post + comments |
| POST | /api/posts | ✓ | Create post |
| PUT | /api/posts/:id | ✓ | Edit post (owner) |
| DELETE | /api/posts/:id | ✓ | Delete post (owner) |
| POST | /api/posts/:id/comments | ✓ | Add comment |
| DELETE | /api/posts/:id/comments/:cid | ✓ | Delete comment (owner) |

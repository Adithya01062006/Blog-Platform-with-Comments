const router = require('express').Router();
const { run, get, all } = require('../db');
const { authenticate } = require('../middleware/auth');

router.get('/', (req, res) => {
  const posts = all(`
    SELECT p.*, u.username,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count
    FROM posts p JOIN users u ON p.user_id = u.id
    ORDER BY p.created_at DESC
  `);
  res.json(posts);
});

router.get('/:id', (req, res) => {
  const post = get(
    'SELECT p.*, u.username FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?',
    [req.params.id]
  );
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const comments = all(
    'SELECT c.*, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.post_id = ? ORDER BY c.created_at ASC',
    [req.params.id]
  );
  res.json({ ...post, comments });
});

router.post('/', authenticate, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

  const result = run(
    'INSERT INTO posts (title, content, user_id) VALUES (?, ?, ?)',
    [title, content, req.user.id]
  );
  res.status(201).json({ id: result.lastInsertRowid, title, content, username: req.user.username });
});

router.put('/:id', authenticate, (req, res) => {
  const post = get('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const { title, content } = req.body;
  run(
    'UPDATE posts SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [title || post.title, content || post.content, req.params.id]
  );
  res.json({ message: 'Post updated' });
});

router.delete('/:id', authenticate, (req, res) => {
  const post = get('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  // delete comments first (no cascade in sql.js)
  run('DELETE FROM comments WHERE post_id = ?', [req.params.id]);
  run('DELETE FROM posts WHERE id = ?', [req.params.id]);
  res.json({ message: 'Post deleted' });
});

module.exports = router;

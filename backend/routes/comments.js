const router = require('express').Router({ mergeParams: true });
const { run, get } = require('../db');
const { authenticate } = require('../middleware/auth');

router.post('/', authenticate, (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Content required' });

  const post = get('SELECT id FROM posts WHERE id = ?', [req.params.postId]);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const result = run(
    'INSERT INTO comments (content, user_id, post_id) VALUES (?, ?, ?)',
    [content, req.user.id, req.params.postId]
  );
  res.status(201).json({ id: result.lastInsertRowid, content, username: req.user.username });
});

router.delete('/:id', authenticate, (req, res) => {
  const comment = get('SELECT * FROM comments WHERE id = ?', [req.params.id]);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });
  if (comment.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  run('DELETE FROM comments WHERE id = ?', [req.params.id]);
  res.json({ message: 'Comment deleted' });
});

module.exports = router;

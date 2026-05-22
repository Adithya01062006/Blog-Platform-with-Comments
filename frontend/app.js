const API = 'http://localhost:3001/api';

// --- State ---
let token = localStorage.getItem('token');
let currentUser = localStorage.getItem('username');
let currentPostId = null;

// --- Init ---
updateNav();
showPage('home');

function updateNav() {
  if (token) {
    document.getElementById('nav-auth').style.display = 'none';
    document.getElementById('nav-user').style.display = 'flex';
    document.getElementById('nav-username').textContent = currentUser;
  } else {
    document.getElementById('nav-auth').style.display = 'flex';
    document.getElementById('nav-user').style.display = 'none';
  }
}

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  hideError();
  if (page === 'home') { document.getElementById('page-home').style.display = 'block'; loadPosts(); }
  else if (page === 'login') document.getElementById('page-login').style.display = 'block';
  else if (page === 'register') document.getElementById('page-register').style.display = 'block';
  else if (page === 'new-post') {
    if (!token) return showPage('login');
    document.getElementById('page-new-post').style.display = 'block';
    document.getElementById('post-form-title').textContent = 'New Post';
    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
    document.getElementById('edit-post-id').value = '';
  }
}

// --- Auth ---
async function register(e) {
  e.preventDefault();
  const res = await api('POST', '/auth/register', {
    username: val('reg-username'), email: val('reg-email'), password: val('reg-password')
  });
  if (res.token) { saveAuth(res); showPage('home'); }
  else showError(res.error);
}

async function login(e) {
  e.preventDefault();
  const res = await api('POST', '/auth/login', { email: val('login-email'), password: val('login-password') });
  if (res.token) { saveAuth(res); showPage('home'); }
  else showError(res.error);
}

function logout() {
  token = null; currentUser = null;
  localStorage.removeItem('token'); localStorage.removeItem('username');
  updateNav(); showPage('home');
}

function saveAuth(res) {
  token = res.token; currentUser = res.username;
  localStorage.setItem('token', token); localStorage.setItem('username', currentUser);
  updateNav();
}

// --- Posts ---
async function loadPosts() {
  const posts = await api('GET', '/posts');
  const el = document.getElementById('posts-list');
  if (!posts.length) { el.innerHTML = '<p>No posts yet. Be the first!</p>'; return; }
  el.innerHTML = posts.map(p => `
    <div class="post-card" onclick="loadPost(${p.id})">
      <h3>${esc(p.title)}</h3>
      <div class="post-meta">by ${esc(p.username)} &bull; ${date(p.created_at)} &bull; ${p.comment_count} comment(s)</div>
      <div class="post-excerpt">${esc(p.content).substring(0, 160)}${p.content.length > 160 ? '...' : ''}</div>
      ${currentUser === p.username ? `
        <div class="post-actions" onclick="event.stopPropagation()">
          <button onclick="editPost(${p.id}, \`${esc(p.title)}\`, \`${esc(p.content)}\`)">Edit</button>
          <button class="btn-delete" onclick="deletePost(${p.id})">Delete</button>
        </div>` : ''}
    </div>`).join('');
}

async function loadPost(id) {
  currentPostId = id;
  const post = await api('GET', `/posts/${id}`);
  document.getElementById('page-home').style.display = 'none';
  document.getElementById('page-post').style.display = 'block';

  document.getElementById('post-detail').innerHTML = `
    <h1>${esc(post.title)}</h1>
    <div class="post-meta">by ${esc(post.username)} &bull; ${date(post.created_at)}</div>
    <p>${esc(post.content)}</p>
    ${currentUser === post.username ? `
      <div class="post-actions" style="margin-top:16px">
        <button onclick="editPost(${post.id}, \`${esc(post.title)}\`, \`${esc(post.content)}\`)">Edit</button>
        <button class="btn-delete" onclick="deletePost(${post.id})">Delete</button>
      </div>` : ''}
  `;

  renderComments(post.comments);
}

function renderComments(comments) {
  const sec = document.getElementById('comments-section');
  const commentList = comments.map(c => `
    <div class="comment">
      <div class="comment-meta">${esc(c.username)} &bull; ${date(c.created_at)}
        ${currentUser === c.username ? `<button class="comment-del" onclick="deleteComment(${c.id})">Delete</button>` : ''}
      </div>
      <div>${esc(c.content)}</div>
    </div>`).join('') || '<p style="color:#888;font-size:.9rem">No comments yet.</p>';

  sec.innerHTML = `
    <h3>Comments (${comments.length})</h3>
    ${commentList}
    ${token ? `
      <div id="comment-form">
        <input id="comment-input" placeholder="Add a comment..." />
        <button onclick="addComment()">Post</button>
      </div>` : '<p style="margin-top:12px;font-size:.9rem"><a href="#" onclick="showPage(\'login\')">Login</a> to comment.</p>'}
  `;
}

async function addComment() {
  const content = val('comment-input');
  if (!content) return;
  const res = await api('POST', `/posts/${currentPostId}/comments`, { content });
  if (res.error) return showError(res.error);
  loadPost(currentPostId);
}

async function deleteComment(id) {
  if (!confirm('Delete this comment?')) return;
  await api('DELETE', `/posts/${currentPostId}/comments/${id}`);
  loadPost(currentPostId);
}

async function submitPost(e) {
  e.preventDefault();
  const title = val('post-title'), content = val('post-content');
  const editId = val('edit-post-id');
  let res;
  if (editId) res = await api('PUT', `/posts/${editId}`, { title, content });
  else res = await api('POST', '/posts', { title, content });
  if (res.error) return showError(res.error);
  showPage('home');
}

function editPost(id, title, content) {
  if (!token) return showPage('login');
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  document.getElementById('page-new-post').style.display = 'block';
  document.getElementById('post-form-title').textContent = 'Edit Post';
  document.getElementById('post-title').value = title;
  document.getElementById('post-content').value = content;
  document.getElementById('edit-post-id').value = id;
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  await api('DELETE', `/posts/${id}`);
  showPage('home');
}

// --- Helpers ---
async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);
  try {
    const res = await fetch(API + path, opts);
    return res.json();
  } catch { return { error: 'Network error' }; }
}

function val(id) { return document.getElementById(id)?.value?.trim() || ''; }
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/`/g,'&#96;'); }
function date(d) { return new Date(d).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' }); }
function showError(msg) { const el = document.getElementById('error-msg'); el.textContent = msg; el.style.display = 'block'; }
function hideError() { document.getElementById('error-msg').style.display = 'none'; }

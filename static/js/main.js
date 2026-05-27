const API_URL = window.location.origin + '/api';
let currentUser = null;
let authToken = localStorage.getItem('token');
let userPostsData = [];
let deletePostId = null;

function showToast(message, type = 'info') {
    const toastEl = document.getElementById('liveToast');
    const toastBody = document.getElementById('toast-message');
    const toastTitle = document.getElementById('toast-title');
    const toastIcon = document.getElementById('toast-icon');

    toastBody.textContent = message;
    toastTitle.textContent = type === 'error' ? 'Error' : type === 'success' ? 'Success' : 'Info';

    const iconClass = type === 'error' ? 'bi-x-circle-fill text-danger' :
                      type === 'success' ? 'bi-check-circle-fill text-success' :
                      'bi-info-circle-fill text-primary';
    toastIcon.className = `bi ${iconClass} me-2`;

    const toast = new bootstrap.Toast(toastEl);
    toast.show();
}

async function apiRequest(endpoint, options = {}) {
    const url = `${API_URL}${endpoint}`;
    const config = {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options
    };
    if (authToken) {
        config.headers['Authorization'] = `Bearer ${authToken}`;
    }
    try {
        const response = await fetch(url, config);
        const data = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(data?.error || data?.details || `HTTP ${response.status}`);
        }
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

function updateAuthUI() {
    const navLogin = document.getElementById('nav-login');
    const navRegister = document.getElementById('nav-register');
    const navUser = document.getElementById('nav-user');
    const navDashboard = document.getElementById('nav-dashboard');
    const navProfile = document.getElementById('nav-profile');

    if (currentUser) {
        if (navLogin) navLogin.style.display = 'none';
        if (navRegister) navRegister.style.display = 'none';
        if (navUser) {
            navUser.style.display = 'block';
            document.getElementById('nav-username').textContent = currentUser.username;
        }
        if (navDashboard) navDashboard.style.display = 'block';
        if (navProfile) navProfile.style.display = 'block';
    } else {
        if (navLogin) navLogin.style.display = 'block';
        if (navRegister) navRegister.style.display = 'block';
        if (navUser) navUser.style.display = 'none';
        if (navDashboard) navDashboard.style.display = 'none';
        if (navProfile) navProfile.style.display = 'none';
    }
}

async function checkAuth() {
    authToken = localStorage.getItem('token');
    if (!authToken) {
        currentUser = null;
        updateAuthUI();
        return false;
    }
    try {
        const data = await apiRequest('/auth/me');
        currentUser = data.user;
        updateAuthUI();
        return true;
    } catch (error) {
        localStorage.removeItem('token');
        authToken = null;
        currentUser = null;
        updateAuthUI();
        return false;
    }
}

function logout() {
    localStorage.removeItem('token');
    authToken = null;
    currentUser = null;
    showToast('Logged out successfully', 'success');
    setTimeout(() => window.location.href = '/', 500);
}

async function handleLogin(e) {
    e.preventDefault();
    const form = e.target;
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }
    const btn = document.getElementById('login-btn');
    const spinner = document.getElementById('login-spinner');
    btn.disabled = true;
    spinner.classList.remove('d-none');

    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                username: document.getElementById('username').value,
                password: document.getElementById('password').value
            })
        });
        localStorage.setItem('token', data.token);
        authToken = data.token;
        currentUser = data.user;
        showToast('Login successful!', 'success');
        setTimeout(() => window.location.href = '/dashboard', 500);
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        btn.disabled = false;
        spinner.classList.add('d-none');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const form = e.target;
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }
    const btn = document.getElementById('register-btn');
    const spinner = document.getElementById('register-spinner');
    btn.disabled = true;
    spinner.classList.remove('d-none');

    try {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                username: document.getElementById('username').value,
                email: document.getElementById('email').value,
                password: document.getElementById('password').value
            })
        });
        localStorage.setItem('token', data.token);
        authToken = data.token;
        currentUser = data.user;
        showToast('Registration successful!', 'success');
        setTimeout(() => window.location.href = '/dashboard', 500);
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        btn.disabled = false;
        spinner.classList.add('d-none');
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function createPostCard(post, showActions = false) {
    const date = new Date(post.created_at).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric'
    });

    return `
        <div class="col-md-6 col-lg-4">
            <div class="card post-card h-100 shadow-sm border-0">
                <div class="card-body p-4">
                    <h5 class="card-title fw-bold mb-2">${escapeHtml(post.title)}</h5>
                    <div class="d-flex align-items-center text-muted small mb-3">
                        <i class="bi bi-person me-1"></i>${escapeHtml(post.author || 'Unknown')}
                        <span class="mx-2">&#8226;</span>
                        <i class="bi bi-calendar me-1"></i>${date}
                    </div>
                    <p class="card-text text-muted">${escapeHtml(post.content ? post.content.substring(0, 100) : '')}...</p>
                </div>
                <div class="card-footer bg-transparent border-0 px-4 pb-4 pt-0 d-flex justify-content-between align-items-center">
                    <a href="/post/${post.id}" class="btn btn-sm btn-outline-primary">Read More</a>
                    ${showActions ? `
                        <div>
                            <button class="btn btn-sm btn-outline-secondary me-1" onclick="openEditModal(${post.id})">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="confirmDeletePost(${post.id})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    ` : `<span class="text-muted small"><i class="bi bi-chat me-1"></i>${post.comments_count || 0}</span>`}
                </div>
            </div>
        </div>
    `;
}

async function loadPosts(page = 1, search = '') {
    const container = document.getElementById('posts-container');
    const empty = document.getElementById('posts-empty');
    const pagination = document.getElementById('pagination');
    if (!container) return;

    try {
        const data = await apiRequest(`/posts/?page=${page}&per_page=9&q=${encodeURIComponent(search)}`);
        if (data.posts.length === 0) {
            container.innerHTML = '';
            empty.classList.remove('d-none');
            pagination.innerHTML = '';
            return;
        }
        empty.classList.add('d-none');
        container.innerHTML = data.posts.map(p => createPostCard(p)).join('');

        let pagesHtml = '';
        if (data.pages > 1) {
            for (let i = 1; i <= data.pages; i++) {
                pagesHtml += `<li class="page-item ${i === page ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="loadPosts(${i}, '${search}'); return false;">${i}</a>
                </li>`;
            }
        }
        pagination.innerHTML = pagesHtml;
    } catch (error) {
        container.innerHTML = `<div class="col-12 text-center text-danger">Failed to load posts: ${error.message}</div>`;
    }
}

function setupSearch() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;
    let timeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => loadPosts(1, e.target.value), 300);
    });
}

async function loadDashboard() {
    try {
        const [userData, postsData] = await Promise.all([
            apiRequest('/auth/me'),
            apiRequest(`/posts/user/${currentUser.id}`)
        ]);

        document.getElementById('total-posts').textContent = userData.user.posts_count;
        document.getElementById('total-comments').textContent = userData.user.comments_count;
        document.getElementById('member-since').textContent = new Date(userData.user.created_at).toLocaleDateString();

        const container = document.getElementById('user-posts-container');
        const empty = document.getElementById('user-posts-empty');
        userPostsData = postsData.posts;

        if (postsData.posts.length === 0) {
            container.innerHTML = '';
            empty.classList.remove('d-none');
        } else {
            empty.classList.add('d-none');
            container.innerHTML = postsData.posts.map(p => createPostCard(p, true)).join('');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function handleCreatePost() {
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();

    if (title.length < 3 || content.length < 10) {
        showToast('Please fill in all fields correctly.', 'error');
        return;
    }
    const btn = document.getElementById('save-post-btn');
    const spinner = document.getElementById('create-spinner');
    btn.disabled = true;
    spinner.classList.remove('d-none');

    try {
        await apiRequest('/posts/', {
            method: 'POST',
            body: JSON.stringify({ title, content })
        });
        showToast('Post created successfully!', 'success');
        bootstrap.Modal.getInstance(document.getElementById('createPostModal')).hide();
        document.getElementById('create-post-form').reset();
        loadDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        btn.disabled = false;
        spinner.classList.add('d-none');
    }
}

function openEditModal(id) {
    const post = userPostsData.find(p => p.id === id);
    if (!post) return;
    document.getElementById('edit-post-id').value = post.id;
    document.getElementById('edit-post-title').value = post.title;
    document.getElementById('edit-post-content').value = post.content;
    new bootstrap.Modal(document.getElementById('editPostModal')).show();
}

async function handleUpdatePost() {
    const id = document.getElementById('edit-post-id').value;
    const title = document.getElementById('edit-post-title').value.trim();
    const content = document.getElementById('edit-post-content').value.trim();

    if (title.length < 3 || content.length < 10) {
        showToast('Please fill in all fields correctly.', 'error');
        return;
    }
    const btn = document.getElementById('update-post-btn');
    const spinner = document.getElementById('edit-spinner');
    btn.disabled = true;
    spinner.classList.remove('d-none');

    try {
        await apiRequest(`/posts/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ title, content })
        });
        showToast('Post updated successfully!', 'success');
        bootstrap.Modal.getInstance(document.getElementById('editPostModal')).hide();
        loadDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        btn.disabled = false;
        spinner.classList.add('d-none');
    }
}

function confirmDeletePost(id) {
    deletePostId = id;
    const modalEl = document.getElementById('deleteModal');
    const modal = new bootstrap.Modal(modalEl);
    document.getElementById('confirm-delete-btn').onclick = executeDeletePost;
    modal.show();
}

async function executeDeletePost() {
    if (!deletePostId) return;
    try {
        await apiRequest(`/posts/${deletePostId}`, { method: 'DELETE' });
        showToast('Post deleted successfully!', 'success');
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        loadDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
    deletePostId = null;
}

async function loadPostDetail(postId) {
    await checkAuth();
    try {
        const data = await apiRequest(`/posts/${postId}`);
        const post = data.post;

        document.getElementById('post-title').textContent = post.title;
        document.getElementById('post-author').textContent = post.author || 'Unknown';
        document.getElementById('post-date').textContent = new Date(post.created_at).toLocaleDateString();
        document.getElementById('post-content').innerHTML = escapeHtml(post.content).replace(/\n/g, '<br>');

        if (currentUser && currentUser.id === post.user_id) {
            document.getElementById('post-actions').classList.remove('d-none');
            window.currentPost = post;
        }

        const commentForm = document.getElementById('comment-form-container');
        const loginPrompt = document.getElementById('comment-login-prompt');

        if (currentUser) {
            commentForm.classList.remove('d-none');
            loginPrompt.classList.add('d-none');
        } else {
            commentForm.classList.add('d-none');
            loginPrompt.classList.remove('d-none');
        }

        renderComments(data.comments || []);
    } catch (error) {
        document.getElementById('post-content').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
}

function renderComments(comments) {
    const container = document.getElementById('comments-container');
    const empty = document.getElementById('comments-empty');

    if (comments.length === 0) {
        container.innerHTML = '';
        empty.classList.remove('d-none');
        return;
    }
    empty.classList.add('d-none');
    container.innerHTML = comments.map(c => `
        <div class="d-flex mb-3">
            <div class="flex-shrink-0">
                <div class="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style="width:40px;height:40px;">
                    <i class="bi bi-person"></i>
                </div>
            </div>
            <div class="flex-grow-1 ms-3">
                <div class="d-flex align-items-center mb-1">
                    <h6 class="fw-bold mb-0 me-2">${escapeHtml(c.author || 'Unknown')}</h6>
                    <small class="text-muted">${new Date(c.created_at).toLocaleDateString()}</small>
                    ${currentUser && currentUser.id === c.user_id ? `
                        <button class="btn btn-link btn-sm text-danger ms-auto" onclick="deleteComment(${c.id})">
                            <i class="bi bi-trash"></i>
                        </button>
                    ` : ''}
                </div>
                <p class="mb-0 text-muted">${escapeHtml(c.content)}</p>
            </div>
        </div>
    `).join('');
}

async function addComment() {
    const content = document.getElementById('comment-content').value.trim();
    if (!content) {
        showToast('Please write a comment.', 'error');
        return;
    }
    const spinner = document.getElementById('comment-spinner');
    spinner.classList.remove('d-none');

    try {
        await apiRequest(`/comments/post/${POST_ID}`, {
            method: 'POST',
            body: JSON.stringify({ content })
        });
        document.getElementById('comment-content').value = '';
        showToast('Comment posted!', 'success');
        loadPostDetail(POST_ID);
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        spinner.classList.add('d-none');
    }
}

async function deleteComment(commentId) {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    try {
        await apiRequest(`/comments/${commentId}`, { method: 'DELETE' });
        showToast('Comment deleted!', 'success');
        loadPostDetail(POST_ID);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function editCurrentPost() {
    if (window.currentPost) {
        window.location.href = '/dashboard';
    }
}

function deleteCurrentPost() {
    if (!window.currentPost) return;
    deletePostId = window.currentPost.id;
    const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
    document.getElementById('confirm-delete-btn').onclick = async () => {
        try {
            await apiRequest(`/posts/${deletePostId}`, { method: 'DELETE' });
            showToast('Post deleted!', 'success');
            modal.hide();
            window.location.href = '/dashboard';
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    modal.show();
}

async function loadProfile() {
    try {
        const data = await apiRequest('/auth/me');
        const user = data.user;
        document.getElementById('profile-username').textContent = user.username;
        document.getElementById('profile-email').textContent = user.email;
        document.getElementById('profile-posts').textContent = user.posts_count;
        document.getElementById('profile-comments').textContent = user.comments_count;
        document.getElementById('profile-date').textContent = new Date(user.created_at).toLocaleDateString();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});

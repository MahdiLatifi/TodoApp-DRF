// =============================================
// CONFIGURATION — Change this to your DRF base URL
// =============================================

// /api/auth/login/	POST	Returns {access, refresh}
// /api/auth/signup/	POST	Creates user, optionally returns tokens
// /api/auth/token/refresh/	POST	Refresh JWT token
// /api/auth/profile/	GET	Returns user profile with first_name, last_name
// /api/auth/profile/	PATCH	Updates first_name, last_name
// /api/todos/	GET	Returns list of todos with id, title, is_complete
// /api/todos/	POST	Creates new todo
// /api/todos/{id}/	DELETE	Deletes todo permanently
// /api/todos/{id}/toggle/	PATCH	Toggles is_complete status


const API_BASE = 'http://localhost:8000//api/v1';

const ENDPOINTS = {
    login:   `${API_BASE}/auth/login/`,         // done
    signup:  `${API_BASE}/auth/signup/`,        // done
    refresh: `${API_BASE}/auth/token/refresh/`, // done
    profile: `${API_BASE}/auth/profile/`,
    todos:   `${API_BASE}/todos/`,
};

// =============================================
// TOKEN MANAGEMENT (localStorage + auto-refresh)
// =============================================
const TokenManager = {
    getAccess:  () => localStorage.getItem('access_token'),
    getRefresh: () => localStorage.getItem('refresh_token'),

    set(access, refresh) {
        localStorage.setItem('access_token', access);
        if (refresh) localStorage.setItem('refresh_token', refresh);
    },

    clear() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
    },

    isLoggedIn() {
        return !!this.getAccess();
    },

    async refresh() {
        const refreshToken = this.getRefresh();
        if (!refreshToken) return false;

        try {
            const response = await fetch(ENDPOINTS.refresh, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh: refreshToken })
            });

            if (response.ok) {
                const data = await response.json();
                this.set(data.access, data.refresh || refreshToken);
                return true;
            }
            return false;
        } catch {
            return false;
        }
    }
};

// =============================================
// API HELPER — auto-attaches JWT, handles 401
// =============================================
const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;


async function apiRequest(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
        ...options.headers
    };

    const token = TokenManager.getAccess();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    let response = await fetch(url, { ...options, headers });

    // If 401 → try refreshing the token once
    if (response.status === 401 && TokenManager.getRefresh()) {
        const refreshed = await TokenManager.refresh();
        if (refreshed) {
            headers['Authorization'] = `Bearer ${TokenManager.getAccess()}`;
            response = await fetch(url, { ...options, headers });
        } else {
            TokenManager.clear();
            navigate('login');
            showToast('Session expired. Please login again.', 'error');
            throw new Error('Session expired');
        }
    }

    return response;
}

// =============================================
// NAVIGATION — show/hide SPA sections
// =============================================
const SECTIONS = ['login', 'signup', 'todo', 'profile'];

function navigate(section) {
    // Hide all sections
    SECTIONS.forEach(s => {
        const el = document.getElementById(`${s}-section`);
        if (el) el.classList.add('hidden');
    });

    // Show target
    const target = document.getElementById(`${section}-section`);
    if (target) {
        target.classList.remove('hidden');
        // Re-trigger entrance animation
        target.style.animation = 'none';
        target.offsetHeight; // force reflow
        target.style.animation = '';
    }

    // Clear all error lists
    document.querySelectorAll('.error-list').forEach(el => (el.innerHTML = ''));

    // Load data when entering certain sections
    if (section === 'todo')    loadTodos();
    if (section === 'profile') loadProfile();
}

// =============================================
// UTILITY FUNCTIONS
// =============================================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncateText(text, maxLen = 28) {
    if (!text) return '';
    return text.length <= maxLen ? text : text.substring(0, maxLen) + '…';
}

function showErrors(containerId, errors) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    if (typeof errors === 'string') {
        container.innerHTML = `<li>${escapeHtml(errors)}</li>`;
        return;
    }

    if (Array.isArray(errors)) {
        errors.forEach(err => {
            container.innerHTML += `<li>${escapeHtml(err)}</li>`;
        });
        return;
    }

    // Object format from DRF: { field: ["error1", "error2"] }
    Object.entries(errors).forEach(([field, msgs]) => {
        const messages = Array.isArray(msgs) ? msgs : [msgs];
        messages.forEach(msg => {
            const label =
                field === 'non_field_errors' || field === 'detail' ? '' : `${field}: `;
            container.innerHTML += `<li>${escapeHtml(label + msg)}</li>`;
        });
    });
}

function setButtonLoading(button, loading) {
    if (loading) {
        button.dataset.originalText = button.innerHTML;
        button.innerHTML = '<span class="spinner"></span>';
        button.classList.add('btn-loading');
    } else {
        button.innerHTML = button.dataset.originalText || button.innerHTML;
        button.classList.remove('btn-loading');
    }
}

// =============================================
// TOAST NOTIFICATIONS
// =============================================
function initToastContainer() {
    if (!document.querySelector('.toast-container')) {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
}

function showToast(message, type = 'success') {
    initToastContainer();
    const container = document.querySelector('.toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-fade-out');
        toast.addEventListener('animationend', () => toast.remove());
    }, 3000);
}

// =============================================
// PASSWORD TOGGLE
// =============================================
function togglePassword(inputId, icon) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        icon.textContent = 'visibility';
    } else {
        input.type = 'password';
        icon.textContent = 'visibility_off';
    }
}

// =============================================
// AUTH — LOGIN
// =============================================
async function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const button   = e.target.querySelector('button[type="submit"]');

    if (!username || !password) {
        showErrors('login-errors', 'Please fill in all fields.');
        return;
    }

    setButtonLoading(button, true);

    try {
        const response = await fetch(ENDPOINTS.login, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            TokenManager.set(data.access, data.refresh);
            document.getElementById('login-form').reset();
            showToast('Welcome back!', 'success');
            navigate('todo');
        } else {
            showErrors('login-errors', data);
        }
    } catch (error) {
        showErrors('login-errors', 'Network error. Please try again.');
    } finally {
        setButtonLoading(button, false);
    }
}

// =============================================
// AUTH — SIGNUP
// =============================================
async function handleSignup(e) {
    e.preventDefault();

    const username  = document.getElementById('signup-username').value.trim();
    const password  = document.getElementById('signup-password').value;
    const password2 = document.getElementById('signup-password2').value;
    const button    = e.target.querySelector('button[type="submit"]');

    // Client-side validation
    if (username.length < 3) {
        showErrors('signup-errors', 'Username should be at least 3 characters.');
        return;
    }
    if (password.length < 8) {
        showErrors('signup-errors', 'Password should be at least 8 characters.');
        return;
    }
    if (password !== password2) {
        showErrors('signup-errors', 'Passwords do not match.');
        return;
    }

    setButtonLoading(button, true);

    try {
        const response = await fetch(ENDPOINTS.signup, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrfToken
            },
            body: JSON.stringify({ username, password, password2 })
        });

        const data = await response.json();

        if (response.ok) {
            // Auto-login if API returns tokens on signup
            if (data.access) {
                TokenManager.set(data.access, data.refresh);
                showToast('Account created!', 'success');
                navigate('todo');
            } else {
                showToast('Account created! Please login.', 'success');
                navigate('login');
            }
            document.getElementById('signup-form').reset();
        } else {
            showErrors('signup-errors', data);
        }
    } catch (error) {
        showErrors('signup-errors', 'Network error. Please try again.');
    } finally {
        setButtonLoading(button, false);
    }
}

// =============================================
// AUTH — LOGOUT
// =============================================
function handleLogout() {
    TokenManager.clear();
    showToast('Logged out successfully.', 'success');
    navigate('login');
}

// =============================================
// TODOS — LOAD ALL
// =============================================
async function loadTodos() {
    const todoList = document.getElementById('todo-list');
    todoList.innerHTML = '<div class="empty-state"><span class="spinner"></span><br>Loading...</div>';

    try {
        const response = await apiRequest(ENDPOINTS.todos);

        if (!response.ok) {
            throw new Error('Failed to load todos');
        }

        const data = await response.json();

        // Handle both array response and paginated response
        const todos = Array.isArray(data) ? data : data.results || [];

        renderTodos(todos);
        updateHeading();

    } catch (error) {
        console.error('Load todos error:', error);
        todoList.innerHTML = `
            <div class="empty-state">
                <i class="material-icons">error_outline</i>
                <p>Failed to load todos</p>
                <button onclick="loadTodos()" style="width: auto; padding: 8px 20px; margin-top: 10px;">Retry</button>
            </div>
        `;
    }
}

// =============================================
// TODOS — RENDER LIST
// =============================================
function renderTodos(todos) {
    const todoList = document.getElementById('todo-list');

    if (!todos || todos.length === 0) {
        todoList.innerHTML = `
            <div class="empty-state">
                <i class="material-icons">check_circle_outline</i>
                <p>No todos yet. Add one above!</p>
            </div>
        `;
        return;
    }

    // Separate active and completed todos
    const activeTodos = todos.filter(t => !t.is_complete);
    const completedTodos = todos.filter(t => t.is_complete);

    // Sort: newest first (assuming higher id = newer)
    activeTodos.sort((a, b) => b.id - a.id);
    completedTodos.sort((a, b) => b.id - a.id);

    // Render active first, then completed
    const allTodos = [...activeTodos, ...completedTodos];

    todoList.innerHTML = allTodos.map(todo => createTodoHTML(todo)).join('');
}

// =============================================
// TODOS — CREATE HTML FOR SINGLE TODO
// =============================================
function createTodoHTML(todo) {
    const title = escapeHtml(truncateText(todo.title, 28));
    const fullTitle = escapeHtml(todo.title);
    const isCompleted = todo.is_complete;

    if (isCompleted) {
        return `
            <div class="todo deleted-todo" id="todo-${todo.id}" title="${fullTitle}">
                <h3>${title}</h3>
                <div class="todo-actions">
                    <button class="action-btn undo-btn" type="button" 
                            onclick="toggleTodo(${todo.id})" title="Restore">✔</button>
                    <button class="action-btn all-delete-btn" type="button" 
                            onclick="deleteTodo(${todo.id})" title="Delete permanently">🗑️</button>
                </div>
            </div>
        `;
    }

    return `
        <div class="todo" id="todo-${todo.id}" title="${fullTitle}">
            <h3>${title}</h3>
            <div class="todo-actions">
                <button class="action-btn" type="button" 
                        onclick="toggleTodo(${todo.id})" title="Mark as done">🔘</button>
            </div>
        </div>
    `;
}

// =============================================
// TODOS — ADD NEW
// =============================================
async function handleAddTodo(e) {
    e.preventDefault();

    const input = document.getElementById('todo-title');
    const title = input.value.trim();
    const button = e.target.querySelector('button[type="submit"]');

    if (!title) {
        showToast('Please enter a todo title.', 'error');
        input.focus();
        return;
    }

    setButtonLoading(button, true);

    try {
        const response = await apiRequest(ENDPOINTS.todos, {
            method: 'POST',
            body: JSON.stringify({ title })
        });

        const data = await response.json();

        if (response.ok) {
            input.value = '';

            // Check if empty state is showing, if so clear it
            const todoList = document.getElementById('todo-list');
            const emptyState = todoList.querySelector('.empty-state');
            if (emptyState) {
                todoList.innerHTML = '';
            }

            // Insert new todo at the beginning (before completed todos)
            const todoHTML = createTodoHTML(data);
            const firstCompleted = todoList.querySelector('.deleted-todo');

            if (firstCompleted) {
                firstCompleted.insertAdjacentHTML('beforebegin', todoHTML);
            } else {
                todoList.insertAdjacentHTML('afterbegin', todoHTML);
            }

            showToast('Todo added!', 'success');
            updateHeading();

        } else {
            showErrors('login-errors', data); // fallback
            showToast(data.title?.[0] || data.detail || 'Failed to add todo', 'error');
        }

    } catch (error) {
        console.error('Add todo error:', error);
        showToast('Network error. Please try again.', 'error');
    } finally {
        setButtonLoading(button, false);
    }
}

// =============================================
// TODOS — TOGGLE COMPLETE/INCOMPLETE
// =============================================
async function toggleTodo(todoId) {
    const todoEl = document.getElementById(`todo-${todoId}`);
    if (!todoEl) return;

    // Disable buttons during request
    const buttons = todoEl.querySelectorAll('button');
    buttons.forEach(btn => btn.disabled = true);

    try {
        // Use PATCH to toggle completion status
        const response = await apiRequest(`${ENDPOINTS.todos}${todoId}/toggle/`, {
            method: 'PATCH'
        });

        // Alternative: if your API uses different endpoint structure
        // const response = await apiRequest(`${ENDPOINTS.todos}${todoId}/`, {
        //     method: 'PATCH',
        //     body: JSON.stringify({ is_complete: !todoEl.classList.contains('deleted-todo') })
        // });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.detail || 'Failed to update todo');
        }

        const data = await response.json();

        // Re-render the todo with new state
        const newTodoHTML = createTodoHTML(data);
        todoEl.outerHTML = newTodoHTML;

        const action = data.is_complete ? 'completed' : 'restored';
        showToast(`Todo ${action}!`, 'success');
        updateHeading();

    } catch (error) {
        console.error('Toggle todo error:', error);
        showToast(error.message || 'Failed to update todo.', 'error');
        buttons.forEach(btn => btn.disabled = false);
    }
}

// =============================================
// TODOS — DELETE PERMANENTLY
// =============================================
async function deleteTodo(todoId) {
    const todoEl = document.getElementById(`todo-${todoId}`);
    if (!todoEl) return;

    // Optional: confirm before delete
    // if (!confirm('Delete this todo permanently?')) return;

    // Disable buttons during request
    const buttons = todoEl.querySelectorAll('button');
    buttons.forEach(btn => btn.disabled = true);

    try {
        const response = await apiRequest(`${ENDPOINTS.todos}${todoId}/`, {
            method: 'DELETE'
        });

        if (response.ok || response.status === 204) {
            // Animate removal
            todoEl.style.animation = 'todoRemove 0.3s ease-out forwards';
            todoEl.addEventListener('animationend', () => {
                todoEl.remove();

                // Check if list is empty
                const todoList = document.getElementById('todo-list');
                if (!todoList.querySelector('.todo')) {
                    todoList.innerHTML = `
                        <div class="empty-state">
                            <i class="material-icons">check_circle_outline</i>
                            <p>No todos yet. Add one above!</p>
                        </div>
                    `;
                }
            });

            showToast('Todo deleted!', 'success');
            updateHeading();

        } else {
            const data = await response.json();
            throw new Error(data.detail || 'Failed to delete todo');
        }

    } catch (error) {
        console.error('Delete todo error:', error);
        showToast(error.message || 'Failed to delete todo.', 'error');
        buttons.forEach(btn => btn.disabled = false);
    }
}

// =============================================
// TODOS — UPDATE HEADING WITH USER NAME
// =============================================
async function updateHeading() {
    const heading = document.getElementById('todo-heading');

    try {
        const response = await apiRequest(ENDPOINTS.profile);
        if (response.ok) {
            const data = await response.json();
            if (data.first_name) {
                heading.textContent = `${data.first_name}'s Todos`;
            } else {
                heading.textContent = 'Todos';
            }
        }
    } catch (error) {
        // Silently fail — heading will just say "Todos"
        heading.textContent = 'Todos';
    }
}

// =============================================
// PROFILE — LOAD
// =============================================
async function loadProfile() {
    const nameEl = document.getElementById('profile-name');
    const lastnameEl = document.getElementById('profile-lastname');
    const allTodosEl = document.getElementById('profile-all-todos');
    const activeTodosEl = document.getElementById('profile-active-todos');

    // Reset to loading state
    nameEl.textContent = '...';
    lastnameEl.textContent = '...';
    allTodosEl.textContent = '...';
    activeTodosEl.textContent = '...';

    try {
        // Load profile
        const profileResponse = await apiRequest(ENDPOINTS.profile);

        if (!profileResponse.ok) {
            throw new Error('Failed to load profile');
        }

        const profileData = await profileResponse.json();

        nameEl.textContent = profileData.first_name || '—';
        lastnameEl.textContent = profileData.last_name || '—';

        // Pre-fill update form
        document.getElementById('update-name').value = profileData.first_name || '';
        document.getElementById('update-lastname').value = profileData.last_name || '';

        // Load todos count
        const todosResponse = await apiRequest(ENDPOINTS.todos);

        if (todosResponse.ok) {
            const todosData = await todosResponse.json();
            const todos = Array.isArray(todosData) ? todosData : todosData.results || [];

            const allCount = todos.length;
            const activeCount = todos.filter(t => !t.is_complete).length;

            allTodosEl.textContent = allCount;
            activeTodosEl.textContent = activeCount;
        }

    } catch (error) {
        console.error('Load profile error:', error);
        showToast('Failed to load profile.', 'error');
    }
}

// =============================================
// PROFILE — UPDATE
// =============================================
async function handleUpdateProfile(e) {
    e.preventDefault();

    const firstName = document.getElementById('update-name').value.trim();
    const lastName = document.getElementById('update-lastname').value.trim();
    const button = e.target.querySelector('button[type="submit"]');

    if (!firstName) {
        showErrors('profile-errors', 'Name is required.');
        return;
    }

    setButtonLoading(button, true);

    try {
        const response = await apiRequest(ENDPOINTS.profile, {
            method: 'PATCH',
            body: JSON.stringify({
                first_name: firstName,
                last_name: lastName
            })
        });

        const data = await response.json();

        if (response.ok) {
            // Update displayed profile
            document.getElementById('profile-name').textContent = data.first_name || '—';
            document.getElementById('profile-lastname').textContent = data.last_name || '—';

            showToast('Profile updated!', 'success');
            hideUpdateForm();

        } else {
            showErrors('profile-errors', data);
        }

    } catch (error) {
        console.error('Update profile error:', error);
        showErrors('profile-errors', 'Network error. Please try again.');
    } finally {
        setButtonLoading(button, false);
    }
}

// =============================================
// PROFILE — SHOW/HIDE UPDATE FORM
// =============================================
function showUpdateForm() {
    document.getElementById('profile-content').classList.add('hidden');
    document.getElementById('update-form').classList.remove('hidden');
    document.getElementById('update-name').focus();
}

function hideUpdateForm() {
    document.getElementById('update-form').classList.add('hidden');
    document.getElementById('profile-content').classList.remove('hidden');
    document.getElementById('profile-errors').innerHTML = '';
}

// =============================================
// INITIALIZATION — ON PAGE LOAD
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize toast container
    initToastContainer();

    // Attach form event listeners
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('signup-form').addEventListener('submit', handleSignup);
    document.getElementById('add-todo-form').addEventListener('submit', handleAddTodo);
    document.getElementById('profile-form').addEventListener('submit', handleUpdateProfile);

    // Allow Enter key on todo input (already handled by form submit, but extra safety)
    document.getElementById('todo-title').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('add-todo-form').dispatchEvent(new Event('submit'));
        }
    });

    // Check auth state and navigate accordingly
    if (TokenManager.isLoggedIn()) {
        navigate('todo');
    } else {
        navigate('login');
    }
});

// =============================================
// HANDLE BROWSER BACK/FORWARD (optional enhancement)
// =============================================
window.addEventListener('popstate', () => {
    if (TokenManager.isLoggedIn()) {
        navigate('todo');
    } else {
        navigate('login');
    }
});
// Variáveis Globais
let currentUser = null;
const USERS_STORAGE_KEY = 'academiaConnectUsers_v2';
const POSTS_STORAGE_KEY = 'academiaConnectPosts_v2';

// --- Funções de Inicialização e Utilitárias ---
function toggleForm(showRegister) {
    document.getElementById('register-form').classList.toggle('hidden', !showRegister);
    document.getElementById('login-form').classList.toggle('hidden', showRegister);
}

function saveToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function loadFromStorage(key, defaultValue = []) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
}

// --- Funções de Autenticação com Papéis ---

function registerUser() {
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value.trim();
    const role = document.getElementById('reg-role').value; 

    if (!username || !password || !role) {
        alert('Preencha todos os campos e selecione seu papel.');
        return;
    }

    const users = loadFromStorage(USERS_STORAGE_KEY);
    if (users.find(u => u.username === username)) {
        alert('Usuário já existe. Tente fazer login.');
        return;
    }

    users.push({ username, password, role }); 
    saveToStorage(USERS_STORAGE_KEY, users);

    alert(`Registro bem-sucedido como ${role.toUpperCase()}! Faça login agora.`);
    toggleForm(false); 
    document.getElementById('reg-username').value = '';
    document.getElementById('reg-password').value = '';
    document.getElementById('reg-role').value = '';
}

function loginUser() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();

    if (!username || !password) {
        alert('Preencha todos os campos para fazer login.');
        return;
    }

    const users = loadFromStorage(USERS_STORAGE_KEY);
    const user = users.find(u => u.username === username && u.password === password); 

    if (user) {
        currentUser = user;
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('main-screen').classList.remove('hidden');
        
        displayUserRole(currentUser.role);
        adjustInterfaceByRole(currentUser.role);
        renderPosts('todos'); // Renderiza todos os posts após o login
    } else {
        alert('Usuário ou senha inválidos.');
    }
}

function logoutUser() {
    currentUser = null;
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('main-screen').classList.add('hidden');
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    alert('Você saiu da sua conta.');
}

// --- Funções de Controle de Papéis (Roles) ---

function displayUserRole(role) {
    const roleText = role === 'aluno' ? 'Aluno(a)' : 'Professor(a)';
    document.getElementById('user-role-display').textContent = roleText;
}

function adjustInterfaceByRole(role) {
    const isProfessor = role === 'professor';
    const isAluno = role === 'aluno';

    // Seção Exclusiva:
    document.getElementById('professor-area').classList.toggle('hidden', !isProfessor);
    document.getElementById('aluno-area').classList.toggle('hidden', !isAluno);
}

// --- Funções de Postagem ---

function createPost() {
    if (!currentUser) {
        alert('Você precisa estar logado para postar.');
        return;
    }

    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();
    const authorRole = currentUser.role;

    if (!title || !content) {
        alert('O título e o conteúdo da publicação são obrigatórios.');
        return;
    }

    const newPost = {
        id: Date.now(),
        title: title,
        content: content,
        author: currentUser.username,
        authorRole: authorRole,
        timestamp: new Date().toLocaleString(),
        likes: 0,
        comments: []
    };

    const posts = loadFromStorage(POSTS_STORAGE_KEY);
    posts.unshift(newPost);
    saveToStorage(POSTS_STORAGE_KEY, posts);

    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
    renderPosts('todos'); // Renderiza o feed completo após a postagem
}

function likePost(postId) {
    const posts = loadFromStorage(POSTS_STORAGE_KEY);
    const postIndex = posts.findIndex(p => p.id === postId);

    if (postIndex > -1) {
        posts[postIndex].likes++;
        saveToStorage(POSTS_STORAGE_KEY, posts);
        renderPosts(document.querySelector('.active-filter').onclick.toString().match(/'(.*?)'/)[1]); // Re-renderiza mantendo o filtro ativo
    }
}

/**
 * Renderiza todos os posts na tela, permitindo filtragem por papel.
 * @param {string} filterBy - 'todos', 'professor' ou 'aluno'.
 */
function renderPosts(filterBy = 'todos') {
    const feed = document.getElementById('feed');
    // Remove o cabeçalho existente para adicionar o novo
    feed.querySelectorAll('.post').forEach(p => p.remove());

    let posts = loadFromStorage(POSTS_STORAGE_KEY).sort((a, b) => b.id - a.id); 

    // LÓGICA DE FILTRAGEM
    if (filterBy !== 'todos') {
        posts = posts.filter(post => post.authorRole === filterBy);
    }

    // Lógica para marcar o botão ativo no filtro
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active-filter'));
    const activeBtn = document.querySelector(`[onclick="renderPosts('${filterBy}')"]`);
    if (activeBtn) activeBtn.classList.add('active-filter');
    
    // --- Renderização dos Posts ---
    const feedContent = feed.querySelector('#feed-filters').nextElementSibling; // Pega o h2
    
    if (posts.length === 0) {
        const message = document.createElement('p');
        message.textContent = `Nenhuma publicação de ${filterBy === 'todos' ? 'nenhum papel' : filterBy} encontrada.`;
        feed.appendChild(message);
        return;
    }

    posts.forEach(post => {
        // Define as cores de destaque
        const borderColor = post.authorRole === 'professor' ? '#f7a049' : '#009688';
        const roleIndicator = post.authorRole === 'professor' ? '👨‍🏫 Professor' : '🎓 Aluno';

        const postElement = document.createElement('div');
        postElement.className = 'post';
        // Aplica o estilo de borda dinamicamente
        postElement.style.borderLeft = `5px solid ${borderColor}`; 

        postElement.innerHTML = `
            <h3>${post.title}</h3>
            <p>${post.content}</p>
            <small>
                Publicado por **${post.author}** (${roleIndicator}) em ${post.timestamp}
            </small>
            <div class="post-footer">
                <button onclick="likePost(${post.id})">👍 Curtir (${post.likes})</button>
            </div>
        `;
        // Adiciona o post após o h2 do feed
        feedContent.parentNode.insertBefore(postElement, feedContent.nextElementSibling);
    });
}

// Inicializa a página
window.onload = () => {
    toggleForm(true); 
    // Garante que o filtro inicial seja 'todos'
    renderPosts('todos');
};
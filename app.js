// ==================== CONFIGURAÇÃO API ====================
const API_URL = 'http://localhost:3000'; // Mudar para https://gce-api.render.com em produção
let authToken = null;

// Dados
let users = [];
let loans = [];

// Modelos de computadores com quantidade inicial
const computerModels = {
    "Chrome Book": { total: 35, available: 35 },
    "Notebook Multilaser": { total: 30, available: 30 },
    "Notebook Positivo": { total: 30, available: 30 },
    "Tablet Sansung": { total: 25, available: 25 }
};

// ==================== DOM ELEMENTS ====================
const loanForm = document.getElementById('loanForm');
const selectedUserSelect = document.getElementById('selectedUser');
const historyTableBody = document.getElementById('historyTableBody');
const inventoryList = document.getElementById('inventoryList');
const searchUserInput = document.getElementById('searchUser');
const filterComputerSelect = document.getElementById('filterComputer');
const filterBtn = document.getElementById('filterBtn');
const clearFilterBtn = document.getElementById('clearFilterBtn');
const refreshBtn = document.getElementById('refreshBtn');
const settingsBtn = document.getElementById('settingsBtn');
const loginPanel = document.getElementById('loginPanel');
const closeLoginPanelBtn = document.getElementById('closeLoginPanelBtn');
const showLoginBtn = document.getElementById('showLoginBtn');
const showRegisterBtn = document.getElementById('showRegisterBtn');
const logoutBtn = document.getElementById('logoutBtn');
const loginSection = document.getElementById('loginSection');
const registerSection = document.getElementById('registerSection');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginStatus = document.getElementById('loginStatus');
const notificationContainer = document.getElementById('notificationContainer');
const viewLoansBtn = document.getElementById('viewLoansBtn');
const viewUsersBtn = document.getElementById('viewUsersBtn');
const adminContent = document.getElementById('adminContent');
const totalUsersElement = document.getElementById('totalUsers');
const totalLoansElement = document.getElementById('totalLoans');
const userInfoDisplay = document.getElementById('userInfoDisplay');
const userInfoName = document.getElementById('userInfoName');
const userInfoRole = document.getElementById('userInfoRole');

const adminEmails = ['adm@escola.gov.br', 'admin@escola.gov.br', 'pedrohesertorio@gmail.com'];
let currentUser = null;

// ==================== HELPER FUNCTIONS ====================

function isAdmin(user) {
    return user && adminEmails.includes(user.email?.toLowerCase());
}

function showNotification(message, type = 'info') {
    if (!notificationContainer) return;
    const bubble = document.createElement('div');
    bubble.className = `notification-bubble ${type}`;
    bubble.textContent = message;
    notificationContainer.appendChild(bubble);
    requestAnimationFrame(() => bubble.classList.add('show'));
    setTimeout(() => bubble.classList.add('hide'), 2800);
    setTimeout(() => bubble.remove(), 3100);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('pt-BR');
}

function getRoleBadgeClass(role) {
    switch(role) {
        case 'Professor': return 'bg-blue-100 text-blue-800';
        case 'Aluno': return 'bg-green-100 text-green-800';
        case 'Funcionário': return 'bg-purple-100 text-purple-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

function initLoanDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    
    document.getElementById('loanDate').value = `${year}-${month}-${day}T${hours}:${minutes}`;
}

function adjustAdminContentHeight() {
    if (!adminContent) return;
    const max = Math.floor(window.innerHeight * 0.65);
    adminContent.style.maxHeight = max + 'px';
}

// ==================== PANEL MANAGEMENT ====================

let outsideClickHandler = null;
let escapeKeyHandler = null;

function hidePanel() {
    loginPanel.classList.remove('panel-visible');
    loginPanel.classList.add('panel-hiding');
    const onTransitionEnd = (ev) => {
        if (ev.propertyName === 'opacity') {
            loginPanel.classList.add('hidden');
            loginPanel.classList.remove('panel-hiding');
            loginPanel.removeEventListener('transitionend', onTransitionEnd);
        }
    };
    loginPanel.addEventListener('transitionend', onTransitionEnd);

    if (outsideClickHandler) {
        document.removeEventListener('mousedown', outsideClickHandler);
        document.removeEventListener('touchstart', outsideClickHandler);
        outsideClickHandler = null;
    }
    if (escapeKeyHandler) {
        document.removeEventListener('keydown', escapeKeyHandler);
        escapeKeyHandler = null;
    }
}

settingsBtn.addEventListener('click', (e) => {
    const isHidden = loginPanel.classList.contains('hidden');
    if (isHidden) {
        loginPanel.classList.remove('hidden');
        loginPanel.classList.remove('panel-hiding');
        requestAnimationFrame(() => {
            const rect = settingsBtn.getBoundingClientRect();
            const panelRect = loginPanel.getBoundingClientRect();
            let left = rect.left;
            let top = rect.bottom + 8;

            const rightEdge = left + panelRect.width;
            const maxRight = window.innerWidth - 8;
            if (rightEdge > maxRight) {
                left = Math.max(8, maxRight - panelRect.width);
            }

            const bottomEdge = top + panelRect.height;
            if (bottomEdge > window.innerHeight - 8) {
                top = rect.top - panelRect.height - 8;
            }

            loginPanel.style.left = `${left}px`;
            loginPanel.style.top = `${top}px`;

            loginPanel.classList.add('panel-visible');
            const firstInput = loginPanel.querySelector('input, button, select');
            if (firstInput) firstInput.focus();
        });

        outsideClickHandler = (ev) => {
            if (!loginPanel.contains(ev.target) && !settingsBtn.contains(ev.target)) {
                hidePanel();
            }
        };
        document.addEventListener('mousedown', outsideClickHandler);
        document.addEventListener('touchstart', outsideClickHandler);
        
        escapeKeyHandler = (ev) => {
            if (ev.key === 'Escape' || ev.key === 'Esc') hidePanel();
        };
        document.addEventListener('keydown', escapeKeyHandler);
    } else {
        hidePanel();
    }
});

closeLoginPanelBtn.addEventListener('click', () => hidePanel());

showLoginBtn.addEventListener('click', () => {
    const isLoginVisible = !loginSection.classList.contains('hidden');
    if (isLoginVisible) {
        loginSection.classList.add('hidden');
    } else {
        loginSection.classList.remove('hidden');
        registerSection.classList.add('hidden');
    }
});

showRegisterBtn.addEventListener('click', () => {
    const isRegisterVisible = !registerSection.classList.contains('hidden');
    if (isRegisterVisible) {
        registerSection.classList.add('hidden');
    } else {
        registerSection.classList.remove('hidden');
        loginSection.classList.add('hidden');
    }
});

// ==================== AUTH STATE MANAGEMENT ====================

function updateAuthButtons(isLoggedIn) {
    if (isLoggedIn) {
        showLoginBtn.classList.add('hidden');
        showRegisterBtn.classList.add('hidden');
        logoutBtn.classList.remove('hidden');
        if (isAdmin(currentUser)) {
            viewLoansBtn.classList.remove('hidden');
            viewUsersBtn.classList.remove('hidden');
        } else {
            viewLoansBtn.classList.add('hidden');
            viewUsersBtn.classList.add('hidden');
            adminContent.classList.add('hidden');
        }
        loginSection.classList.add('hidden');
        registerSection.classList.add('hidden');
    } else {
        showLoginBtn.classList.remove('hidden');
        showRegisterBtn.classList.remove('hidden');
        logoutBtn.classList.add('hidden');
        viewLoansBtn.classList.add('hidden');
        viewUsersBtn.classList.add('hidden');
        adminContent.classList.add('hidden');
    }
}

function setLoggedInUser(user) {
    currentUser = user;
    loginStatus.textContent = `Conectado como ${user.name || user.email}`;
    updateAuthButtons(true);
    updateUserResponsibleField();
}

function clearLoginState() {
    currentUser = null;
    authToken = null;
    loginStatus.textContent = 'Não conectado';
    updateAuthButtons(false);
    updateUserResponsibleField();
}

function updateUserResponsibleField() {
    if (currentUser && !isAdmin(currentUser)) {
        selectedUserSelect.classList.add('hidden');
        userInfoDisplay.classList.remove('hidden');
        userInfoName.textContent = currentUser.name || currentUser.email;
        userInfoRole.textContent = currentUser.role || 'N/A';
        selectedUserSelect.value = currentUser.id;
    } else if (currentUser && isAdmin(currentUser)) {
        selectedUserSelect.classList.remove('hidden');
        userInfoDisplay.classList.add('hidden');
    } else {
        selectedUserSelect.classList.add('hidden');
        userInfoDisplay.classList.add('hidden');
    }
}

logoutBtn.addEventListener('click', () => {
    clearLoginState();
    localStorage.removeItem('authToken');
    showNotification('Você foi desconectado.', 'info');
    hidePanel();
});

// ==================== API CALLS ====================

async function loadUsers() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_URL}/api/users`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            users = await response.json();
            updateUserSelect();
            updateStats();
        } else if (response.status === 401) {
            clearLoginState();
            showNotification('Sessão expirada. Faça login novamente.', 'warning');
        }
    } catch (err) {
        console.error('Erro ao carregar usuários:', err);
        showNotification('Erro ao carregar usuários', 'error');
    }
}

async function loadLoans() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_URL}/api/loans`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const loansData = await response.json();
            // Converter user_id para userId para compatibilidade
            loans = loansData.map(loan => ({
                ...loan,
                userId: loan.user_id || loan.userId
            }));
            renderHistoryTable();
            renderInventoryList();
            updateStats();
        }
    } catch (err) {
        console.error('Erro ao carregar empréstimos:', err);
        showNotification('Erro ao carregar empréstimos', 'error');
    }
}

async function loadInventory() {
    try {
        const response = await fetch(`${API_URL}/api/inventory`);
        if (response.ok) {
            const inventory = await response.json();
            console.log('Inventário atualizado:', inventory);
        }
    } catch (err) {
        console.error('Erro ao carregar inventário:', err);
    }
}

// ==================== LOGIN & REGISTER ====================

loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!email || !password) {
        showNotification('Preencha o e-mail e a senha.', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showNotification(data.error || 'Erro ao fazer login', 'error');
            return;
        }

        authToken = data.token;
        localStorage.setItem('authToken', authToken);
        
        setLoggedInUser(data.user);
        showNotification(`Bem-vindo, ${data.user.name}!`, 'success');
        loginForm.reset();
        hidePanel();
        
        await loadUsers();
        await loadLoans();
    } catch (err) {
        console.error(err);
        showNotification('Erro de conexão com servidor', 'error');
    }
});

registerForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const name = document.getElementById('newUserName').value.trim();
    const role = document.getElementById('userRole').value;
    const email = document.getElementById('userEmail').value.trim();
    const password = document.getElementById('registerPassword').value;

    if (!name || !email || !password) {
        showNotification('Preencha todos os campos', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role })
        });

        const data = await response.json();

        if (!response.ok) {
            showNotification(data.error || 'Erro ao cadastrar', 'error');
            return;
        }

        showNotification(`Usuário ${name} cadastrado! Faça login.`, 'success');
        registerForm.reset();
        registerSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
    } catch (err) {
        console.error(err);
        showNotification('Erro de conexão', 'error');
    }
});

// ==================== ADMIN PANEL ====================

function renderAdminUsers() {
    if (!isAdmin(currentUser)) return;

    adminContent.classList.remove('hidden');
    adminContent.innerHTML = `
        <div class="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-slate-900">
            <div class="font-semibold mb-2">Contas cadastradas</div>
            <ul class="space-y-2">${users.map(user => `
                <li class="rounded-lg bg-white p-3 border border-slate-200 shadow-sm cursor-pointer hover:bg-gray-50" onclick="toggleUserActions('${user.id}')">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <div class="font-medium text-slate-900">${user.name || 'Sem nome'}</div>
                            <div class="text-xs text-slate-500">${user.email || 'Sem e-mail'}</div>
                            <div class="text-xs text-slate-500">Função: ${user.role || 'N/A'}</div>
                        </div>
                    </div>
                    <div id="user-actions-${user.id}" class="hidden flex flex-col gap-2 mt-2 pt-2 border-t border-slate-200">
                        <button type="button" onclick="adminDeleteUser('${user.id}'); event.stopPropagation();" class="text-sm px-3 py-1 rounded-md bg-red-50 border border-red-200 text-red-700 hover:bg-red-100">Deletar Conta</button>
                    </div>
                </li>
            `).join('')}</ul>
        </div>
    `;
}

function renderAdminLoans() {
    if (!isAdmin(currentUser)) return;

    adminContent.classList.remove('hidden');
    adminContent.innerHTML = `
        <div class="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-slate-900">
            <div class="font-semibold mb-2">Empréstimos registrados</div>
            <ul class="space-y-2">${loans.map(loan => `
                <li class="rounded-lg bg-white p-3 border border-slate-200 shadow-sm">
                    <div class="font-medium text-slate-900">${loan.computer_model || loan.computerModel} — ${loan.quantity} unidade(s)</div>
                    <div class="text-xs text-slate-500">Usuário: ${users.find(u => u.id === loan.user_id || u.id === loan.userId)?.name || 'Desconhecido'}</div>
                    <div class="text-xs text-slate-500">Data: ${formatDate(loan.loan_date || loan.loanDate)}</div>
                    <div class="text-xs text-slate-500">Status: ${loan.returned ? 'Devolvido' : 'Em aberto'}</div>
                </li>
            `).join('')}</ul>
        </div>
    `;
}

window.toggleUserActions = function(userId) {
    const el = document.getElementById('user-actions-' + userId);
    if (!el) return;
    el.classList.toggle('hidden');
};

window.adminDeleteUser = async function(userId) {
    if (!isAdmin(currentUser)) {
        showNotification('Ação não autorizada.', 'error');
        return;
    }

    const user = users.find(u => u.id === userId);
    if (!user) {
        showNotification('Usuário não encontrado.', 'error');
        return;
    }

    if (currentUser && currentUser.id === userId) {
        showNotification('Você não pode excluir a sua própria conta.', 'warning');
        return;
    }

    if (!confirm(`Confirmar exclusão da conta ${user.name || user.email}?`)) return;

    try {
        const response = await fetch(`${API_URL}/api/users/${userId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            showNotification('Conta excluída com sucesso.', 'success');
            await loadUsers();
            await loadLoans();
            renderAdminUsers();
        } else {
            showNotification('Erro ao deletar conta', 'error');
        }
    } catch (err) {
        console.error(err);
        showNotification('Erro ao deletar conta', 'error');
    }
};

viewLoansBtn.addEventListener('click', () => renderAdminLoans());
viewUsersBtn.addEventListener('click', () => renderAdminUsers());

// ==================== RENDER FUNCTIONS ====================

function updateUserSelect() {
    selectedUserSelect.innerHTML = '<option value="" disabled selected>Selecione um usuário</option>';
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = `${user.name} (${user.role})`;
        selectedUserSelect.appendChild(option);
    });
}

function renderHistoryTable(filteredLoans = null) {
    let loansToRender = filteredLoans || loans;
    if (currentUser && !isAdmin(currentUser)) {
        const userId = currentUser.id;
        loansToRender = loansToRender.filter(loan => loan.user_id === userId || loan.userId === userId);
    }

    historyTableBody.innerHTML = '';

    if (loansToRender.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="6" class="text-center py-4 text-gray-500">Nenhum empréstimo registrado</td>`;
        historyTableBody.appendChild(row);
        return;
    }

    loansToRender.forEach(loan => {
        const userId = loan.user_id || loan.userId;
        const user = users.find(u => u.id === userId);
        const isReturned = loan.returned;
        const actionCell = isReturned
            ? `<span class="text-sm text-green-600 font-semibold">Devolvido</span>`
            : `<button onclick="returnLoan('${loan.id}')" class="text-indigo-600 hover:text-indigo-900 mr-3">Devolver</button>`;

        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50 fade-in';
        row.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-gray-900">${user?.name || 'Usuário não encontrado'}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 py-1 text-xs rounded-full ${getRoleBadgeClass(user?.role)}">${user?.role || 'N/A'}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${loan.computer_model || loan.computerModel}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${loan.quantity}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formatDate(loan.loan_date || loan.loanDate)}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                ${actionCell}
            </td>
        `;
        historyTableBody.appendChild(row);
    });
}

function renderInventoryList() {
    inventoryList.innerHTML = '';
    
    for (const [model, data] of Object.entries(computerModels)) {
        const loansForModel = loans.filter(l => (l.computer_model || l.computerModel) === model);
        const totalLoaned = loansForModel
            .filter(l => !l.returned)
            .reduce((sum, loan) => sum + loan.quantity, 0);
        const available = data.total - totalLoaned;

        const item = document.createElement('div');
        item.className = 'flex justify-between items-center border-b pb-2';
        item.innerHTML = `
            <div class="font-medium">${model}</div>
            <div>
                <span class="text-sm ${available === 0 ? 'text-red-500' : 'text-gray-500'}">
                    ${available} disponível${available !== 1 ? 'eis' : ''} de ${data.total}
                </span>
                ${totalLoaned > 0 ? `<span class="ml-2 text-sm text-gray-500">(${totalLoaned} emprestado${totalLoaned !== 1 ? 's' : ''})</span>` : ''}
            </div>
        `;
        inventoryList.appendChild(item);
    }
}

function updateStats() {
    totalUsersElement.textContent = users.length;
    const totalQuantity = loans
        .filter(l => !l.returned)
        .reduce((sum, loan) => sum + loan.quantity, 0);
    totalLoansElement.textContent = totalQuantity;
}

// ==================== LOAN OPERATIONS ====================

loanForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    if (!authToken) {
        showNotification('Você precisa estar logado', 'error');
        return;
    }

    const user_id = selectedUserSelect.value;
    const computer_model = document.getElementById('selectedComputer').value;
    const quantity = parseInt(document.getElementById('quantity').value);
    const loan_date = document.getElementById('loanDate').value;

    if (!user_id || !computer_model || !quantity) {
        showNotification('Preencha todos os campos', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/loans`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                user_id,
                computer_model,
                quantity,
                loan_date
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showNotification(data.error || 'Erro ao registrar empréstimo', 'error');
            return;
        }

        showNotification(`Empréstimo registrado: ${quantity} ${computer_model}`, 'success');
        loanForm.reset();
        initLoanDate();
        
        await loadLoans();
    } catch (err) {
        console.error(err);
        showNotification('Erro de conexão', 'error');
    }
});

window.returnLoan = async function(loanId) {
    if (!authToken) {
        showNotification('Você precisa estar logado', 'error');
        return;
    }

    if (!confirm('Confirmar devolução deste equipamento?')) return;

    try {
        const response = await fetch(`${API_URL}/api/loans/${loanId}/return`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Equipamento marcado como devolvido!', 'success');
            await loadLoans();
        } else {
            showNotification(data.error || 'Erro ao devolver', 'error');
        }
    } catch (err) {
        console.error(err);
        showNotification('Erro de conexão', 'error');
    }
};

// ==================== FILTER & SEARCH ====================

filterBtn.addEventListener('click', function() {
    const userSearch = searchUserInput.value.toLowerCase();
    const computerFilter = filterComputerSelect.value;
    
    let filteredLoans = [...loans];
    
    if (userSearch) {
        filteredLoans = filteredLoans.filter(loan => {
            const userId = loan.user_id || loan.userId;
            const user = users.find(u => u.id === userId);
            return user?.name.toLowerCase().includes(userSearch);
        });
    }
    
    if (computerFilter) {
        filteredLoans = filteredLoans.filter(loan => (loan.computer_model || loan.computerModel) === computerFilter);
    }
    
    renderHistoryTable(filteredLoans);
});

clearFilterBtn.addEventListener('click', function() {
    searchUserInput.value = '';
    filterComputerSelect.value = '';
    renderHistoryTable();
});

refreshBtn.addEventListener('click', async function() {
    if (authToken) {
        await loadUsers();
        await loadLoans();
    }
    showNotification('Dados atualizados!', 'info');
});

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', async function() {
    // Tentar restaurar token salvo
    const savedToken = localStorage.getItem('authToken');
    if (savedToken) {
        authToken = savedToken;
        
        try {
            // Verificar se token ainda é válido fazendo uma chamada simples
            const response = await fetch(`${API_URL}/api/health`);
            if (response.ok) {
                // Carregar dados
                await loadUsers();
                await loadLoans();
                showNotification('Conectado automaticamente', 'info');
            } else {
                localStorage.removeItem('authToken');
                clearLoginState();
            }
        } catch (err) {
            console.error('Erro ao restaurar sessão:', err);
            localStorage.removeItem('authToken');
            clearLoginState();
        }
    } else {
        clearLoginState();
    }

    initLoanDate();
    updateStats();
    adjustAdminContentHeight();

    // Dark mode
    const dark = localStorage.getItem('darkMode') === '1';
    const darkToggle = document.getElementById('darkModeToggle');
    if (dark) {
        document.body.classList.add('dark-mode');
        if (darkToggle) darkToggle.checked = true;
    }
    if (darkToggle) {
        darkToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                document.body.classList.add('dark-mode');
                localStorage.setItem('darkMode', '1');
            } else {
                document.body.classList.remove('dark-mode');
                localStorage.removeItem('darkMode');
            }
        });
    }

    window.addEventListener('resize', adjustAdminContentHeight);
});

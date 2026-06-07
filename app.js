// Dados iniciais
let users = [];
let loans = [];

// Load data from localStorage with error handling
function loadStorageData() {
    try {
        users = JSON.parse(localStorage.getItem('computerUsers')) || [];
        loans = JSON.parse(localStorage.getItem('computerLoans')) || [];
    } catch (e) {
        console.error('Error loading storage data:', e);
        users = [];
        loans = [];
        localStorage.setItem('computerUsers', JSON.stringify(users));
        localStorage.setItem('computerLoans', JSON.stringify(loans));
    }
}

// Modelos de computadores com quantidade inicial
const computerModels = {
    "Chrome Book": { total: 35, available: 35 },
    "Notebook Multilaser": { total: 30, available: 30 },
    "Notebook Positivo": { total: 30, available: 30 },
    "Tablet Sansung": { total: 25, available: 25 }
};

// DOM Elements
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
// dark mode toggle will be initialized on DOMContentLoaded
const totalUsersElement = document.getElementById('totalUsers');
const totalLoansElement = document.getElementById('totalLoans');
const userInfoDisplay = document.getElementById('userInfoDisplay');
const userInfoName = document.getElementById('userInfoName');
const userInfoRole = document.getElementById('userInfoRole');
const adminEmails = ['adm@escola.gov.br', 'admin@escola.gov.br', 'pedrohesertorio@gmail.com'];
const defaultAdminPassword = 'adm2115@';
let currentUser = null;

function isAdmin(user) {
    return user && adminEmails.includes(user.email?.toLowerCase());
}

function ensureAdminUser() {
    const adminEmail = 'pedrohesertorio@gmail.com';
    const emailLower = adminEmail.toLowerCase();
    const exists = users.some(u => u.email?.toLowerCase() === emailLower);
    if (!exists) {
        const userId = generateId();
        const adminUser = {
            id: userId,
            name: 'Administrador',
            role: 'Administrador',
            email: adminEmail,
            password: defaultAdminPassword,
            createdAt: new Date().toISOString()
        };
        users.push(adminUser);
        localStorage.setItem('computerUsers', JSON.stringify(users));
    }
}

// outside click handler reference (used to remove listeners)
let outsideClickHandler = null;
// escape key handler reference
let escapeKeyHandler = null;

function hidePanel() {
    // hide with animation then add hidden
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

    // remove outside click listeners if present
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

// Abrir/fechar painél de login nas configurações
settingsBtn.addEventListener('click', (e) => {
    const isHidden = loginPanel.classList.contains('hidden');
    if (isHidden) {
        // show: remove hidden so we can measure, then position and animate
        loginPanel.classList.remove('hidden');
        // ensure no lingering classes
        loginPanel.classList.remove('panel-hiding');
        // small timeout to allow layout
        requestAnimationFrame(() => {
            const rect = settingsBtn.getBoundingClientRect();
            const panelRect = loginPanel.getBoundingClientRect();
            let left = rect.left;
            let top = rect.bottom + 8; // 8px gap

            // adjust horizontal to stay inside viewport (8px margin)
            const rightEdge = left + panelRect.width;
            const maxRight = window.innerWidth - 8;
            if (rightEdge > maxRight) {
                left = Math.max(8, maxRight - panelRect.width);
            }

            // if panel would overflow bottom, position above button
            const bottomEdge = top + panelRect.height;
            if (bottomEdge > window.innerHeight - 8) {
                top = rect.top - panelRect.height - 8;
            }

            loginPanel.style.left = `${left}px`;
            loginPanel.style.top = `${top}px`;

            // show animation class
            loginPanel.classList.add('panel-visible');
            // focus first input
            const firstInput = loginPanel.querySelector('input, button, select');
            if (firstInput) firstInput.focus();
        });

        // add outside click listener to close the panel when clicking elsewhere
        outsideClickHandler = (ev) => {
            if (!loginPanel.contains(ev.target) && !settingsBtn.contains(ev.target)) {
                hidePanel();
            }
        };
        document.addEventListener('mousedown', outsideClickHandler);
        document.addEventListener('touchstart', outsideClickHandler);
        // add Esc key listener to close panel
        escapeKeyHandler = (ev) => {
            if (ev.key === 'Escape' || ev.key === 'Esc') hidePanel();
        };
        document.addEventListener('keydown', escapeKeyHandler);
    } else {
        hidePanel();
    }
});
closeLoginPanelBtn.addEventListener('click', () => {
    hidePanel();
});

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

logoutBtn.addEventListener('click', () => {
    // remove remembered session on explicit logout
    localStorage.removeItem('rememberedUserId');
    clearLoginState();
    showNotification('Você foi desconectado.', 'info');
    hidePanel();
});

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
    loginStatus.textContent = 'Não conectado';
    updateAuthButtons(false);
    updateUserResponsibleField();
}

function updateUserResponsibleField() {
    if (currentUser && !isAdmin(currentUser)) {
        // Usuário comum: mostrar informação em texto, esconder select
        selectedUserSelect.classList.add('hidden');
        userInfoDisplay.classList.remove('hidden');
        userInfoName.textContent = currentUser.name || currentUser.email;
        userInfoRole.textContent = currentUser.role || 'N/A';
        // Pré-preencher o value do select (mesmo que escondido) para o submit funcionar
        selectedUserSelect.value = currentUser.id;
    } else if (currentUser && isAdmin(currentUser)) {
        // Admin: mostrar select normal
        selectedUserSelect.classList.remove('hidden');
        userInfoDisplay.classList.add('hidden');
    } else {
        // Não logado: esconder select e informação
        selectedUserSelect.classList.add('hidden');
        userInfoDisplay.classList.add('hidden');
    }
}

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
                        <button type="button" onclick="adminRenameUser('${user.id}'); event.stopPropagation();" class="text-sm px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100">Renomear</button>
                        <button type="button" onclick="adminResetPassword('${user.id}'); event.stopPropagation();" class="text-sm px-3 py-1 rounded-md bg-yellow-50 border border-yellow-200 text-yellow-800 hover:bg-yellow-100">Resetar Senha</button>
                        <button type="button" onclick="adminDeleteUser('${user.id}'); event.stopPropagation();" class="text-sm px-3 py-1 rounded-md bg-red-50 border border-red-200 text-red-700 hover:bg-red-100">Excluir</button>
                    </div>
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

window.adminRenameUser = function(userId) {
    if (!isAdmin(currentUser)) {
        showNotification('Ação não autorizada.', 'error');
        return;
    }

    const user = users.find(u => u.id === userId);
    if (!user) {
        showNotification('Usuário não encontrado.', 'error');
        return;
    }

    const newName = prompt(`Novo nome para ${user.name || user.email}:`, user.name || '');
    if (!newName || newName.trim() === '') {
        showNotification('Nome inválido.', 'error');
        return;
    }

    user.name = newName.trim();
    localStorage.setItem('computerUsers', JSON.stringify(users));
    
    renderAdminUsers();
    updateUserSelect();
    renderHistoryTable();
    updateStats();

    showNotification('Nome atualizado com sucesso.', 'success');
};

function renderAdminLoans() {
    if (!isAdmin(currentUser)) return;

    adminContent.classList.remove('hidden');
    adminContent.innerHTML = `
        <div class="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-slate-900">
            <div class="font-semibold mb-2">Empréstimos registrados</div>
            <ul class="space-y-2">${loans.map(loan => `
                <li class="rounded-lg bg-white p-3 border border-slate-200 shadow-sm">
                    <div class="font-medium text-slate-900">${loan.computerModel} — ${loan.quantity} unidade(s)</div>
                    <div class="text-xs text-slate-500">Usuário: ${users.find(u => u.id === loan.userId)?.name || 'Desconhecido'}</div>
                    <div class="text-xs text-slate-500">Data: ${formatDate(loan.loanDate)}</div>
                    <div class="text-xs text-slate-500">Status: ${loan.returned ? 'Devolvido' : 'Em aberto'}</div>
                </li>
            `).join('')}</ul>
        </div>
    `;
}

viewLoansBtn.addEventListener('click', () => renderAdminLoans());
viewUsersBtn.addEventListener('click', () => renderAdminUsers());

window.adminDeleteUser = function(userId) {
    if (!isAdmin(currentUser)) {
        showNotification('Ação não autorizada.', 'error');
        return;
    }

    const user = users.find(u => u.id === userId);
    if (!user) {
        showNotification('Usuário não encontrado.', 'error');
        return;
    }

    // Prevent deleting currently logged admin
    if (currentUser && currentUser.id === userId) {
        showNotification('Você não pode excluir a sua própria conta enquanto estiver logado.', 'warning');
        return;
    }

    // Prevent removing last admin
    const adminCount = users.filter(u => adminEmails.includes(u.email?.toLowerCase())).length;
    if (adminEmails.includes((user.email || '').toLowerCase()) && adminCount <= 1) {
        showNotification('Não é possível remover o último administrador.', 'error');
        return;
    }

    if (!confirm(`Confirmar exclusão da conta ${user.name || user.email}? Esta ação é irreversível.`)) return;

    const idx = users.findIndex(u => u.id === userId);
    if (idx !== -1) users.splice(idx, 1);
    // also remove related loans
    loans = loans.filter(loan => loan.userId !== userId);

    localStorage.setItem('computerUsers', JSON.stringify(users));
    localStorage.setItem('computerLoans', JSON.stringify(loans));

    renderAdminUsers();
    updateUserSelect();
    renderHistoryTable();
    renderInventoryList();
    updateStats();

    showNotification('Conta excluída com sucesso.', 'success');
};

window.adminResetPassword = function(userId) {
    if (!isAdmin(currentUser)) {
        showNotification('Ação não autorizada.', 'error');
        return;
    }
    const user = users.find(u => u.id === userId);
    if (!user) return showNotification('Usuário não encontrado.', 'error');
    if (!confirm(`Resetar senha de ${user.name || user.email} para a senha padrão?`)) return;
    user.password = defaultAdminPassword;
    localStorage.setItem('computerUsers', JSON.stringify(users));
    showNotification('Senha resetada para a padrão.', 'success');
};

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

// Nota: tela principal agora fica sempre visível; login apenas atualiza status

// Login de usuário
loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!email || !password) {
        showNotification('Preencha o e-mail e a senha.', 'error');
        return;
    }

    // verificar usuário cadastrado
    const user = users.find(u => u.email && u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
        showNotification('Usuário não encontrado. Cadastre-se primeiro.', 'error');
        return;
    }

    if (!user.password || user.password !== password) {
        showNotification('Senha inválida.', 'error');
        return;
    }

    // marcar usuário conectado e fechar painel
    setLoggedInUser(user);
    // lembrar sessão se checkbox marcado
    const remember = document.getElementById('rememberMe')?.checked;
    if (remember) {
        localStorage.setItem('rememberedUserId', user.id);
    } else {
        localStorage.removeItem('rememberedUserId');
    }
    showNotification(`Bem-vindo, ${user.name || email}!`, 'success');
    loginForm.reset();
    hidePanel();
});

registerForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const nameInput = document.getElementById('newUserName');
    const name = nameInput.value.trim();
    
    if (!name) {
        showNotification('Por favor, insira um nome válido!', 'error');
        nameInput.focus();
        return;
    }

    const role = document.getElementById('userRole').value;
    const email = document.getElementById('userEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    if (!email) {
        showNotification('E-mail é obrigatório para cadastro.', 'error');
        return;
    }
    if (!password) {
        showNotification('Senha é obrigatória para cadastro.', 'error');
        return;
    }
    const userId = generateId();

    const newUser = {
        id: userId,
        name,
        role,
        email: email || null,
        password: password,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem('computerUsers', JSON.stringify(users));
    
    updateUserSelect();
    updateStats();

    selectedUserSelect.value = userId;
    setLoggedInUser(newUser);
    showNotification(`Usuário ${name} cadastrado e logado com sucesso!`, 'success');
    registerForm.reset();
    hidePanel();
});

// Inicializar data/hora atual para empréstimos
function initLoanDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    
    document.getElementById('loanDate').value = `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Carregar dados iniciais
function loadInitialData() {
    updateUserSelect();
    renderHistoryTable();
    renderInventoryList();
    updateStats();
    initLoanDate();
}

// Atualizar select de usuários
function updateUserSelect() {
    selectedUserSelect.innerHTML = '<option value="" disabled selected>Selecione um usuário</option>';
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = `${user.name} (${user.role})`;
        selectedUserSelect.appendChild(option);
    });
}

// Render saved accounts inside the login panel so the user can quickly select an account
function renderSavedAccountsList() {
    const container = document.getElementById('savedAccountsList');
    if (!container) return;
    if (!users || users.length === 0) {
        container.innerHTML = '<div class="text-sm text-gray-500">Nenhuma conta salva.</div>';
        return;
    }

    container.innerHTML = users.map(user => `
        <div class="rounded-lg p-2 border bg-white flex justify-between items-center">
            <div>
                <div class="font-medium text-slate-900">${user.name || 'Sem nome'}</div>
                <div class="text-xs text-slate-500">${user.email || ''}</div>
            </div>
            <div class="text-right text-xs text-gray-400">
                <div>Sem ações rápidas</div>
                <div>Exclusão apenas no painel Admin</div>
            </div>
        </div>
    `).join('');
}

// removed loginAsSavedAccount to avoid quick-login option from saved accounts

// Renderizar tabela de histórico
function renderHistoryTable(filteredLoans = null) {
    let loansToRender = filteredLoans || loans;
    if (currentUser && !isAdmin(currentUser)) {
        loansToRender = loansToRender.filter(loan => loan.userId === currentUser.id);
    }

    historyTableBody.innerHTML = '';

    if (loansToRender.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="6" class="text-center py-4 text-gray-500">Nenhum empréstimo registrado</td>`;
        historyTableBody.appendChild(row);
        return;
    }

    loansToRender.forEach(loan => {
        const user = users.find(u => u.id === loan.userId);
        const actionCell = loan.returned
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
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${loan.computerModel}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${loan.quantity}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formatDate(loan.loanDate)}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                ${actionCell}
            </td>
        `;
        historyTableBody.appendChild(row);
    });
}

function getRoleBadgeClass(role) {
    switch(role) {
        case 'Professor': return 'bg-blue-100 text-blue-800';
        case 'Aluno': return 'bg-green-100 text-green-800';
        case 'Funcionário': return 'bg-purple-100 text-purple-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

// Renderizar lista de inventário
function renderInventoryList() {
    inventoryList.innerHTML = '';
    
    for (const [model, data] of Object.entries(computerModels)) {
        const loansForModel = loans.filter(l => l.computerModel === model);
        const totalLoaned = loansForModel.reduce((sum, loan) => sum + loan.quantity, 0);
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

// Atualizar estatísticas
function updateStats() {
    totalUsersElement.textContent = users.length;
    totalLoansElement.textContent = loans.reduce((sum, loan) => sum + loan.quantity, 0);
}

// Formatador de data
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('pt-BR');
}

// Gerador de ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function adjustAdminContentHeight() {
    if (!adminContent) return;
    const max = Math.floor(window.innerHeight * 0.65);
    adminContent.style.maxHeight = max + 'px';
}

window.addEventListener('resize', adjustAdminContentHeight);

// Registrar novo empréstimo
loanForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const userId = selectedUserSelect.value;
    const computerModel = document.getElementById('selectedComputer').value;
    const quantity = parseInt(document.getElementById('quantity').value);
    const loanDate = document.getElementById('loanDate').value;

    const loansForModel = loans.filter(l => l.computerModel === computerModel);
    const totalLoaned = loansForModel.reduce((sum, loan) => sum + loan.quantity, 0);
    const available = computerModels[computerModel].total - totalLoaned;

    if (quantity > available) {
        showNotification(`Não há computadores suficientes disponíveis! Disponíveis: ${available}`, 'error');
        return;
    }

    const newLoan = {
        id: generateId(),
        userId,
        computerModel,
        quantity,
        loanDate,
        returned: false
    };

    loans.push(newLoan);
    localStorage.setItem('computerLoans', JSON.stringify(loans));
    
    renderHistoryTable();
    renderInventoryList();
    updateStats();
    
    showNotification(`Empréstimo registrado com sucesso: ${quantity} ${computerModel}`, 'success');
    loanForm.reset();
    initLoanDate();
});

// Devolver equipamento
window.returnLoan = function(loanId) {
    if (confirm('Confirmar devolução deste equipamento?')) {
        const loan = loans.find(loan => loan.id === loanId);
        if (loan) {
            loan.returned = true;
            localStorage.setItem('computerLoans', JSON.stringify(loans));
            
            renderHistoryTable();
            renderInventoryList();
            updateStats();
            
            showNotification('Equipamento marcado como devolvido!', 'success');
        }
    }
};

// Filtrar histórico
filterBtn.addEventListener('click', function() {
    const userSearch = searchUserInput.value.toLowerCase();
    const computerFilter = filterComputerSelect.value;
    
    let filteredLoans = [...loans];
    
    if (userSearch) {
        filteredLoans = filteredLoans.filter(loan => {
            const user = users.find(u => u.id === loan.userId);
            return user?.name.toLowerCase().includes(userSearch);
        });
    }
    
    if (computerFilter) {
        filteredLoans = filteredLoans.filter(loan => loan.computerModel === computerFilter);
    }
    
    renderHistoryTable(filteredLoans);
});

// Limpar filtros
clearFilterBtn.addEventListener('click', function() {
    searchUserInput.value = '';
    filterComputerSelect.value = '';
    renderHistoryTable();
});

// Atualizar dados manual
refreshBtn.addEventListener('click', function() {
    loadInitialData();
    showNotification('Dados atualizados!', 'info');
});

// Inicializar tudo ao carregar a página
document.addEventListener('DOMContentLoaded', function() {
    loadStorageData();
    ensureAdminUser();
    loadInitialData();
    // tentar restaurar sessão lembrada ("manter conectado")
    const rememberedId = localStorage.getItem('rememberedUserId');
    if (rememberedId) {
        const rememberedUser = users.find(u => u.id === rememberedId);
        if (rememberedUser) {
            setLoggedInUser(rememberedUser);
            showNotification(`Conectado automaticamente como ${rememberedUser.name || rememberedUser.email}`, 'info');
        } else {
            // id inválido — limpar chave
            localStorage.removeItem('rememberedUserId');
            clearLoginState();
        }
    } else {
        clearLoginState();
    }
    // inicializar modo escuro a partir de preferência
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
    // adjust admin content max height to fit viewport
    adjustAdminContentHeight();
});
// ===== ALMACENAMIENTO LOCAL =====
const STORAGE_KEYS = {
    CURRENT_USER: 'nortena_current_user',
    USERS: 'nortena_users',
    PRODUCTS: 'nortena_products',
    ORDERS: 'nortena_orders',
    MOVEMENTS: 'nortena_movements'
};

// Usuario de demostración
const DEMO_USER = {
    username: 'admin',
    password: '1234',
    firstName: 'Admin',
    lastName: 'Norteña'
};

// ===== ESTADO DE LA APLICACIÓN =====
let currentUser = null;
let users = [];
let products = [];
let orders = [];
let movements = [];
let editingProduct = null;
let currentOrder = null;
let orderProductsTemp = [];
let currentTab = 'stock';
let orderFilter = 'all';
let historyFilters = {
    search: '',
    action: ''
};
let filters = {
    search: '',
    category: ''
};

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    checkAuth();
});

function setupEventListeners() {
    // Login Form
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUser').value;
        const password = document.getElementById('loginPassword').value;
        login(username, password);
    });

    // Register Form
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const firstName = document.getElementById('registerFirstName').value;
        const lastName = document.getElementById('registerLastName').value;
        const username = document.getElementById('registerUser').value;
        const password = document.getElementById('registerPassword').value;
        const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
        register(firstName, lastName, username, password, passwordConfirm);
    });

    // Product Form
    document.getElementById('productForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveProduct();
    });

    // Order Form
    document.getElementById('orderForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveOrder();
    });

    // Filtros de stock
    document.getElementById('searchInput').addEventListener('input', (e) => {
        filters.search = e.target.value;
        renderProducts();
    });

    document.getElementById('categoryFilter').addEventListener('change', (e) => {
        filters.category = e.target.value;
        renderProducts();
    });

    // Filtros de historial
    document.getElementById('historySearch').addEventListener('input', (e) => {
        historyFilters.search = e.target.value;
        renderHistory();
    });

    document.getElementById('historyActionFilter').addEventListener('change', (e) => {
        historyFilters.action = e.target.value;
        renderHistory();
    });
}

// ===== AUTENTICACIÓN =====
function login(username, password) {
    // Verificar usuario demo
    if (username === DEMO_USER.username && password === DEMO_USER.password) {
        currentUser = DEMO_USER;
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
        showDashboard();
        document.getElementById('loginError').textContent = '';
        return;
    }

    // Verificar usuarios registrados
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
        currentUser = user;
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
        showDashboard();
        document.getElementById('loginError').textContent = '';
    } else {
        document.getElementById('loginError').textContent = 'Mmm... le pifiaste, Usuario o contraseña incorrectos';
    }
}

function register(firstName, lastName, username, password, passwordConfirm) {
    // Validaciones
    if (!firstName || !lastName || !username || !password || !passwordConfirm) {
        document.getElementById('registerError').textContent = 'No seas fiaca y completa todos los campos';
        return;
    }

    if (password.length < 4) {
        document.getElementById('registerError').textContent = 'La contraseña debe tener al menos 4 caracteres';
        return;
    }

    if (password !== passwordConfirm) {
        document.getElementById('registerError').textContent = 'Las contraseñas no coinciden';
        return;
    }

    // Verificar si el usuario ya existe
    if (username === DEMO_USER.username) {
        document.getElementById('registerError').textContent = 'Este nombre de usuario no está disponible';
        return;
    }

    if (users.find(u => u.username === username)) {
        document.getElementById('registerError').textContent = 'Este nombre de usuario ya está en uso';
        return;
    }

    // Crear nuevo usuario
    const newUser = {
        id: Date.now().toString(),
        username,
        password,
        firstName,
        lastName,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers();

    // Mostrar mensaje de éxito y redirigir al login
    Swal.fire({
        title: '¡Cuenta creada!',
        text: 'Bien ahí!!! creaste tu cuenta!. Ya podés iniciar sesión...y ponerte a chambear.',
        imageUrl: 'assets/imagenes/homero.png',
        imageWidth: 300,
        imageHeight: 300,
        imageAlt: 'Homero trabajando',
        confirmButtonColor: '#c85931',
        confirmButtonText: 'Chambear!'
    }).then(() => {
        showLoginScreen();
        // Prellenar el usuario
        document.getElementById('loginUser').value = username;
    });

    document.getElementById('registerError').textContent = '';
}

function showLoginScreen() {
    document.getElementById('registerScreen').classList.remove('active');
    document.getElementById('loginScreen').classList.add('active');
    document.getElementById('registerForm').reset();
    document.getElementById('registerError').textContent = '';
}

function showRegisterScreen() {
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('registerScreen').classList.add('active');
    document.getElementById('loginError').textContent = '';
}

function logout() {
    currentUser = null;
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    showLogin();
}

function checkAuth() {
    // Cargar usuarios primero
    const savedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
    users = savedUsers ? JSON.parse(savedUsers) : [];

    const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        loadData();
        showDashboard();
    } else {
        showLogin();
    }
}

function showLogin() {
    document.getElementById('loginScreen').classList.add('active');
    document.getElementById('registerScreen').classList.remove('active');
    document.getElementById('dashboardScreen').classList.remove('active');
    document.getElementById('loginUser').value = '';
    document.getElementById('loginPassword').value = '';
}

function showDashboard() {
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('registerScreen').classList.remove('active');
    document.getElementById('dashboardScreen').classList.add('active');
    document.getElementById('userGreeting').textContent = `Hola, ${currentUser.firstName}`;
}

// ===== GESTIÓN DE DATOS =====
function loadData() {
    // Cargar usuarios
    const savedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
    users = savedUsers ? JSON.parse(savedUsers) : [];

    // Cargar productos
    const savedProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    products = savedProducts ? JSON.parse(savedProducts) : [];

    // Cargar pedidos
    const savedOrders = localStorage.getItem(STORAGE_KEYS.ORDERS);
    orders = savedOrders ? JSON.parse(savedOrders) : [];

    // Cargar movimientos
    const savedMovements = localStorage.getItem(STORAGE_KEYS.MOVEMENTS);
    movements = savedMovements ? JSON.parse(savedMovements) : [];

    renderProducts();
    updateStats();
    updateFilters();
    updateOrderBadge();
}

function saveUsers() {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function saveProducts() {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

function saveOrders() {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
}

function saveMovements() {
    localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));
}

function addMovement(action, details) {
    const movement = {
        id: Date.now().toString(),
        action,
        userName: `${currentUser.firstName} ${currentUser.lastName}`,
        timestamp: new Date().toISOString(),
        details
    };
    movements.unshift(movement);
    saveMovements();
}

// ===== TABS =====
function showTab(tabName) {
    currentTab = tabName;

    // Actualizar botones de tabs
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.closest('.tab-btn').classList.add('active');

    // Actualizar contenido de tabs
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));

    switch (tabName) {
        case 'stock':
            document.getElementById('stockTab').classList.add('active');
            renderProducts();
            updateStats();
            break;
        case 'orders':
            document.getElementById('ordersTab').classList.add('active');
            renderOrders();
            break;
        case 'history':
            document.getElementById('historyTab').classList.add('active');
            renderHistory();
            break;
    }
}

// ===== PRODUCTOS =====
function renderProducts() {
    let filteredProducts = [...products];

    // Aplicar filtros
    if (filters.search) {
        const search = filters.search.toLowerCase();
        filteredProducts = filteredProducts.filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.sku.toLowerCase().includes(search)
        );
    }

    if (filters.category) {
        filteredProducts = filteredProducts.filter(p => p.category === filters.category);
    }

    const tbody = document.getElementById('productsTable');

    if (filteredProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No hay productos que coincidan con los filtros</td></tr>';
        return;
    }

    tbody.innerHTML = filteredProducts.map(product => {
        const stockStatus = product.quantity <= product.minStock ? 'low' : 'ok';
        const statusText = product.quantity <= product.minStock ? 'Stock Bajo' : 'OK';

        return `
            <tr>
                <td><strong>${product.sku}</strong></td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>
                    <div class="stock-display">
                        <span id="stockValue_${product.id}">${product.quantity}</span>
                        <button class="edit-stock-btn" onclick="toggleStockEdit('${product.id}')">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                    </div>
                    <div id="stockEdit_${product.id}" class="stock-edit" style="display: none;">
                        <input type="number" id="stockInput_${product.id}" value="${product.quantity}" min="0">
                        <button class="btn-small btn-primary" onclick="saveStockEdit('${product.id}')">Guardar</button>
                        <button class="btn-small btn-outline" onclick="toggleStockEdit('${product.id}')">Cancelar</button>
                    </div>
                </td>
                <td>${product.minStock}</td>
                <td><span class="status-badge status-${stockStatus}">${statusText}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" onclick="editProduct('${product.id}')" title="Editar">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-icon btn-danger" onclick="deleteProduct('${product.id}')" title="Eliminar">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    checkLowStock();
}

function updateStats() {
    document.getElementById('totalProducts').textContent = products.length;

    const totalStock = products.reduce((sum, p) => sum + p.quantity, 0);
    document.getElementById('totalStock').textContent = totalStock;

    const lowStock = products.filter(p => p.quantity <= p.minStock);
    document.getElementById('lowStockCount').textContent = lowStock.length;
}

function updateFilters() {
    const categories = [...new Set(products.map(p => p.category))];
    const categoryFilter = document.getElementById('categoryFilter');

    const currentValue = categoryFilter.value;
    categoryFilter.innerHTML = '<option value="">Todas las categorías</option>' +
        categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    categoryFilter.value = currentValue;
}

function checkLowStock() {
    const lowStock = products.filter(p => p.quantity <= p.minStock);
    const alert = document.getElementById('lowStockAlert');

    if (lowStock.length > 0) {
        document.getElementById('lowStockTitle').textContent = `${lowStock.length} producto${lowStock.length > 1 ? 's' : ''} con stock bajo`;
        document.getElementById('lowStockList').innerHTML = lowStock.map(p =>
            `<div class="low-stock-item">${p.name} - Stock: ${p.quantity} (Mínimo: ${p.minStock})</div>`
        ).join('');
        alert.style.display = 'block';
    } else {
        alert.style.display = 'none';
    }
}

function showAddProductModal() {
    editingProduct = null;
    document.getElementById('productModalTitle').textContent = 'Nuevo Producto';
    document.getElementById('productForm').reset();
    document.getElementById('productModal').classList.add('active');
}

function editProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    editingProduct = product;
    document.getElementById('productModalTitle').textContent = 'Editar Producto';
    document.getElementById('productSku').value = product.sku;
    document.getElementById('productName').value = product.name;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productSupplier').value = product.supplier || '';
    document.getElementById('productQuantity').value = product.quantity;
    document.getElementById('productMinStock').value = product.minStock;

    document.getElementById('productModal').classList.add('active');
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
    editingProduct = null;
}

function saveProduct() {
    const sku = document.getElementById('productSku').value;
    const name = document.getElementById('productName').value;
    const category = document.getElementById('productCategory').value;
    const supplier = document.getElementById('productSupplier').value;
    const quantity = parseInt(document.getElementById('productQuantity').value);
    const minStock = parseInt(document.getElementById('productMinStock').value);

    if (editingProduct) {
        // Editar producto existente
        const oldQuantity = editingProduct.quantity;
        editingProduct.sku = sku;
        editingProduct.name = name;
        editingProduct.category = category;
        editingProduct.supplier = supplier;
        editingProduct.quantity = quantity;
        editingProduct.minStock = minStock;
        editingProduct.updatedAt = new Date().toISOString();

        addMovement('product_updated', {
            productId: editingProduct.id,
            productName: name,
            oldQuantity,
            newQuantity: quantity
        });
    } else {
        // Crear nuevo producto
        const product = {
            id: Date.now().toString(),
            sku,
            name,
            category,
            supplier,
            quantity,
            minStock,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        products.unshift(product);

        addMovement('product_created', {
            productId: product.id,
            productName: name,
            initialQuantity: quantity
        });
    }

    saveProducts();
    closeProductModal();
    renderProducts();
    updateStats();
    updateFilters();
}

function deleteProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    Swal.fire({
        title: '¿Estás seguro?',
        text: `Mirá que si echás moco no hay vuelta atrás. Se va a eliminar "${product.name}"`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#c85931',
        cancelButtonColor: '#b3907a',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            products = products.filter(p => p.id !== productId);

            addMovement('product_deleted', {
                productId: product.id,
                productName: product.name,
                quantity: product.quantity
            });

            saveProducts();
            renderProducts();
            updateStats();
            updateFilters();

            Swal.fire({
                icon: 'success',
                title: 'Eliminado',
                text: 'Ese producto ya fue',
                confirmButtonColor: '#c85931',
                timer: 2000
            });
        }
    });
}

function toggleStockEdit(productId) {
    const display = document.getElementById(`stockValue_${productId}`).parentElement;
    const edit = document.getElementById(`stockEdit_${productId}`);

    if (edit.style.display === 'none') {
        display.style.display = 'none';
        edit.style.display = 'flex';
        document.getElementById(`stockInput_${productId}`).focus();
    } else {
        display.style.display = 'flex';
        edit.style.display = 'none';
    }
}

function saveStockEdit(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const newQuantity = parseInt(document.getElementById(`stockInput_${productId}`).value);
    const oldQuantity = product.quantity;

    if (newQuantity !== oldQuantity) {
        product.quantity = newQuantity;
        product.updatedAt = new Date().toISOString();

        addMovement('stock_change', {
            productId: product.id,
            productName: product.name,
            oldQuantity,
            newQuantity,
            difference: newQuantity - oldQuantity,
            reason: 'Ajuste manual'
        });

        saveProducts();
        renderProducts();
        updateStats();
    }

    toggleStockEdit(productId);
}

// ===== PEDIDOS =====
function showNewOrderModal() {
    currentOrder = null;
    orderProductsTemp = [];
    document.getElementById('orderModalTitle').textContent = 'Nuevo Pedido a Proveedor';
    document.getElementById('orderForm').reset();
    renderOrderProductsList();
    updateOrderProductSelect();
    document.getElementById('orderModal').classList.add('active');
}

function closeOrderModal() {
    document.getElementById('orderModal').classList.remove('active');
    currentOrder = null;
    orderProductsTemp = [];
}

function updateOrderProductSelect() {
    const select = document.getElementById('orderProductSelect');
    select.innerHTML = '<option value="">Seleccionar producto...</option>' +
        products.map(p => `<option value="${p.id}">${p.name} (${p.sku})</option>`).join('');
}

function addProductToOrder() {
    const productId = document.getElementById('orderProductSelect').value;
    const quantity = parseInt(document.getElementById('orderProductQty').value);

    if (!productId || !quantity || quantity <= 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Atención',
            text: 'Por favor selecciona un producto y una cantidad válida',
            confirmButtonColor: '#c85931'
        });
        return;
    }

    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Verificar si el producto ya está en la lista
    const existingIndex = orderProductsTemp.findIndex(p => p.productId === productId);
    if (existingIndex >= 0) {
        orderProductsTemp[existingIndex].quantity += quantity;
    } else {
        orderProductsTemp.push({
            productId,
            productName: product.name,
            productSku: product.sku,
            quantity,
            receivedQuantity: 0
        });
    }

    document.getElementById('orderProductSelect').value = '';
    document.getElementById('orderProductQty').value = '';
    renderOrderProductsList();
}

function removeProductFromOrder(index) {
    orderProductsTemp.splice(index, 1);
    renderOrderProductsList();
}

function renderOrderProductsList() {
    const container = document.getElementById('orderProductsList');

    if (orderProductsTemp.length === 0) {
        container.innerHTML = '<p class="empty-message">No hay productos agregados al pedido. Si no encontrás el producto que necesitás, crealo primero en stock</p>';
        return;
    }

    container.innerHTML = orderProductsTemp.map((item, index) => `
        <div class="transfer-product-item">
            <div class="product-info">
                <span class="product-name">${item.productName}</span>
                <span class="product-sku">SKU: ${item.productSku}</span>
            </div>
            <div class="product-qty">
                <span>Cantidad: ${item.quantity}</span>
                <button type="button" class="btn-icon btn-danger" onclick="removeProductFromOrder(${index})">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
}

function saveOrder() {
    const supplier = document.getElementById('orderSupplier').value;
    const notes = document.getElementById('orderNotes').value;

    if (!supplier) {
        Swal.fire({
            icon: 'warning',
            title: 'Atención',
            text: 'Por favor ingresa el nombre del proveedor',
            confirmButtonColor: '#c85931'
        });
        return;
    }

    if (orderProductsTemp.length === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Atención',
            text: 'Por favor agrega al menos un producto al pedido',
            confirmButtonColor: '#c85931'
        });
        return;
    }

    const order = {
        id: Date.now().toString(),
        supplier,
        products: orderProductsTemp,
        status: 'pending',
        createdBy: `${currentUser.firstName} ${currentUser.lastName}`,
        createdAt: new Date().toISOString(),
        notes
    };

    orders.unshift(order);

    addMovement('order_created', {
        orderId: order.id,
        supplier,
        productsCount: orderProductsTemp.length,
        totalQuantity: orderProductsTemp.reduce((sum, p) => sum + p.quantity, 0)
    });

    saveOrders();
    closeOrderModal();
    renderOrders();
    updateOrderBadge();
}

function renderOrders() {
    let filteredOrders = [...orders];

    if (orderFilter !== 'all') {
        filteredOrders = filteredOrders.filter(o => o.status === orderFilter);
    }

    const container = document.getElementById('ordersContainer');

    if (filteredOrders.length === 0) {
        container.innerHTML = '<div class="empty-state">No hay pedidos para mostrar</div>';
        return;
    }

    container.innerHTML = filteredOrders.map(order => {
        const totalQty = order.products.reduce((sum, p) => sum + p.quantity, 0);
        const receivedQty = order.products.reduce((sum, p) => sum + (p.receivedQuantity || 0), 0);

        let statusClass = '';
        let statusText = '';
        switch (order.status) {
            case 'pending':
                statusClass = 'warning';
                statusText = 'Pendiente';
                break;
            case 'partial':
                statusClass = 'info';
                statusText = 'Parcial';
                break;
            case 'received':
                statusClass = 'success';
                statusText = 'Recibido';
                break;
            case 'cancelled':
                statusClass = 'danger';
                statusText = 'Cancelado';
                break;
        }

        return `
            <div class="transfer-card">
                <div class="transfer-header">
                    <div>
                        <h3>Proveedor: ${order.supplier}</h3>
                        <p class="transfer-date">
                            Creado: ${formatDate(order.createdAt)} por ${order.createdBy}
                        </p>
                    </div>
                    <span class="status-badge status-${statusClass}">${statusText}</span>
                </div>

                <div class="transfer-details">
                    <div class="detail-item">
                        <span class="detail-label">Total productos:</span>
                        <span class="detail-value">${order.products.length}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Unidades totales:</span>
                        <span class="detail-value">${totalQty}</span>
                    </div>
                    ${order.status === 'partial' || order.status === 'received' ? `
                        <div class="detail-item">
                            <span class="detail-label">Unidades recibidas:</span>
                            <span class="detail-value">${receivedQty}</span>
                        </div>
                    ` : ''}
                    ${order.notes ? `
                        <div class="detail-item" style="grid-column: 1 / -1;">
                            <span class="detail-label">Notas:</span>
                            <span class="detail-value">${order.notes}</span>
                        </div>
                    ` : ''}
                </div>

                <div class="transfer-products">
                    <h4>Productos:</h4>
                    <ul>
                        ${order.products.map(p => `
                            <li>
                                ${p.productName} (${p.productSku}) - 
                                Solicitadas: ${p.quantity}
                                ${p.receivedQuantity > 0 ? ` | Recibidas: ${p.receivedQuantity}` : ''}
                            </li>
                        `).join('')}
                    </ul>
                </div>

                ${order.status === 'pending' || order.status === 'partial' ? `
                    <div class="transfer-actions">
                        <button class="btn btn-primary" onclick="showReceiveOrderModal('${order.id}')">
                            Recibir Pedido
                        </button>
                        ${order.status === 'pending' ? `
                            <button class="btn btn-danger" onclick="cancelOrder('${order.id}')">
                                Cancelar Pedido
                            </button>
                        ` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

function filterOrders(status) {
    orderFilter = status;

    // Actualizar botones activos
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    renderOrders();
}

function cancelOrder(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    Swal.fire({
        title: '¿Cancelar pedido?',
        text: '¿Estás seguro de cancelar este pedido?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#c85931',
        cancelButtonColor: '#b3907a',
        confirmButtonText: 'Sí, cancelar pedido',
        cancelButtonText: 'No'
    }).then((result) => {
        if (result.isConfirmed) {
            order.status = 'cancelled';
            order.cancelledBy = `${currentUser.firstName} ${currentUser.lastName}`;
            order.cancelledAt = new Date().toISOString();

            addMovement('order_cancelled', {
                orderId: order.id,
                supplier: order.supplier
            });

            saveOrders();
            renderOrders();
            updateOrderBadge();

            Swal.fire({
                icon: 'success',
                title: 'Pedido cancelado',
                text: 'El pedido ha sido cancelado exitosamente',
                confirmButtonColor: '#c85931',
                timer: 2000
            });
        }
    });
}

function showReceiveOrderModal(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    currentOrder = order;

    const totalQty = order.products.reduce((sum, p) => sum + p.quantity, 0);
    const receivedQty = order.products.reduce((sum, p) => sum + (p.receivedQuantity || 0), 0);

    document.getElementById('receiveOrderInfo').innerHTML = `
        <div class="info-grid">
            <div class="info-item">
                <span class="info-label">Proveedor:</span>
                <span class="info-value">${order.supplier}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Total productos:</span>
                <span class="info-value">${order.products.length}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Unidades totales:</span>
                <span class="info-value">${totalQty}</span>
            </div>
            ${order.status === 'partial' ? `
                <div class="info-item">
                    <span class="info-label">Ya recibidas:</span>
                    <span class="info-value">${receivedQty}</span>
                </div>
            ` : ''}
        </div>
    `;

    const productsListHtml = order.products.map((product, index) => {
        const alreadyReceived = product.receivedQuantity || 0;
        const pending = product.quantity - alreadyReceived;

        return `
            <div class="receive-product-item">
                <div class="product-info">
                    <span class="product-name">${product.productName}</span>
                    <span class="product-sku">SKU: ${product.productSku}</span>
                    <span class="product-qty-info">
                        Solicitadas: ${product.quantity} | 
                        ${alreadyReceived > 0 ? `Ya recibidas: ${alreadyReceived} | ` : ''}
                        Pendientes: ${pending}
                    </span>
                </div>
                <div class="qty-input-group">
                    <label>Cantidad a recibir:</label>
                    <input type="number" 
                           id="receiveOrderQty_${index}" 
                           min="0" 
                           max="${pending}" 
                           value="${pending}" 
                           class="qty-input">
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('receiveOrderProductsList').innerHTML = productsListHtml;
    document.getElementById('receiveOrderNotes').value = '';

    document.getElementById('receiveOrderModal').classList.add('active');
}

function closeReceiveOrderModal() {
    document.getElementById('receiveOrderModal').classList.remove('active');
    currentOrder = null;
}

function confirmReceiveOrder() {
    if (!currentOrder) return;

    const receivedProducts = currentOrder.products.map((product, index) => {
        const receivedQty = parseInt(document.getElementById(`receiveOrderQty_${index}`).value) || 0;
        return {
            ...product,
            newlyReceived: receivedQty,
            receivedQuantity: (product.receivedQuantity || 0) + receivedQty
        };
    });

    const notes = document.getElementById('receiveOrderNotes').value.trim();

    const totalReceived = receivedProducts.reduce((sum, p) => sum + p.newlyReceived, 0);
    if (totalReceived === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Atención',
            text: 'Tenés que recibir al menos una unidad',
            confirmButtonColor: '#c85931'
        });
        return;
    }

    // Actualizar stock de productos
    receivedProducts.forEach(receivedProduct => {
        if (receivedProduct.newlyReceived > 0) {
            const product = products.find(p => p.id === receivedProduct.productId);
            if (product) {
                const oldQuantity = product.quantity;
                product.quantity += receivedProduct.newlyReceived;
                product.updatedAt = new Date().toISOString();

                addMovement('stock_change', {
                    productId: product.id,
                    productName: product.name,
                    oldQuantity,
                    newQuantity: product.quantity,
                    difference: receivedProduct.newlyReceived,
                    reason: `Pedido recibido - Proveedor: ${currentOrder.supplier}`
                });
            }
        }
    });

    // Determinar nuevo estado del pedido
    const totalOrdered = receivedProducts.reduce((sum, p) => sum + p.quantity, 0);
    const totalNowReceived = receivedProducts.reduce((sum, p) => sum + p.receivedQuantity, 0);

    let newStatus = 'received';
    if (totalNowReceived < totalOrdered) {
        newStatus = 'partial';
    }

    // Actualizar pedido
    currentOrder.products = receivedProducts;
    currentOrder.status = newStatus;
    currentOrder.receivedBy = `${currentUser.firstName} ${currentUser.lastName}`;
    currentOrder.receivedAt = new Date().toISOString();
    if (notes) currentOrder.notes = notes;

    addMovement(newStatus === 'received' ? 'order_received' : 'order_partial_received', {
        orderId: currentOrder.id,
        supplier: currentOrder.supplier,
        receivedQuantity: totalReceived
    });

    saveProducts();
    saveOrders();
    closeReceiveOrderModal();
    renderOrders();
    updateOrderBadge();

    if (currentTab === 'stock') {
        renderProducts();
        updateStats();
    }

    Swal.fire({
        icon: 'success',
        title: newStatus === 'received' ? 'Pedido recibido' : 'Pedido recibido parcialmente',
        text: `Se han recibido ${totalReceived} unidades exitosamente`,
        confirmButtonColor: '#c85931',
        timer: 2000
    });
}

function updateOrderBadge() {
    const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'partial').length;
    const badge = document.getElementById('orderBadge');

    if (pendingOrders > 0) {
        badge.textContent = pendingOrders;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
}

// ===== HISTORIAL =====
function renderHistory() {
    let filteredMovements = [...movements];

    if (historyFilters.search) {
        const search = historyFilters.search.toLowerCase();
        filteredMovements = filteredMovements.filter(m =>
            m.userName.toLowerCase().includes(search) ||
            JSON.stringify(m.details).toLowerCase().includes(search)
        );
    }

    if (historyFilters.action) {
        filteredMovements = filteredMovements.filter(m => m.action === historyFilters.action);
    }

    const tbody = document.getElementById('historyTable');

    if (filteredMovements.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No hay movimientos que coincidan con los filtros</td></tr>';
        return;
    }

    tbody.innerHTML = filteredMovements.map(movement => {
        const actionText = getActionText(movement.action);
        const details = formatMovementDetails(movement);

        return `
            <tr>
                <td>${formatDate(movement.timestamp)}</td>
                <td>${movement.userName}</td>
                <td>${actionText}</td>
                <td>${details}</td>
            </tr>
        `;
    }).join('');
}

function getActionText(action) {
    const actions = {
        'product_created': 'Producto creado',
        'product_updated': 'Producto actualizado',
        'product_deleted': 'Producto eliminado',
        'stock_change': 'Cambio de stock',
        'order_created': 'Pedido creado',
        'order_received': 'Pedido recibido',
        'order_partial_received': 'Pedido parcial recibido',
        'order_cancelled': 'Pedido cancelado'
    };
    return actions[action] || action;
}

function formatMovementDetails(movement) {
    const d = movement.details;

    switch (movement.action) {
        case 'product_created':
            return `Producto: ${d.productName}, Stock inicial: ${d.initialQuantity}`;

        case 'product_updated':
            return `Producto: ${d.productName}, Stock: ${d.oldQuantity} → ${d.newQuantity}`;

        case 'product_deleted':
            return `Producto eliminado: ${d.productName}, Stock: ${d.quantity}`;

        case 'stock_change':
            const diff = d.difference > 0 ? `+${d.difference}` : d.difference;
            return `${d.productName}: ${d.oldQuantity} → ${d.newQuantity} (${diff}) - ${d.reason}`;

        case 'order_created':
            return `Pedido a: ${d.supplier}, ${d.productsCount} productos (${d.totalQuantity} unidades)`;

        case 'order_received':
        case 'order_partial_received':
            return `Pedido de: ${d.supplier}, Recibidas: ${d.receivedQuantity} unidades`;

        case 'order_cancelled':
            return `Pedido cancelado: ${d.supplier}`;

        default:
            return JSON.stringify(d);
    }
}

// ===== EXPORTAR =====
function exportToExcel() {
    if (products.length === 0) {
        Swal.fire({
            icon: 'info',
            title: 'Sin datos',
            text: 'No hay productos para exportar',
            confirmButtonColor: '#c85931'
        });
        return;
    }

    let csv = 'SKU,Nombre,Categoría,Proveedor,Stock,Stock Mínimo,Estado\n';

    products.forEach(p => {
        const status = p.quantity <= p.minStock ? 'Stock Bajo' : 'OK';
        csv += `"${p.sku}","${p.name}","${p.category}","${p.supplier || ''}",${p.quantity},${p.minStock},"${status}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `stock_humahuaca_${formatDateForFile(new Date())}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    Swal.fire({
        icon: 'success',
        title: 'Exportado',
        text: 'El archivo se ha descargado exitosamente',
        confirmButtonColor: '#c85931',
        timer: 2000
    });
}

// ===== UTILIDADES =====
function formatDate(dateString) {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
}

function formatDateForFile(date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}${month}${day}`;
}

// ===== EXPONER FUNCIONES GLOBALMENTE =====
window.logout = logout;
window.showTab = showTab;
window.showAddProductModal = showAddProductModal;
window.closeProductModal = closeProductModal;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.toggleStockEdit = toggleStockEdit;
window.saveStockEdit = saveStockEdit;
window.exportToExcel = exportToExcel;
window.showNewOrderModal = showNewOrderModal;
window.closeOrderModal = closeOrderModal;
window.addProductToOrder = addProductToOrder;
window.removeProductFromOrder = removeProductFromOrder;
window.filterOrders = filterOrders;
window.cancelOrder = cancelOrder;
window.showReceiveOrderModal = showReceiveOrderModal;
window.closeReceiveOrderModal = closeReceiveOrderModal;
window.confirmReceiveOrder = confirmReceiveOrder;
window.showLoginScreen = showLoginScreen;
window.showRegisterScreen = showRegisterScreen;
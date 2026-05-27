let products = [];
let orders = [];
let catData = [
    { id: "all", name: "सर्व" },
    { id: "veg", name: "भाजीपाला" },
    { id: "fruit", name: "फळे" },
    { id: "dry", name: "सुका मेवा" }
];
let siteSettings = { pass: 'gavathi123' };

// Expose functions to window for inline HTML onclick handlers
window.checkLogin = checkLogin;
window.showSection = showSection;
window.showModal = showModal;
window.hideModal = hideModal;
window.saveProduct = saveProduct;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.showCatModal = showCatModal;
window.hideCatModal = hideCatModal;
window.saveCategory = saveCategory;
window.deleteCategory = deleteCategory;
window.saveSettings = saveSettings;
window.clearAllOrders = clearAllOrders;
window.updateOrderStatus = updateOrderStatus;
window.deleteOrder = deleteOrder;
window.showOrderModal = showOrderModal;
window.hideOrderModal = hideOrderModal;
window.saveOrder = saveOrder;
window.renderOrders = renderOrders;

// Single helper function to pull latest data from PHP/MySQL
async function fetchInitialData() {
    try {
        const res = await fetch('api.php?action=get_data');
        const data = await res.json();
        
        if (data.success) {
            siteSettings = data.settings || { pass: 'gavathi123' };
            
            // Map categories
            if (data.categories && data.categories.length > 0) {
                catData = [{ id: "all", name: "सर्व" }, ...data.categories];
            }
            
            // Map products
            products = (data.products || []).map(p => ({
                docId: p.id,
                ...p
            }));
            
            // Render UI lists
            renderProducts();
            renderCategories();
            
            // Fetch orders & users
            await fetchOrders();
            await fetchUsers();
        }
    } catch (error) {
        console.error("Error fetching data from local API:", error);
    }
}

async function fetchOrders() {
    try {
        const res = await fetch('api.php?action=get_orders');
        const data = await res.json();
        if (data.success) {
            orders = data.orders || [];
            renderOrders();
            renderDashboard();
        }
    } catch (error) {
        console.error("Error fetching orders:", error);
    }
}

async function fetchUsers() {
    try {
        const res = await fetch('api.php?action=get_users');
        const data = await res.json();
        if (data.success) {
            renderUsers(data.users || []);
        }
    } catch (error) {
        console.error("Error fetching users:", error);
    }
}

function checkLogin() {
    // Fast initial settings fetch to get the current correct password
    fetch('api.php?action=get_data')
        .then(res => res.json())
        .then(data => {
            if (data.success && data.settings) {
                siteSettings = data.settings;
            }
            const pass = document.getElementById('admin-pass').value;
            if (pass === (siteSettings.pass || 'gavathi123')) {
                document.getElementById('login-screen').style.display = 'none';
                document.getElementById('admin-panel').style.display = 'block';
                fetchInitialData();
                showSection('dashboard');
            } else {
                document.getElementById('login-err').style.display = 'block';
            }
        })
        .catch(err => {
            console.error("Login verification failed", err);
            // Fallback check
            const pass = document.getElementById('admin-pass').value;
            if (pass === 'gavathi123') {
                document.getElementById('login-screen').style.display = 'none';
                document.getElementById('admin-panel').style.display = 'block';
                fetchInitialData();
                showSection('dashboard');
            } else {
                document.getElementById('login-err').style.display = 'block';
            }
        });
}

function showSection(id) {
    document.getElementById('section-dashboard').style.display = id === 'dashboard' ? 'block' : 'none';
    document.getElementById('section-products').style.display = id === 'products' ? 'block' : 'none';
    document.getElementById('section-categories').style.display = id === 'categories' ? 'block' : 'none';
    document.getElementById('section-orders').style.display = id === 'orders' ? 'block' : 'none';
    document.getElementById('section-users').style.display = id === 'users' ? 'block' : 'none';
    document.getElementById('section-settings').style.display = id === 'settings' ? 'block' : 'none';
    
    document.querySelectorAll('.sidebar div').forEach(el => el.style.opacity = '0.7');
    const navItem = document.getElementById('nav-' + id);
    if (navItem) navItem.style.opacity = '1';
    
    if (id === 'dashboard') fetchOrders();
    if (id === 'settings') loadSettingsUI();
    if (id === 'categories') renderCategories();
    if (id === 'products') fetchInitialData();
    if (id === 'users') fetchUsers();
}

function renderDashboard() {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + parseInt(o.total || 0), 0);
    const pendingOrders = orders.filter(o => o.status !== 'Completed').length;

    document.getElementById('stat-orders').textContent = totalOrders;
    document.getElementById('stat-revenue').textContent = '₹' + totalRevenue;
    document.getElementById('stat-pending').textContent = pendingOrders;
}

function renderUsers(users) {
    const tbody = document.querySelector('#users-table tbody');
    if(!tbody) return;
    
    if(users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:30px; color:#999;">No users registered yet.</td></tr>';
        return;
    }
    
    tbody.innerHTML = users.map(u => `
        <tr>
            <td><div style="display:flex; align-items:center; gap:10px;"><div style="width:30px; height:30px; border-radius:50%; background:var(--primary); color:white; display:flex; align-items:center; justify-content:center; font-weight:bold;">${(u.name || 'U').charAt(0).toUpperCase()}</div> ${u.name}</div></td>
            <td>${u.phone}</td>
            <td>${u.date || 'N/A'}</td>
        </tr>
    `).join('');
}

function renderCategories() {
    const tbody = document.querySelector('#category-table tbody');
    if (!tbody) return;
    tbody.innerHTML = catData.map(c => `
        <tr>
            <td>${c.name}</td>
            <td>${c.id}</td>
            <td>
                ${c.id !== 'all' ? `<button onclick="deleteCategory('${c.id}')" style="border:none; background:none; color:red; cursor:pointer;"><i class="fas fa-trash"></i></button>` : ''}
            </td>
        </tr>
    `).join('');
    updateProductCatSelect();
}

function showCatModal() { document.getElementById('category-modal').style.display = 'flex'; }
function hideCatModal() { document.getElementById('category-modal').style.display = 'none'; }

async function saveCategory() {
    const name = document.getElementById('c-name').value;
    const id = document.getElementById('c-id').value;
    if(name && id) {
        try {
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save_category',
                    id: id,
                    name: name
                })
            });
            const result = await res.json();
            if (result.success) {
                hideCatModal();
                fetchInitialData();
            } else {
                alert("Error saving category: " + result.error);
            }
        } catch (e) {
            console.error(e);
        }
    }
}

async function deleteCategory(id) {
    if(confirm("Are you sure?")) {
        try {
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'delete_category',
                    id: id
                })
            });
            const result = await res.json();
            if (result.success) {
                fetchInitialData();
            } else {
                alert("Error: " + result.error);
            }
        } catch (e) {
            console.error(e);
        }
    }
}

function updateProductCatSelect() {
    const select = document.getElementById('p-cat');
    if(!select) return;
    const currentVal = select.value;
    select.innerHTML = catData.filter(c => c.id !== 'all').map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    if(currentVal) select.value = currentVal;
}

function loadSettingsUI() {
    const config = siteSettings;
    document.getElementById('s-name').value = config.name || "सब्जीवाला";
    document.getElementById('s-whatsapp').value = config.whatsapp || "9552694772";
    document.getElementById('s-slogan').value = config.slogan || "शिवारातून थेट ताटात ...";
    document.getElementById('s-logo').value = config.logo || "https://gavathishetmal.com/assets/img_670175.webp";
    document.getElementById('s-hero').value = config.hero || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1350&q=80";
    document.getElementById('s-about').value = config.about || "";
    document.getElementById('s-t1-name').value = config.t1Name || "";
    document.getElementById('s-t1-text').value = config.t1Text || "";
    document.getElementById('s-t2-name').value = config.t2Name || "";
    document.getElementById('s-t2-text').value = config.t2Text || "";
    document.getElementById('s-popup-active').value = config.popupActive || "yes";
    document.getElementById('s-popup-msg').value = config.popupMsg || "";
    document.getElementById('s-pass').value = config.pass || "gavathi123";
    document.getElementById('s-color-primary').value = config.primaryColor || "#1b5e20";
    document.getElementById('s-color-primary-hex').value = config.primaryColor || "#1b5e20";
    document.getElementById('s-color-accent').value = config.accentColor || "#bf360c";
    document.getElementById('s-color-accent-hex').value = config.accentColor || "#bf360c";
    document.getElementById('s-delivery-mr').value = config.deliveryMr || "उलवे, पनवेल";
    document.getElementById('s-delivery-en').value = config.deliveryEn || "Ulwe, Panvel";
    document.getElementById('s-delivery-pincodes').value = config.deliveryPincodes || "410206, 410218, 410221, 410208";
}

async function saveSettings() {
    const config = {
        name: document.getElementById('s-name').value,
        whatsapp: document.getElementById('s-whatsapp').value,
        slogan: document.getElementById('s-slogan').value,
        logo: document.getElementById('s-logo').value,
        hero: document.getElementById('s-hero').value,
        about: document.getElementById('s-about').value,
        t1Name: document.getElementById('s-t1-name').value,
        t1Text: document.getElementById('s-t1-text').value,
        t2Name: document.getElementById('s-t2-name').value,
        t2Text: document.getElementById('s-t2-text').value,
        popupActive: document.getElementById('s-popup-active').value,
        popupMsg: document.getElementById('s-popup-msg').value,
        pass: document.getElementById('s-pass').value,
        primaryColor: document.getElementById('s-color-primary').value,
        accentColor: document.getElementById('s-color-accent').value,
        deliveryMr: document.getElementById('s-delivery-mr').value,
        deliveryEn: document.getElementById('s-delivery-en').value,
        deliveryPincodes: document.getElementById('s-delivery-pincodes').value
    };

    try {
        const res = await fetch('api.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'save_settings',
                settings: config
            })
        });
        const result = await res.json();
        if (result.success) {
            siteSettings = config;
            alert("Settings saved successfully to MySQL!");
        } else {
            alert("Error: " + result.error);
        }
    } catch (e) {
        console.error(e);
    }
}

function renderProducts() {
    const tbody = document.querySelector('#product-table tbody');
    if (!tbody) return;
    tbody.innerHTML = products.map(p => `
        <tr>
            <td><img src="${p.image}" style="width:40px; height:40px; border-radius:5px; object-fit:cover;"></td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>₹${p.price} / ${p.unit}</td>
            <td><span style="color:${p.stock === 'out' ? 'red' : 'green'}">${p.stock === 'out' ? 'Out of Stock' : 'In Stock'}</span></td>
            <td>
                <button onclick="editProduct('${p.docId}')" style="border:none; background:none; color:blue; cursor:pointer;"><i class="fas fa-edit"></i></button>
                <button onclick="deleteProduct('${p.docId}')" style="border:none; background:none; color:red; cursor:pointer;"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderOrders() {
    const tbody = document.querySelector('#order-table tbody');
    if (!tbody) return;
    const searchTerm = (document.getElementById('order-search')?.value || '').toLowerCase();
    
    const filtered = orders.filter(o => 
        o.customer.toLowerCase().includes(searchTerm) || 
        (o.id && o.id.toString().includes(searchTerm)) ||
        (o.phone && o.phone.includes(searchTerm))
    );

    tbody.innerHTML = filtered.map(o => `
        <tr>
            <td><small>${o.date}</small><br><b>#${o.id || o.docId}</b></td>
            <td>${o.customer}<br><small>${o.phone || ''}</small></td>
            <td style="font-size:0.85rem; max-width:150px;">${o.location || 'N/A'}</td>
            <td style="font-size:0.85rem;">${o.items}</td>
            <td>₹${o.total}<br><small style="color:var(--primary);">${o.payment || 'COD'}</small></td>
            <td><span style="padding:4px 8px; border-radius:4px; background:${o.status === 'Completed' ? '#e8f5e9' : '#fff3e0'}; color:${o.status === 'Completed' ? 'green' : 'orange'}; font-size:0.8rem;">${o.status}</span></td>
            <td>
                <button onclick="updateOrderStatus('${o.docId}', '${o.status}')" style="border:none; background:none; color:green; cursor:pointer;" title="Status बदला"><i class="fas fa-check-circle"></i></button>
                <button onclick="deleteOrder('${o.docId}')" style="border:none; background:none; color:red; cursor:pointer;" title="Delete करा"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

async function clearAllOrders() {
    if (confirm("Delete all orders? This cannot be undone!")) {
        try {
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'clear_all_orders' })
            });
            const result = await res.json();
            if (result.success) {
                fetchOrders();
            }
        } catch (e) {
            console.error(e);
        }
    }
}

async function updateOrderStatus(docId, currentStatus) {
    const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
    try {
        const res = await fetch('api.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'update_order_status',
                id: docId,
                status: newStatus
            })
        });
        const result = await res.json();
        if (result.success) {
            fetchOrders();
        }
    } catch (e) {
        console.error(e);
    }
}

async function deleteOrder(docId) {
    if (confirm("Delete this record?")) {
        try {
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'delete_order',
                    id: docId
                })
            });
            const result = await res.json();
            if (result.success) {
                fetchOrders();
            }
        } catch (e) {
            console.error(e);
        }
    }
}

function showOrderModal() { document.getElementById('order-modal').style.display = 'flex'; }
function hideOrderModal() { document.getElementById('order-modal').style.display = 'none'; }

async function saveOrder() {
    const newO = {
        customer: document.getElementById('o-customer').value,
        items: document.getElementById('o-items').value,
        total: document.getElementById('o-total').value,
        payment: 'COD',
        location: 'Admin Panel'
    };

    try {
        const res = await fetch('api.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'save_order',
                ...newO
            })
        });
        const result = await res.json();
        if (result.success) {
            hideOrderModal();
            fetchOrders();
        }
    } catch (e) {
        console.error(e);
    }
}

function showModal(docId = null) {
    document.getElementById('product-modal').style.display = 'flex';
    if (!docId) {
        document.getElementById('modal-title').textContent = "Add Product";
        document.getElementById('edit-id').value = "";
        document.getElementById('p-name').value = "";
        document.getElementById('p-price').value = "";
        document.getElementById('p-unit').value = "";
        document.getElementById('p-badge').value = "";
        document.getElementById('p-img').value = "";
        document.getElementById('p-img-preview').src = "https://via.placeholder.com/150";
    }
}

function hideModal() { document.getElementById('product-modal').style.display = 'none'; }

async function saveProduct() {
    const docId = document.getElementById('edit-id').value;
    const newP = {
        name: document.getElementById('p-name').value,
        price: parseInt(document.getElementById('p-price').value) || 0,
        unit: document.getElementById('p-unit').value,
        category: document.getElementById('p-cat').value,
        stock: document.getElementById('p-stock').value,
        badge: document.getElementById('p-badge').value,
        image: document.getElementById('p-img').value || "https://via.placeholder.com/150"
    };

    if (docId) {
        newP.id = docId;
    }

    try {
        const res = await fetch('api.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'save_product',
                ...newP
            })
        });
        const result = await res.json();
        if (result.success) {
            hideModal();
            fetchInitialData();
        } else {
            alert("Error saving product: " + result.error);
        }
    } catch (e) {
        console.error(e);
    }
}

function editProduct(docId) {
    const p = products.find(x => String(x.docId) === String(docId));
    if (!p) return;
    showModal(docId);
    document.getElementById('modal-title').textContent = "Edit Product";
    document.getElementById('edit-id').value = p.docId;
    document.getElementById('p-name').value = p.name;
    document.getElementById('p-price').value = p.price;
    document.getElementById('p-unit').value = p.unit;
    document.getElementById('p-cat').value = p.category;
    document.getElementById('p-stock').value = p.stock || 'in';
    document.getElementById('p-badge').value = p.badge || '';
    document.getElementById('p-img').value = p.image;
    document.getElementById('p-img-preview').src = p.image || "https://via.placeholder.com/150";
}

async function deleteProduct(docId) {
    if (confirm("Are you sure?")) {
        try {
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'delete_product',
                    id: docId
                })
            });
            const result = await res.json();
            if (result.success) {
                fetchInitialData();
            } else {
                alert("Error deleting product: " + result.error);
            }
        } catch (e) {
            console.error(e);
        }
    }
}

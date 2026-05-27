class App {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
        this.currentCategory = 'all';
        this.searchTerm = '';
        this.products = [];
        this.categories = [];
        this.config = {};
        
        this.currentUser = null;

        this.init();
        this.registerServiceWorker();
    }

    async init() {
        await this.fetchData();
        this.applyConfig();
        this.renderCategories();
        this.renderProducts();
        this.updateCartUI();
        this.setupEventListeners();
        this.setupAuth();
        this.loadSavedLocation();
        this.showOfferPopup();
    }

    async fetchData() {
        try {
            const res = await fetch('api.php?action=get_data');
            const data = await res.json();
            if (data.success) {
                this.config = data.settings || {};
                localStorage.setItem('siteConfig', JSON.stringify(this.config));
                this.categories = [{ id: 'all', name: 'सर्व उत्पादने' }, ...data.categories];
                this.products = data.products || [];
            } else {
                throw new Error(data.error);
            }
        } catch (e) {
            console.error("Error loading data from MySQL API", e);
            this.config = JSON.parse(localStorage.getItem('siteConfig')) || {
                name: "सब्जीवाला", whatsapp: "9552694772", slogan: "शिवारातून थेट ताटात ..."
            };
            this.categories = [
                { id: 'all', name: 'सर्व उत्पादने' },
                { id: 'veg', name: 'भाजीपाला (Veg)' },
                { id: 'fruit', name: 'ताजी फळे (Fruits)' },
                { id: 'dry', name: 'सुка मेवा (Dry Fruits)' }
            ];
            this.products = [];
        }
    }

    applyConfig() {
        document.querySelector('.brand-info h1').textContent = this.config.name || 'सब्जीवाला';
        document.querySelector('.brand-info p').textContent = this.config.slogan || '';
        const heroEl = document.querySelector('.hero p');
        if (heroEl) heroEl.textContent = this.config.slogan || '';
        
        if (this.config.logo) document.querySelector('.brand img').src = this.config.logo;
        if (this.config.hero) {
            const hero = document.querySelector('.hero');
            if (hero) hero.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), url('${this.config.hero}')`;
        }
        
        const aboutEl = document.getElementById('about-text');
        if (aboutEl && this.config.about) aboutEl.textContent = this.config.about;
        
        const t1Name = document.getElementById('t1-name');
        if (t1Name && this.config.t1Name) t1Name.textContent = this.config.t1Name;
        const t1Text = document.getElementById('t1-text');
        if (t1Text && this.config.t1Text) t1Text.textContent = this.config.t1Text;

        const t2Name = document.getElementById('t2-name');
        if (t2Name && this.config.t2Name) t2Name.textContent = this.config.t2Name;
        const t2Text = document.getElementById('t2-text');
        if (t2Text && this.config.t2Text) t2Text.textContent = this.config.t2Text;

        // Banner area text
        const bannerMr = document.getElementById('banner-areas-mr');
        if (bannerMr) bannerMr.textContent = this.config.deliveryMr || "उलवे, पनवेल";
        const bannerEn = document.getElementById('banner-areas-en');
        if (bannerEn) bannerEn.textContent = this.config.deliveryEn || "Ulwe, Panvel";
        
        // Setup checkout areas
        const areaSelect = document.getElementById('cust-delivery-area');
        if (areaSelect) {
            areaSelect.innerHTML = `<option value="" disabled selected>तुमचे डिलिव्हरी क्षेत्र निवडा (Select Delivery Area)</option>`;
            const deliveryMr = this.config.deliveryMr || "उलवे, पनवेल";
            const deliveryEn = this.config.deliveryEn || "Ulwe, Panvel";
            const mrList = deliveryMr.split(',').map(s => s.trim());
            const enList = deliveryEn.split(',').map(s => s.trim());
            
            mrList.forEach((mrArea, i) => {
                if (mrArea) {
                    const opt = document.createElement('option');
                    opt.value = enList[i] || mrArea;
                    opt.textContent = `${mrArea} (${enList[i] || mrArea})`;
                    areaSelect.appendChild(opt);
                }
            });
            const otherOpt = document.createElement('option');
            otherOpt.value = "Other";
            otherOpt.textContent = "इतर / Other (बाहेरून)";
            areaSelect.appendChild(otherOpt);
        }

        // Populate quick selectors in location picker modal
        const modalQuickSectors = document.getElementById('modal-quick-sectors');
        if (modalQuickSectors) {
            const deliveryMr = this.config.deliveryMr || "उलवे, पनवेल";
            const mrList = deliveryMr.split(',').map(s => s.trim());
            modalQuickSectors.innerHTML = mrList.map(area => `
                <span class="checker-pill" onclick="window.app.selectQuickLocation('${area}')">${area}</span>
            `).join('');
        }

        // Populate delivery checker quick pills
        const quickPills = document.getElementById('checker-quick-pills');
        if (quickPills) {
            const deliveryMr = this.config.deliveryMr || "उलवे, पनवेल";
            const mrList = deliveryMr.split(',').map(s => s.trim());
            quickPills.innerHTML = mrList.map(area => `
                <span class="checker-pill" onclick="document.getElementById('checker-location').value='${area}'; window.app.checkDeliveryAvailability();">${area}</span>
            `).join('');
        }

        // Apply theme colors
        if (this.config.primaryColor) {
            document.documentElement.style.setProperty('--primary', this.config.primaryColor);
        }
        if (this.config.accentColor) {
            document.documentElement.style.setProperty('--accent', this.config.accentColor);
        }
    }

    showOfferPopup() {
        if (this.config.popupActive === 'yes' && this.config.popupMsg) {
            const offerModal = document.getElementById('offer-modal');
            const popupMsg = document.getElementById('popup-msg');
            if (offerModal && popupMsg) {
                popupMsg.textContent = this.config.popupMsg;
                setTimeout(() => {
                    offerModal.style.display = 'flex';
                }, 1000);
            }
        }
    }

    loadSavedLocation() {
        const savedLoc = localStorage.getItem('selectedLocation');
        if (savedLoc) {
            const headerLoc = document.getElementById('header-selected-location');
            if (headerLoc) headerLoc.textContent = savedLoc;
            
            const cartNotice = document.getElementById('cart-location-notice');
            if (cartNotice) cartNotice.style.display = 'none';
        }
    }

    renderCategories() {
        const container = document.getElementById('category-container');
        if (!container) return;
        container.innerHTML = this.categories.map(cat => `
            <div class="category-pill ${this.currentCategory === cat.id ? 'active' : ''}" data-id="${cat.id}">
                ${cat.name}
            </div>
        `).join('');
    }

    renderProducts() {
        const container = document.getElementById('product-grid');
        if (!container) return;

        let filtered = this.products;
        if (this.currentCategory !== 'all') {
            filtered = filtered.filter(p => p.category === this.currentCategory);
        }
        if (this.searchTerm) {
            const term = this.searchTerm.toLowerCase();
            filtered = filtered.filter(p => p.name.toLowerCase().includes(term));
        }

        if (filtered.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 50px; color: #999;">
                    <i class="fas fa-search fa-3x" style="margin-bottom: 20px; opacity: 0.3;"></i>
                    <p>क्षमस्व, कोणतेही उत्पादन आढळले नाही.</p>
                </div>`;
            return;
        }

        container.innerHTML = filtered.map(p => `
            <div class="product-card">
                <div class="product-image">
                    <img src="${p.image || 'https://via.placeholder.com/300x200'}" loading="lazy">
                    ${p.badge ? `<div class="product-badge">${p.badge}</div>` : ''}
                    ${p.stock === 'out' ? `<div style="position:absolute; top:10px; right:10px; background:red; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem; z-index:10;">Out of Stock</div>` : ''}
                </div>
                <div class="product-details">
                    <h3 class="product-name">${p.name}</h3>
                    <p class="product-price">₹${p.price} <small>/ ${p.unit}</small></p>
                    <button class="add-to-cart" data-id="${p.id}" ${p.stock === 'out' ? 'disabled style="opacity:0.5"' : ''}>
                        <i class="fas fa-cart-plus"></i> ताटात भरा
                    </button>
                </div>
            </div>
        `).join('');
    }

    setupEventListeners() {
        document.getElementById('category-container')?.addEventListener('click', (e) => {
            const pill = e.target.closest('.category-pill');
            if (pill) {
                this.currentCategory = pill.dataset.id;
                this.renderCategories();
                this.renderProducts();
            }
        });

        document.getElementById('search-input')?.addEventListener('input', (e) => {
            this.searchTerm = e.target.value;
            this.renderProducts();
        });

        document.getElementById('product-grid')?.addEventListener('click', (e) => {
            const btn = e.target.closest('.add-to-cart');
            if (btn) this.addToCart(btn.dataset.id);
        });
        
        // Bind functions to window so the HTML onclick handlers can find them
        window.toggleCart = this.toggleCart.bind(this);
        window.checkout = this.checkout.bind(this);
        window.handleAuthSubmit = this.handleAuthSubmit.bind(this);
        window.handleLogout = this.handleLogout.bind(this);
        window.showAuthModal = () => {
            document.getElementById('auth-modal').style.display = 'flex';
        };
        window.closeAuthModal = () => document.getElementById('auth-modal').style.display = 'none';

        // Location picker modal triggers
        window.openLocationModal = () => {
            document.getElementById('location-modal').style.display = 'flex';
            const statusEl = document.getElementById('modal-location-status');
            if (statusEl) statusEl.style.display = 'none';
        };
        window.closeLocationModal = () => document.getElementById('location-modal').style.display = 'none';
        window.detectGPSLocation = this.detectGPSLocation.bind(this);
        window.checkPincodeDelivery = this.checkPincodeDelivery.bind(this);
        window.checkDeliveryAvailability = this.checkDeliveryAvailability.bind(this);
        window.onCheckoutAreaChange = this.onCheckoutAreaChange.bind(this);
        window.proceedToPayment = this.proceedToPayment.bind(this);
        window.showUPIDetails = this.showUPIDetails.bind(this);
        window.selectPayment = this.selectPayment.bind(this);
        
        window.app = this;
    }

    detectGPSLocation() {
        const statusEl = document.getElementById('modal-location-status');
        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.className = '';
            statusEl.textContent = "📍 लोकेशन शोधत आहे...";
        }

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((pos) => {
                const lat = pos.coords.latitude.toFixed(4);
                const lon = pos.coords.longitude.toFixed(4);
                const locStr = `Ulwe (GPS: ${lat}, ${lon})`;
                
                document.getElementById('header-selected-location').textContent = locStr;
                localStorage.setItem('selectedLocation', locStr);
                
                const cartNotice = document.getElementById('cart-location-notice');
                if (cartNotice) cartNotice.style.display = 'none';
                
                if (statusEl) {
                    statusEl.className = 'success';
                    statusEl.textContent = `✔️ GPS लोकेशन यशस्वीरित्या मिळाले! (${locStr})`;
                }
                setTimeout(() => window.closeLocationModal(), 1200);
            }, (err) => {
                console.error(err);
                if (statusEl) {
                    statusEl.className = 'error';
                    statusEl.textContent = "❌ GPS लोकेशन मिळवण्यात अपयश आले. कृपया पिनकोड किंवा क्षेत्र निवडा.";
                }
            });
        } else {
            if (statusEl) {
                statusEl.className = 'error';
                statusEl.textContent = "❌ तुमच्या ब्राउझरमध्ये GPS सपोर्ट उपलब्ध नाही.";
            }
        }
    }

    checkPincodeDelivery() {
        const pin = document.getElementById('pincode-input').value.trim();
        const statusEl = document.getElementById('modal-location-status');
        if (!pin || pin.length !== 6 || isNaN(pin)) {
            alert("कृपया योग्य ६-अंकी पिनकोड टाका.");
            return;
        }
        
        const pincodesStr = this.config.deliveryPincodes || "410206, 410218, 410221, 410208";
        const pincodes = pincodesStr.split(',').map(s => s.trim());
        
        if (statusEl) statusEl.style.display = 'block';
        
        if (pincodes.includes(pin)) {
            if (statusEl) {
                statusEl.className = 'success';
                statusEl.textContent = `✔️ अभिनंदन! पिनकोड ${pin} वर डिलिव्हरी उपलब्ध आहे.`;
            }
            document.getElementById('header-selected-location').textContent = `पिनकोड: ${pin}`;
            localStorage.setItem('selectedLocation', `पिनकोड: ${pin}`);
            
            const cartNotice = document.getElementById('cart-location-notice');
            if (cartNotice) cartNotice.style.display = 'none';
            
            setTimeout(() => window.closeLocationModal(), 1200);
        } else {
            if (statusEl) {
                statusEl.className = 'error';
                statusEl.textContent = `❌ क्षमस्व, पिनकोड ${pin} वर डिलिव्हरी सेवा उपलब्ध नाही.`;
            }
        }
    }

    checkDeliveryAvailability() {
        const typed = document.getElementById('checker-location').value.trim().toLowerCase();
        const resultEl = document.getElementById('checker-result');
        if (!typed) {
            alert("कृपया क्षेत्र किंवा पत्ता टाईप करा.");
            return;
        }

        if (resultEl) resultEl.style.display = 'block';
        
        const deliveryEn = (this.config.deliveryEn || "Ulwe, Panvel").toLowerCase();
        const deliveryMr = (this.config.deliveryMr || "उलवे, पनवेल").toLowerCase();
        
        if (deliveryEn.includes(typed) || deliveryMr.includes(typed)) {
            if (resultEl) {
                resultEl.className = 'checker-result success';
                resultEl.innerHTML = `<b>✔️ होय!</b> या क्षेत्रात डिलिव्हरी उपलब्ध आहे.`;
            }
        } else {
            if (resultEl) {
                resultEl.className = 'checker-result error';
                resultEl.innerHTML = `<b>❌ क्षमस्व!</b> या क्षेत्रात थेट डिलिव्हरी उपलब्ध नाही. आम्ही फक्त <b>${this.config.deliveryMr || "उलवे, पनवेल"}</b> मध्ये डिलिव्हरी करतो.`;
            }
        }
    }

    selectQuickLocation(area) {
        document.getElementById('header-selected-location').textContent = area;
        localStorage.setItem('selectedLocation', area);
        
        const cartNotice = document.getElementById('cart-location-notice');
        if (cartNotice) cartNotice.style.display = 'none';

        const statusEl = document.getElementById('modal-location-status');
        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.className = 'success';
            statusEl.textContent = `✔️ ${area} निवडले!`;
        }
        setTimeout(() => window.closeLocationModal(), 1000);
    }

    onCheckoutAreaChange() {
        const area = document.getElementById('cust-delivery-area').value;
        const warningEl = document.getElementById('checkout-area-warning');
        if (warningEl) {
            warningEl.style.display = (area === 'Other') ? 'block' : 'none';
        }
    }

    proceedToPayment() {
        const name = document.getElementById('cust-name').value.trim();
        const phone = document.getElementById('cust-phone').value.trim();
        const area = document.getElementById('cust-delivery-area').value;
        const address = document.getElementById('cust-address').value.trim();
        
        if (!name || !phone || phone.length !== 10 || isNaN(phone) || !area || !address) {
            alert("कृपया नाव, १० अंकी मोबाईल नंबर आणि पूर्ण डिलिव्हरी पत्ता भरा!");
            return;
        }

        // Keep form details in memory
        this.checkoutDetails = { name, phone, area, address };

        document.getElementById('checkout-modal').style.display = 'none';
        document.getElementById('payment-modal').style.display = 'flex';
        
        const total = this.cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
        document.getElementById('pay-amount').textContent = total;
        document.getElementById('upi-details').style.display = 'none';
    }

    showUPIDetails() {
        const detailsEl = document.getElementById('upi-details');
        if (!detailsEl) return;
        
        if (detailsEl.style.display === 'none') {
            detailsEl.style.display = 'block';
            const total = this.cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
            const upiId = this.config.whatsapp === '9552694772' ? '9552694772@apl' : '8169334905@apl';
            const name = this.config.name || "Sabjiwala";
            
            // Set dynamic QR server
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&am=${total}&cu=INR`)}`;
            document.getElementById('upi-qr').src = qrUrl;
            document.getElementById('upi-link').href = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&am=${total}&cu=INR`;
        } else {
            detailsEl.style.display = 'none';
        }
    }

    async selectPayment(method) {
        document.getElementById('upi-details').style.display = 'none';
        document.getElementById('payment-processing').style.display = 'block';

        let paymentLabel = 'COD';
        if (method === 'upi') paymentLabel = 'UPI Online';
        if (method === 'card') paymentLabel = 'Card Payment';

        await this.submitOrder(paymentLabel);
    }

    async submitOrder(paymentMethod) {
        const total = this.cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
        const itemsStr = this.cart.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(', ');
        
        const fullLocation = `${this.checkoutDetails.area} - ${this.checkoutDetails.address}`;

        try {
            // Save to MySQL via local API
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save_order',
                    customer: this.checkoutDetails.name,
                    phone: this.checkoutDetails.phone,
                    location: fullLocation,
                    items: itemsStr,
                    total: total,
                    payment: paymentMethod
                })
            });

            const result = await res.json();
            if (result.success) {
                // Generate dynamic Order Summary for WhatsApp
                const message = `*नवीन ऑर्डर (Sabjiwala)*\n` + 
                    `*ऑर्डर नंबर:* #${result.id}\n` +
                    `*पेमेंट प्रकार:* ${paymentMethod}\n\n` +
                    this.cart.map(item => `- *${item.name}* (${item.quantity} ${item.unit}) : ₹${item.price * item.quantity}`).join('\n') +
                    `\n\n*एकूण रक्कम:* ₹${total}` +
                    `\n*पत्ता:* ${fullLocation}` +
                    `\n*ऑर्डर करणारा:* ${this.checkoutDetails.name} (${this.checkoutDetails.phone})`;

                const waNum = this.config.whatsapp || "9552694772";
                const url = `https://wa.me/91${waNum}?text=${encodeURIComponent(message)}`;
                
                this.cart = [];
                this.saveCart();
                this.updateCartUI();
                this.toggleCart();
                
                document.getElementById('payment-modal').style.display = 'none';
                
                window.open(url, '_blank');
            } else {
                throw new Error(result.error);
            }
        } catch (e) {
            console.error("Order failed", e);
            alert("ऑर्डर सबमिट करण्यात समस्या आली. कृपया पुन्हा प्रयत्न करा.");
            document.getElementById('payment-processing').style.display = 'none';
        }
    }

    addToCart(id) {
        const product = this.products.find(p => String(p.id) === String(id));
        if (!product) return;

        const existing = this.cart.find(item => String(item.id) === String(id));
        if (existing) {
            existing.quantity += 1;
        } else {
            this.cart.push({ ...product, quantity: 1 });
        }
        this.saveCart();
        this.updateCartUI();
        this.showToast(`${product.name} जोडले!`);
    }

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
    }

    updateCartUI() {
        const container = document.getElementById('cart-items');
        const count = document.getElementById('cart-count');
        const totalEl = document.getElementById('cart-total-amount');

        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        if (count) count.textContent = totalItems;
        if (!container) return;

        if (this.cart.length === 0) {
            container.innerHTML = `<div style="text-align:center; padding:50px; color:#999;">तुमचे ताट रिकामे आहे...</div>`;
            if (totalEl) totalEl.textContent = '0';
            return;
        }

        let total = 0;
        container.innerHTML = this.cart.map(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            return `
                <div class="cart-item" style="display:flex; gap:15px; margin-bottom:20px; align-items:center; border-bottom:1px solid #eee; padding-bottom:15px;">
                    <img src="${item.image}" style="width:50px; height:50px; border-radius:8px; object-fit:cover;">
                    <div style="flex:1;">
                        <h4 style="font-size:0.95rem; margin:0;">${item.name}</h4>
                        <div style="display:flex; align-items:center; gap:12px; margin-top:5px;">
                            <div style="display:flex; align-items:center; gap:8px; border:1px solid #ddd; padding:2px 6px; border-radius:6px; background:#fafafa;">
                                <button onclick="window.app.updateQuantity('${item.id}', -1)" style="border:none; background:none; cursor:pointer; font-weight:bold; font-size:1.1rem; color:var(--text-muted); width:20px; height:20px; display:flex; align-items:center; justify-content:center; padding:0;">-</button>
                                <span style="font-weight:700; font-size:0.9rem; min-width:15px; text-align:center;">${item.quantity}</span>
                                <button onclick="window.app.updateQuantity('${item.id}', 1)" style="border:none; background:none; cursor:pointer; font-weight:bold; font-size:1.1rem; color:var(--text-muted); width:20px; height:20px; display:flex; align-items:center; justify-content:center; padding:0;">+</button>
                            </div>
                            <span style="color:var(--primary); font-weight:700; font-size:0.95rem;">₹${itemTotal}</span>
                        </div>
                    </div>
                    <div>
                        <button onclick="window.app.removeFromCart('${item.id}')" style="border:none; background:#fff1f0; color:#ff4d4f; padding:5px 10px; border-radius:5px; cursor:pointer;"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            `;
        }).join('');
        if (totalEl) totalEl.textContent = total;
    }

    removeFromCart(id) {
        this.cart = this.cart.filter(item => String(item.id) !== String(id));
        this.saveCart();
        this.updateCartUI();
    }

    toggleCart() {
        document.getElementById('cart-drawer').classList.toggle('open');
    }

    checkout() {
        if (this.cart.length === 0) return alert("कृपया आधी काही खरेदी करा!");
        if (!this.currentUser) {
            alert("कृपया ऑर्डर करण्यासाठी लॉगीन करा!");
            window.showAuthModal();
            return;
        }

        // Set inputs in checkout modal
        const nameInput = document.getElementById('cust-name');
        const phoneInput = document.getElementById('cust-phone');
        if (nameInput) nameInput.value = this.currentUser.name || '';
        if (phoneInput) phoneInput.value = this.currentUser.phoneNumber || '';

        // Open checkout details modal
        document.getElementById('checkout-modal').style.display = 'flex';
    }

    setupAuth() {
        const localUser = JSON.parse(localStorage.getItem('localUser'));
        if (localUser) {
            this.currentUser = {
                name: localUser.name,
                phoneNumber: localUser.phone
            };
            
            const loginBtn = document.getElementById('header-login-btn');
            if (loginBtn) loginBtn.style.display = 'none';
            
            const profileEl = document.getElementById('header-user-profile');
            if (profileEl) profileEl.style.display = 'flex';
            
            const initialEl = document.getElementById('header-user-initial');
            if (initialEl) initialEl.textContent = (this.currentUser.name || 'U').charAt(0).toUpperCase();
        } else {
            this.currentUser = null;
            
            const loginBtn = document.getElementById('header-login-btn');
            if (loginBtn) loginBtn.style.display = 'block';
            
            const profileEl = document.getElementById('header-user-profile');
            if (profileEl) profileEl.style.display = 'none';
        }
    }

    async handleAuthSubmit() {
        const name = document.getElementById('auth-name').value.trim();
        const phone = document.getElementById('auth-phone').value.trim();
        const errorEl = document.getElementById('auth-error');
        
        if (name.length < 2 || phone.length !== 10 || isNaN(phone)) {
            if (errorEl) {
                errorEl.style.display = 'block';
                errorEl.textContent = "कृपया योग्य नाव आणि 10 अंकी मोबाईल नंबर टाका.";
            }
            return;
        }
        if (errorEl) errorEl.style.display = 'none';
        
        try {
            const sendBtn = document.getElementById('auth-send-btn');
            if (sendBtn) sendBtn.textContent = "लॉगीन होत आहे...";
            
            // Save User to MySQL Database
            const res = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save_user',
                    name: name,
                    phone: phone
                })
            });
            
            const data = await res.json();
            if (data.success) {
                localStorage.setItem('localUser', JSON.stringify({ name, phone }));
                this.setupAuth();
                window.closeAuthModal();
                alert("लॉगीन यशस्वी!");
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error("Login failed", error);
            if (errorEl) {
                errorEl.style.display = 'block';
                errorEl.textContent = "लॉगीन करण्यात समस्या आली. कृपया नंतर प्रयत्न करा.";
            }
        } finally {
            const sendBtn = document.getElementById('auth-send-btn');
            if (sendBtn) sendBtn.textContent = "लॉगीन / साईन अप (Login)";
        }
    }

    updateQuantity(id, delta) {
        const item = this.cart.find(i => String(i.id) === String(id));
        if (item) {
            item.quantity += delta;
            if (item.quantity <= 0) {
                this.removeFromCart(id);
            } else {
                this.saveCart();
                this.updateCartUI();
            }
        }
    }

    handleLogout() {
        localStorage.removeItem('localUser');
        this.setupAuth();
    }

    showToast(msg) {
        alert(msg);
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./service-worker.js').catch(err => console.log('SW registration failed', err));
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new App();
});

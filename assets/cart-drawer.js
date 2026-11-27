/**
 * ViMi LUXURY AJAX CART DRAWER
 * Directly synchronized with Shopify's native Cart AJAX API (/cart.js, /cart/add.js, /cart/change.js)
 */

(function () {
  const FREE_SHIPPING_THRESHOLD = 999; // ₹999 for free delivery in India

  const cartDrawer = document.getElementById('CartDrawer');
  const cartTrigger = document.getElementById('CartTrigger');
  const cartCloseTriggers = document.querySelectorAll('[data-cart-close]');
  const cartCountBadges = [
    document.getElementById('HeaderCartBadge'),
    document.getElementById('CartDrawerCount')
  ];
  const cartList = document.getElementById('CartDrawerList');
  const cartEmpty = document.getElementById('CartDrawerEmpty');
  const cartFooter = document.getElementById('CartDrawerFooter');
  const subtotalEl = document.getElementById('CartDrawerSubtotal');
  const checkoutTotalEl = document.getElementById('CartDrawerCheckoutTotal');
  const shippingMsgEl = document.getElementById('ShippingBarMessage');
  const shippingFillEl = document.getElementById('ShippingBarFill');

  function openCart() {
    refreshCart();
    if (cartDrawer) {
      cartDrawer.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeCart() {
    if (cartDrawer) {
      cartDrawer.classList.remove('is-open');
      document.body.style.overflow = '';
    }
  }

  if (cartTrigger) {
    cartTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      openCart();
    });
  }

  cartCloseTriggers.forEach(el => el.addEventListener('click', closeCart));

  // Update Free Shipping Progress Bar
  function updateShippingBar(totalRupees) {
    if (!shippingMsgEl || !shippingFillEl) return;
    if (totalRupees >= FREE_SHIPPING_THRESHOLD) {
      shippingMsgEl.innerHTML = '🎉 <strong>FREE Pan-India Express Delivery Unlocked!</strong>';
      shippingFillEl.style.width = '100%';
    } else {
      const remaining = FREE_SHIPPING_THRESHOLD - totalRupees;
      const percent = Math.min(100, Math.round((totalRupees / FREE_SHIPPING_THRESHOLD) * 100));
      shippingMsgEl.innerHTML = `Add ₹${remaining} more to unlock <strong>FREE Express Shipping across India</strong> 🚚`;
      shippingFillEl.style.width = `${percent}%`;
    }
  }

  // Render Cart Items
  function renderCart(cartData) {
    const items = cartData.items || [];
    const totalCount = cartData.item_count || 0;
    const totalAmountRupees = Math.round((cartData.total_price || 0) / 100);

    cartCountBadges.forEach(badge => {
      if (badge) badge.textContent = totalCount;
    });

    if (items.length === 0) {
      if (cartEmpty) cartEmpty.style.display = 'block';
      if (cartList) cartList.style.display = 'none';
      if (cartFooter) cartFooter.style.display = 'none';
      updateShippingBar(0);
      return;
    }

    if (cartEmpty) cartEmpty.style.display = 'none';
    if (cartList) cartList.style.display = 'flex';
    if (cartFooter) cartFooter.style.display = 'block';

    const formattedTotal = `₹${totalAmountRupees.toLocaleString('en-IN')}`;
    if (subtotalEl) subtotalEl.textContent = formattedTotal;
    if (checkoutTotalEl) checkoutTotalEl.textContent = formattedTotal;

    updateShippingBar(totalAmountRupees);

    if (cartList) {
      cartList.innerHTML = items.map((item, index) => {
        const imgPath = item.image || item.featured_image?.url || '';
        const itemPriceRs = Math.round(item.final_price / 100);
        const itemTitle = item.product_title || item.title;
        const itemVariant = item.variant_title && item.variant_title !== 'Default Title' ? item.variant_title : '';

        return `
        <div class="drawer-cart-item" data-line="${index + 1}" data-key="${item.key}">
          <div class="drawer-item-img">
            ${imgPath ? `<img src="${imgPath}" alt="${itemTitle}" width="65" height="80">` : ''}
          </div>
          <div class="drawer-item-details">
            <div class="drawer-item-title">${itemTitle}</div>
            ${itemVariant ? `<div class="drawer-item-variant">${itemVariant}</div>` : ''}
            <div class="drawer-item-price">₹${itemPriceRs.toLocaleString('en-IN')}</div>
            <div class="drawer-item-qty">
              <button type="button" class="drawer-qty-btn" data-action="decrease" data-key="${item.key}" data-qty="${item.quantity - 1}">−</button>
              <span>${item.quantity}</span>
              <button type="button" class="drawer-qty-btn" data-action="increase" data-key="${item.key}" data-qty="${item.quantity + 1}">+</button>
              <button type="button" class="drawer-remove-btn" data-action="remove" data-key="${item.key}">Remove</button>
            </div>
          </div>
        </div>
      `;
      }).join('');

      cartList.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const action = btn.dataset.action;
          const key = btn.dataset.key;
          let newQty = parseInt(btn.dataset.qty);
          if (action === 'remove') newQty = 0;

          changeCartItem(key, newQty);
        });
      });
    }
  }

  // Fetch current live Shopify Cart
  function refreshCart() {
    fetch('/cart.js')
      .then(res => res.json())
      .then(cartData => {
        renderCart(cartData);
      })
      .catch(err => {
        console.error('Error fetching cart:', err);
      });
  }

  // Change Item Quantity via Shopify API
  function changeCartItem(key, quantity) {
    fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: key, quantity: Math.max(0, quantity) })
    })
      .then(res => res.json())
      .then(cartData => {
        renderCart(cartData);
        if (window.location.pathname.includes('/cart')) {
          window.location.reload();
        }
      })
      .catch(err => {
        console.error('Error updating cart item:', err);
      });
  }

  // Add Item to Cart via Shopify API
  function addItemToCart(variantId, quantity = 1, productTitle = '') {
    if (!variantId) {
      window.location.href = '/collections/all';
      return;
    }

    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: variantId, quantity: quantity })
    })
      .then(res => res.json())
      .then(() => {
        refreshCart();
        openCart();
        if (window.showVimiToast && productTitle) {
          window.showVimiToast(`Added "${productTitle}" to bag!`);
        }
      })
      .catch(err => {
        console.error('Error adding item to cart:', err);
        // Fallback navigate to cart
        window.location.href = '/cart';
      });
  }

  // Global Cart API for other scripts
  window.vimiCartAPI = {
    addItem: function (item) {
      addItemToCart(item.id || item.variantId, item.quantity || 1, item.title);
    },
    refresh: refreshCart,
    open: openCart,
    close: closeCart
  };

  // Listen for all quick-add clicks
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.btn-quick-add');
    if (!addBtn) return;
    
    // Don't intercept if inside form submit unless desired
    if (addBtn.type === 'submit') return;

    e.preventDefault();
    const variantId = addBtn.dataset.productId;
    const title = addBtn.dataset.productTitle || 'ViMi Heavyweight Hoodie';
    addItemToCart(variantId, 1, title);
  });

  // On page load: always fetch the real cart so the drawer and header badge are in sync
  document.addEventListener('DOMContentLoaded', () => {
    refreshCart();
  });

  // In case DOM is already loaded
  if (document.readyState === 'interactive' || document.readyState === 'complete') {
    refreshCart();
  }
})();

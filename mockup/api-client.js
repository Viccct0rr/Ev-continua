(function () {
  const API = window.location.hostname.endsWith('.github.io')
    ? 'https://burgerflow-ev-continua.onrender.com/api'
    : '/api';
  const firstPathSegment = window.location.pathname.split('/').filter(Boolean)[0] || '';
  const appRoot = window.location.hostname.toLowerCase().endsWith('.github.io') && firstPathSegment
    ? `/${firstPathSegment}/`
    : '/';
  const appBase = new URL(appRoot, window.location.origin);
  const appHref = (path) => new URL(String(path || '').replace(/^(?:\.\.\/)+/, '').replace(/^\/+/, ''), appBase).href;
  let currentUser = null;
  const money = (cents) => `Bs ${(Number(cents || 0) / 100).toFixed(2)}`;
  const extraPriceDeltas = new Map([
    ['Queso extra', 100],
    ['Tocino extra', 150],
    ['Huevo frito', 100],
    ['Aros de cebolla', 120]
  ]);
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function personalizationPriceDelta(option) {
    if (!option || typeof option.name !== 'string' || typeof option.value !== 'string') return 0;
    if (option.name === 'Tamaño' && option.value === 'grande') return 200;
    if (option.name === 'Extra') return extraPriceDeltas.get(option.value) || 0;
    if (option.name === 'Personalización') {
      const legacyExtra = option.value.match(/^(Queso extra|Tocino extra|Huevo frito|Aros de cebolla)(?:\s*\+\s*Bs\s*\d+(?:\.\d{1,2})?)?$/i)?.[1];
      return [...extraPriceDeltas].find(([name]) => name.toLowerCase() === legacyExtra?.toLowerCase())?.[1] || 0;
    }
    return 0;
  }

  function itemUnitPriceCents(product, item) {
    const options = Array.isArray(item.personalizations) ? item.personalizations : [];
    return product.priceCents + options.reduce((sum, option) =>
      sum + personalizationPriceDelta(option), 0);
  }

  function toast(message, error = false) {
    let node = $('#burgerFlowToast');
    if (!node) {
      node = document.createElement('div');
      node.id = 'burgerFlowToast';
      node.setAttribute('role', 'status');
      node.style.cssText = 'position:fixed;right:24px;bottom:24px;z-index:120;padding:14px 18px;border-radius:9px;color:#fff;background:#2f3131;box-shadow:0 8px 24px rgba(0,0,0,.2);font:14px Inter,sans-serif;max-width:min(420px,calc(100vw - 32px));';
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.style.background = error ? '#af101a' : '#2f3131';
    clearTimeout(node.timer);
    node.timer = setTimeout(() => node.remove(), 3500);
  }

  function showConnectionNotice() {
    if ($('#burgerFlowConnectionNotice')) return;
    const notice = element('section');
    notice.id = 'burgerFlowConnectionNotice';
    notice.setAttribute('role', 'alert');
    notice.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:190;width:min(620px,calc(100vw - 32px));display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 16px;border:1px solid #f0b8b8;border-radius:12px;color:#661018;background:#fff5f5;box-shadow:0 8px 24px rgba(33,33,33,.16);font:14px Inter,sans-serif;';
    const message = element('span', '', 'No se pudo conectar con el servidor de BurgerFlow. Puedes reintentar cuando vuelva a estar disponible.');
    const retry = element('button', '', 'Reintentar');
    retry.type = 'button';
    retry.style.cssText = 'flex:0 0 auto;padding:9px 12px;border:0;border-radius:8px;color:#fff;background:#af101a;font-weight:700;cursor:pointer;';
    retry.addEventListener('click', () => window.location.reload());
    notice.append(message, retry);
    document.body.appendChild(notice);
  }

  function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');
    return fetch(`${API}${path}`, {
      ...options,
      headers,
      credentials: 'include',
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    }).catch((networkError) => {
      showConnectionNotice();
      const error = new Error('El servidor de BurgerFlow no está disponible.');
      error.cause = networkError;
      throw error;
    }).then(async (response) => {
      const body = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status >= 500) showConnectionNotice();
        const error = new Error(body?.error || `Error HTTP ${response.status}`);
        error.status = response.status;
        if (response.status === 401) showLogin();
        throw error;
      }
      return body;
    });
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function showLogin() {
    if ($('#burgerFlowLogin')) return;
    const overlay = element('div');
    overlay.id = 'burgerFlowLogin';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(20,20,20,.65);display:grid;place-items:center;padding:20px;';
    const panel = element('section');
    panel.setAttribute('aria-labelledby', 'burgerFlowLoginTitle');
    panel.style.cssText = 'width:min(100%,420px);background:#fff;border-radius:16px;padding:28px;box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:Inter,sans-serif;';
    const title = element('h2', '', 'Acceso a BurgerFlow');
    title.id = 'burgerFlowLoginTitle';
    title.style.cssText = 'font:700 24px Montserrat,sans-serif;margin:0 0 8px;color:#1a1c1c;';
    const hint = element('p', '', 'Inicia sesión con una cuenta de demostración.');
    hint.style.cssText = 'margin:0 0 20px;color:#575757;font-size:14px;';
    const form = element('form');
    const emailLabel = element('label', '', 'Correo');
    emailLabel.style.cssText = 'display:grid;gap:6px;margin-bottom:12px;font-size:14px;font-weight:600;';
    const email = element('input');
    email.type = 'email';
    email.name = 'email';
    email.required = true;
    email.autocomplete = 'username';
    email.style.cssText = 'padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;';
    emailLabel.appendChild(email);
    const passwordLabel = element('label', '', 'Contraseña');
    passwordLabel.style.cssText = emailLabel.style.cssText;
    const password = element('input');
    password.type = 'password';
    password.name = 'password';
    password.required = true;
    password.autocomplete = 'current-password';
    password.style.cssText = email.style.cssText;
    passwordLabel.appendChild(password);
    const error = element('p');
    error.setAttribute('role', 'alert');
    error.style.cssText = 'min-height:20px;color:#af101a;font-size:13px;';
    const submit = element('button', '', 'Iniciar sesión');
    submit.type = 'submit';
    submit.style.cssText = 'width:100%;padding:13px;border:0;border-radius:8px;background:#af101a;color:#fff;font-weight:700;cursor:pointer;';
    form.append(emailLabel, passwordLabel, error, submit);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      submit.disabled = true;
      error.textContent = '';
      try {
        const result = await request('/auth/login', { method: 'POST', body: { email: email.value, password: password.value } });
        currentUser = result.user;
        window.BurgerFlowUser = currentUser;
        overlay.remove();
        window.location.reload();
      } catch (loginError) {
        error.textContent = loginError.message;
      } finally {
        submit.disabled = false;
      }
    });
    panel.append(title, hint, form);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    email.focus();
  }

  async function requireRole(roles) {
    if (!currentUser) {
      showLogin();
      throw new Error('Se requiere iniciar sesión.');
    }
    if (!roles.includes(currentUser.role)) {
      toast('Esta pantalla no corresponde a tu rol.', true);
      throw new Error('Rol no autorizado para esta pantalla.');
    }
    return currentUser;
  }

  function setText(node, value) {
    if (node) node.textContent = value;
  }

  function safeSessionCart() {
    try {
      const cart = JSON.parse(sessionStorage.getItem('burgerflowCart') || '[]');
      return Array.isArray(cart) ? cart.filter((item) =>
        item && Number.isSafeInteger(item.productId) && Number.isSafeInteger(item.quantity) && item.quantity > 0)
        .map((item) => ({
          ...item,
          personalizations: Array.isArray(item.personalizations) ? item.personalizations.filter((option) =>
            option && typeof option.name === 'string' && typeof option.value === 'string') : []
        })) : [];
    } catch (error) {
      console.error('No se pudo leer el carrito de demostración.', error);
      return [];
    }
  }

  function cartQuantity(cart = safeSessionCart()) {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }

  function updateCartBadge() {
    const quantity = cartQuantity();
    for (const button of $$('button')) {
      const icon = $('.material-symbols-outlined[data-icon="shopping_cart"], .material-symbols-outlined', button);
      if (icon?.textContent.trim() !== 'shopping_cart') continue;
      const badge = $('[data-cart-count]', button) || [...button.children].find((child) =>
        child !== icon && child.tagName === 'SPAN' && child.textContent.trim());
      if (badge) {
        badge.textContent = String(quantity);
        badge.hidden = quantity === 0;
        badge.style.display = quantity === 0 ? 'none' : '';
      }
      button.setAttribute('aria-label', `Carrito: ${quantity} productos`);
    }
  }

  function addLogoutControl() {
    if (!currentUser || $('#burgerFlowLogout')) return;
    const hasNavigation = Boolean($('.sidebar') || $('body > nav') || $('.persistent-sidebar'));
    const button = element('button', '');
    button.id = 'burgerFlowLogout';
    button.type = 'button';
    button.textContent = `Cerrar sesión · ${currentUser.role}`;
    button.style.cssText = hasNavigation
      ? 'position:fixed;left:12px;bottom:12px;z-index:100;width:232px;padding:10px 12px;border:1px solid rgba(255,255,255,.25);border-radius:8px;color:#f1f1f1;background:#3c3f3f;text-align:left;font:600 13px Inter,sans-serif;cursor:pointer;'
      : 'position:fixed;right:16px;bottom:16px;z-index:100;max-width:calc(100vw - 32px);padding:10px 12px;border:1px solid #d7d7d7;border-radius:8px;color:#fff;background:#3c3f3f;text-align:left;font:600 13px Inter,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.18);';
    button.addEventListener('click', async () => {
      try {
        await request('/auth/logout', { method: 'POST' });
        location.href = appHref('index.html');
      } catch (error) {
        toast(error.message, true);
      }
    });
    document.body.appendChild(button);
  }

  function saveCart(cart) {
    sessionStorage.setItem('burgerflowCart', JSON.stringify(cart));
    updateCartBadge();
  }

  function addToCart(item) {
    const cart = safeSessionCart();
    const existing = cart.find((entry) => entry.productId === item.productId &&
      JSON.stringify(entry.personalizations) === JSON.stringify(item.personalizations));
    if (existing) {
      if (existing.quantity >= 25) {
        toast('La cantidad máxima por producto es 25.', true);
        return false;
      }
      existing.quantity += item.quantity;
      if (existing.quantity > 25) {
        existing.quantity = 25;
        toast('La cantidad máxima por producto es 25.', true);
      }
    } else {
      if (cart.length >= 30) {
        toast('El carrito admite hasta 30 productos diferentes.', true);
        return false;
      }
      cart.push(item);
    }
    saveCart(cart);
    return true;
  }

  function personalize() {
    const button = $('#addToCartBtn');
    const id = Number(new URLSearchParams(location.search).get('product'));
    if (!button) return;
    request('/products').then(({ products }) => {
      const product = products.find((item) => item.id === id) || products[0];
      if (!product) throw new Error('No hay productos activos para personalizar.');
      button.dataset.productId = String(product.id);
      const title = $('main h1');
      if (title) title.textContent = product.name;
      const price = $('main h1 + span');
      if (price) price.textContent = money(product.priceCents);
      window.dispatchEvent(new Event('burgerflow:product-loaded'));
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const quantity = Number($('input[type="number"]')?.value);
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 25) {
          toast('La cantidad debe ser un entero entre 1 y 25.', true);
          return;
        }
        const choices = [];
        const size = $('input[name="size"]:checked');
        if (size) choices.push({ name: 'Tamaño', value: size.value });
        for (const input of $$('input[type="checkbox"]:checked')) {
          const label = input.closest('label');
          const optionName = label?.querySelector('div span')?.textContent.trim() ||
            label?.querySelector('span')?.textContent.trim();
          if (!optionName) continue;
          if (/\+\s*Bs/.test(label.textContent)) choices.push({ name: 'Extra', value: optionName });
          else choices.push({ name: 'Sin', value: optionName.replace(/^Sin\s+/i, '') });
        }
        if (!addToCart({ productId: product.id, quantity, personalizations: choices })) return;
        toast(`${product.name} agregado al carrito.`);
        location.href = appHref('../carrito_y_confirmaci_n/code.html');
      }, { once: true });
    }).catch((error) => toast(error.message, true));
  }

  function customerMenu() {
    request('/products').then(({ products }) => {
      const grid = $('#menuProductGrid');
      if (!grid) throw new Error('No se encontró la cuadrícula del menú.');
      const cards = $$('[data-product]', grid);
      const template = cards[0];
      if (!template) throw new Error('No se encontró una tarjeta de producto para el menú.');

      const imageByName = new Map(cards.map((card) => [
        $('h3', card)?.textContent.trim().toLocaleLowerCase(),
        $('img', card)?.getAttribute('src')
      ]));
      const categoryKey = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const categoryAliases = { acompanamientos: 'papas', extras: 'hamburguesas' };
      const availableCategories = new Set(products.map((product) => {
        const normalizedCategory = categoryKey(product.category);
        return categoryAliases[normalizedCategory] || normalizedCategory;
      }));
      $$('.category-button').forEach((button) => {
        const category = button.dataset.category;
        const supported = category === 'all' || availableCategories.has(categoryAliases[category] || category);
        button.disabled = !supported;
        button.setAttribute('aria-disabled', String(!supported));
        button.title = supported ? '' : 'Todavía no hay productos en esta categoría.';
        button.classList.toggle('opacity-50', !supported);
        button.classList.toggle('cursor-not-allowed', !supported);
      });
      grid.replaceChildren();

      for (const product of products) {
        const card = template.cloneNode(true);
        const category = categoryKey(product.category);
        card.dataset.productId = String(product.id);
        card.dataset.category = categoryAliases[category] || category;
        setText($('h3', card), product.name);
        setText($('p', card), product.description);
        setText($('.font-headline-md.text-headline-md.text-on-surface', card), money(product.priceCents));

        const image = $('img', card);
        const imageSource = imageByName.get(product.name.toLocaleLowerCase());
        if (image && imageSource) {
          image.src = imageSource;
          image.alt = product.name;
        } else if (image) {
          const media = image.parentElement;
          image.remove();
          media.classList.add('flex', 'items-center', 'justify-center');
          media.appendChild(element('span', 'material-symbols-outlined text-tertiary text-6xl', 'restaurant'));
        }

        const customizeButton = $('button', card);
        customizeButton.type = 'button';
        if (card.dataset.category === 'hamburguesas') {
          customizeButton.addEventListener('click', () => {
            location.href = appHref(`../personalizar_hamburguesa/code.html?product=${product.id}`);
          });
        } else {
          customizeButton.querySelector('[data-icon]')?.replaceChildren('add_shopping_cart');
          const labelText = [...customizeButton.childNodes].find((node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent.trim());
          if (labelText) labelText.textContent = ' Agregar al carrito';
          customizeButton.setAttribute('aria-label', `Agregar ${product.name} al carrito`);
          customizeButton.addEventListener('click', () => {
            if (!addToCart({ productId: product.id, quantity: 1, personalizations: [] })) return;
            toast(`${product.name} agregado al carrito.`);
            location.href = appHref('../carrito_y_confirmaci_n/code.html');
          });
        }
        grid.appendChild(card);
      }
      window.updateMenu?.();
    }).catch((error) => toast(error.message, true));
  }

  function cartPage() {
    const main = $('main');
    const confirmButton = $('#confirmOrderBtn');
    if (!main || !confirmButton) return;
    const rows = $$('.group', main).filter((row) => $('button[aria-label="Increase quantity"]', row));
    const container = rows[0]?.parentElement;
    if (!container) return;
    const template = rows[0];
    rows.forEach((row) => row.remove());
    const productMap = new Map();
    const empty = element('p', 'text-center text-tertiary p-md', 'Tu carrito está vacío. Agrega productos desde el menú.');
    const cartStatus = element('p', 'text-tertiary text-sm', 'Cargando catálogo…');
    cartStatus.id = 'cartStatus';
    cartStatus.setAttribute('role', 'status');
    cartStatus.setAttribute('aria-live', 'polite');
    container.before(cartStatus);
    container.appendChild(empty);
    let orderTypeSelect;
    const summary = confirmButton.parentElement;
    const paymentField = $('#paymentMethod');
    if (paymentField) {
      const label = element('label', 'flex flex-col gap-xs font-label-md text-label-md text-on-surface-variant');
      label.appendChild(element('span', '', 'Tipo de pedido'));
      orderTypeSelect = element('select', 'w-full border-2 border-surface-variant rounded-lg p-sm bg-surface-container-lowest');
      orderTypeSelect.add(new Option('Comer aquí', 'dine_in'));
      orderTypeSelect.add(new Option('Para llevar', 'pickup'));
      orderTypeSelect.add(new Option('Delivery', 'delivery'));
      orderTypeSelect.value = 'dine_in';
      label.appendChild(orderTypeSelect);
      summary.insertBefore(label, paymentField.parentElement);
    }

    function renderCart(products) {
      const cart = safeSessionCart();
      productMap.clear();
      products.forEach((product) => productMap.set(product.id, product));
      $$('[data-cart-index]', container).forEach((row) => row.remove());
      const availableCart = cart.filter((item) => productMap.has(item.productId));
      if (availableCart.length !== cart.length) {
        saveCart(availableCart);
        toast('Quitamos del carrito productos que ya no están disponibles.', true);
      }
      for (const [index, item] of availableCart.entries()) {
        const product = productMap.get(item.productId);
        const row = template.cloneNode(true);
        row.dataset.cartIndex = String(index);
        const title = $('h2', row);
        setText(title, product.name);
        const price = $('h2 + span', row);
        setText(price, money(product.priceCents));
        const count = $('button[aria-label="Increase quantity"]', row)?.previousElementSibling;
        setText(count, String(item.quantity));
        const increaseButton = $('button[aria-label="Increase quantity"]', row);
        if (increaseButton) increaseButton.disabled = item.quantity >= 25;
        const note = $('p', row);
        setText(note, (item.personalizations || []).map((option) => option.value).join(', '));
        setText($('h2 + span', row), money(itemUnitPriceCents(product, item)));
        container.appendChild(row);
      }
      empty.hidden = availableCart.length > 0;
      if (!availableCart.length) container.appendChild(empty);
      const subtotal = availableCart.reduce((sum, item) => {
        const product = productMap.get(item.productId);
        return sum + (product ? itemUnitPriceCents(product, item) : 0) * item.quantity;
      }, 0);
      const tax = Math.round(subtotal * 0.08);
      const service = availableCart.length ? 50 : 0;
      setText($('[data-cart-subtotal]', summary), money(subtotal));
      setText($('[data-cart-tax]', summary), money(tax));
      setText($('[data-cart-service]', summary), money(service));
      setText($('[data-cart-total]', summary), money(subtotal + tax + service));
      cartStatus.textContent = availableCart.length
        ? `${cartQuantity(availableCart)} productos en el carrito`
        : 'Tu carrito está vacío.';
      syncCheckout();
    }

    function syncCheckout() {
      confirmButton.disabled = submitting || !safeSessionCart().length || !paymentField?.value;
    }
    paymentField?.addEventListener('change', () => {
      syncCheckout();
    });
    orderTypeSelect?.addEventListener('change', () => {
      if (orderTypeSelect.value !== 'delivery') return;
      toast('Para delivery te pediremos los datos de entrega al confirmar.');
    });

    function askDeliveryInfo() {
      return new Promise((resolve) => {
        const overlay = element('div');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:150;background:rgba(20,20,20,.6);display:grid;place-items:center;padding:20px;';
        const form = element('form');
        form.className = 'w-full max-w-md rounded-xl bg-white p-6 shadow-2xl grid gap-3';
        form.appendChild(element('h2', 'font-headline-md', 'Datos de entrega (demo)'));
        const fields = [['name', 'Nombre ficticio', 'text'], ['phone', 'Teléfono ficticio', 'tel'], ['address', 'Dirección ficticia', 'text']];
        const controls = {};
        for (const [name, placeholder, type] of fields) {
          const input = element('input', 'border-2 border-surface-variant rounded-lg p-3');
          input.name = name;
          input.type = type;
          input.placeholder = placeholder;
          input.required = true;
          input.maxLength = name === 'address' ? 240 : 100;
          controls[name] = input;
          form.appendChild(input);
        }
        const actions = element('div', 'flex justify-end gap-2');
        const cancel = element('button', 'rounded-lg border-2 border-surface-variant px-4 py-2', 'Cancelar');
        cancel.type = 'button';
        const save = element('button', 'rounded-lg bg-primary-container px-4 py-2 text-white', 'Confirmar');
        save.type = 'submit';
        actions.append(cancel, save);
        form.appendChild(actions);
        cancel.addEventListener('click', () => { overlay.remove(); resolve(null); });
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const values = Object.fromEntries(Object.entries(controls).map(([key, input]) => [key, input.value.trim()]));
          overlay.remove();
          resolve(values);
        });
        overlay.appendChild(form);
        document.body.appendChild(overlay);
        controls.name.focus();
      });
    }

    let submitting = false;
    confirmButton.disabled = true;
    confirmButton.addEventListener('click', async (event) => {
      event.preventDefault();
      if (submitting) return;
      const cart = safeSessionCart();
      if (!cart.length || !paymentField?.value) {
        toast('Agrega productos y selecciona un método de pago.', true);
        return;
      }
      if (!currentUser) {
        showLogin();
        toast('Inicia sesión como cliente o cajero para registrar el pedido.', true);
        return;
      }
      let delivery;
      if (orderTypeSelect?.value === 'delivery') {
        delivery = await askDeliveryInfo();
        if (!delivery) return;
      }
      submitting = true;
      confirmButton.disabled = true;
      const buttonLabel = confirmButton.querySelector('span');
      const originalLabel = buttonLabel?.textContent;
      setText(buttonLabel, 'Enviando pedido…');
      try {
        const result = await request('/orders', {
          method: 'POST',
          body: {
            items: cart,
            orderType: orderTypeSelect?.value || 'dine_in',
            paymentMethod: { Efectivo: 'cash', Tarjeta: 'card', QR: 'qr' }[paymentField.value],
            delivery
          }
        });
        sessionStorage.removeItem('burgerflowCart');
        updateCartBadge();
        if (result?.order?.code) {
          cartStatus.textContent = `Pedido #${result.order.code} guardado correctamente.`;
        }
        const overlay = $('#confirmationOverlay');
        if (overlay) {
          setText($('h2 + p', overlay), `#${result.order.code}`);
          for (const row of $$('.justify-between', overlay)) {
            const label = row.firstElementChild?.textContent.trim();
            if (label === 'Tipo:') {
              const labelByType = { dine_in: 'Comer en el local', pickup: 'Para llevar', delivery: 'Delivery' };
              setText(row.lastElementChild, labelByType[result.order.type]);
            }
            if (label === 'Total:') setText(row.lastElementChild, money(result.order.totalCents));
          }
          overlay.classList.remove('hidden', 'opacity-0');
          const modal = overlay.firstElementChild;
          modal?.classList.remove('scale-95');
          modal?.classList.add('scale-100');
        }
        toast(`Pedido ${result.order.code} registrado correctamente.`);
        renderCart([]);
      } catch (error) {
        toast(error.message, true);
      } finally {
        submitting = false;
        setText(buttonLabel, originalLabel);
        syncCheckout();
      }
    });
    container.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      const row = button?.closest('[data-cart-index]');
      if (!button || !row) return;
      const cart = safeSessionCart();
      const index = Number(row.dataset.cartIndex);
      if (button.matches('[aria-label="Increase quantity"]')) {
        if (cart[index].quantity >= 25) return toast('La cantidad máxima por producto es 25.', true);
        cart[index].quantity += 1;
      }
      else if (button.matches('[aria-label="Decrease quantity"]')) cart[index].quantity -= 1;
      else if (button.querySelector('.material-symbols-outlined')?.textContent.trim() === 'delete') cart.splice(index, 1);
      if (cart[index]?.quantity <= 0) cart.splice(index, 1);
      saveCart(cart);
      renderCart([...productMap.values()]);
    });
    request('/products').then(({ products }) => {
      renderCart(products);
      cartStatus.textContent = safeSessionCart().length
        ? `${cartQuantity()} productos en el carrito`
        : 'Tu carrito está vacío.';
    }).catch((error) => {
      cartStatus.textContent = `No se pudo cargar el catálogo: ${error.message}`;
      empty.textContent = 'No se pudieron verificar los productos. Revisa tu conexión e inténtalo de nuevo.';
      toast(error.message, true);
    });
    $('#closeOverlayBtn')?.addEventListener('click', () => { location.href = appHref('../index.html'); });
    $('#continueShoppingBtn')?.addEventListener('click', () => { location.href = appHref('../men_de_clientes/code.html'); });
  }

  function inventoryPage() {
    const body = $('tbody');
    const addButton = $$('button').find((button) => button.textContent.includes('Agregar Producto'));
    if (!body || !addButton) return;
    const pageSize = 10;
    let inventoryItems = [];
    let pageIndex = 0;
    const inventorySearch = $('input[placeholder="Buscar productos..."]');
    const previousButton = $$('button').find((button) => button.textContent.trim().toLowerCase() === 'anterior');
    const nextButton = $$('button').find((button) => button.textContent.trim().toLowerCase() === 'siguiente');

    const showProductForm = () => {
      if ($('#inventoryForm')) return;
      const overlay = element('div', 'fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4');
      overlay.id = 'inventoryForm';
      const form = element('form', 'w-full max-w-md rounded-xl bg-white p-6 shadow-2xl grid gap-3');
      form.appendChild(element('h2', 'font-headline-md mb-2', 'Agregar producto'));
      const controls = {};
      for (const [name, placeholder, type] of [
        ['name', 'Nombre del producto', 'text'], ['category', 'Categoría', 'text'],
        ['price', 'Precio (Bs)', 'number'], ['quantity', 'Stock actual', 'number'], ['unit', 'Unidad', 'text']
      ]) {
        const input = element('input', 'border-2 border-surface-variant rounded-lg p-3');
        input.name = name;
        input.placeholder = placeholder;
        input.type = type;
        input.required = true;
        if (type === 'number') {
          input.min = '0';
          input.step = name === 'price' ? '0.01' : '1';
        }
        controls[name] = input;
        form.appendChild(input);
      }
      const buttons = element('div', 'mt-2 flex justify-end gap-2');
      const cancel = element('button', 'rounded-lg border-2 border-surface-variant px-4 py-2', 'Cancelar');
      cancel.type = 'button';
      const save = element('button', 'rounded-lg bg-primary-container px-4 py-2 text-white', 'Guardar');
      save.type = 'submit';
      buttons.append(cancel, save);
      form.appendChild(buttons);
      cancel.addEventListener('click', () => overlay.remove());
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const quantity = Number(controls.quantity.value);
        const price = Number(controls.price.value);
        if (!Number.isSafeInteger(quantity) || quantity < 0 || !Number.isFinite(price) || price < 0) {
          toast('El stock debe ser entero no negativo y el precio debe ser válido.', true);
          return;
        }
        try {
          await request('/products', { method: 'POST', body: {
            name: controls.name.value,
            category: controls.category.value,
            description: '',
            priceCents: Math.round(price * 100),
            quantity,
            unit: controls.unit.value
          } });
          overlay.remove();
          await loadInventory();
          toast('Producto guardado correctamente.');
        } catch (error) {
          toast(error.message, true);
        }
      });
      overlay.appendChild(form);
      document.body.appendChild(overlay);
      controls.name.focus();
    };

    function button(icon, label, action, className) {
      const control = element('button', className || 'p-2 hover:bg-surface-container rounded-full');
      control.type = 'button';
      control.dataset.inventoryAction = action;
      control.setAttribute('aria-label', label);
      control.appendChild(element('span', 'material-symbols-outlined', icon));
      return control;
    }

    function renderInventoryPage() {
      body.replaceChildren();
      const query = inventorySearch?.value.trim().toLocaleLowerCase() || '';
      const filteredItems = inventoryItems.filter((item) =>
        `${item.name} ${item.category} ${item.unit} ${item.quantity}`.toLocaleLowerCase().includes(query));
      pageIndex = Math.min(pageIndex, Math.max(0, Math.ceil(filteredItems.length / pageSize) - 1));
      const start = pageIndex * pageSize;
      const items = filteredItems.slice(start, start + pageSize);
      for (const item of items) {
        const row = element('tr', 'hover:bg-surface transition-colors');
        row.dataset.productId = String(item.id);
        row.dataset.priceCents = String(item.priceCents);
        const values = [
          [item.name, 'px-md py-4 font-semibold'],
          [item.category, 'px-md py-4 text-on-surface-variant'],
          [String(item.quantity), 'px-md py-4 font-headline-md'],
          [item.unit, 'px-md py-4 text-on-surface-variant'],
          [item.quantity <= item.lowStockThreshold ? 'Bajo' : 'Suficiente', 'px-md py-4']
        ];
        for (const [text, className] of values) {
          const cell = element('td', className);
          if (className.includes('py-4') && text === 'Bajo' || text === 'Suficiente') {
            const badge = element('span', 'inline-block rounded-full px-3 py-1 text-white');
            badge.classList.add(text === 'Bajo' ? 'bg-error' : 'bg-[#4CAF50]');
            badge.textContent = text;
            cell.appendChild(badge);
          } else cell.textContent = text;
          row.appendChild(cell);
        }
        const actions = element('td', 'px-md py-4 text-right');
        const group = element('div', 'flex justify-end gap-2 text-on-surface-variant');
        group.append(
          button('edit', 'Editar producto', 'edit', 'p-2 hover:bg-surface-container rounded-full hover:text-primary'),
          button('inventory_2', 'Ajustar stock', 'stock'),
          button('delete', 'Desactivar producto', 'deactivate', 'p-2 hover:bg-surface-container rounded-full hover:text-error')
        );
        actions.appendChild(group);
        row.appendChild(actions);
        body.appendChild(row);
      }
      const caption = body.closest('table')?.parentElement?.nextElementSibling?.querySelector('span');
      const firstItem = filteredItems.length ? start + 1 : 0;
      const lastItem = Math.min(start + items.length, filteredItems.length);
      setText(caption, query
        ? `Mostrando ${firstItem}-${lastItem} de ${filteredItems.length} resultados`
        : `Mostrando ${firstItem}-${lastItem} de ${inventoryItems.length} productos activos`);
      if (previousButton) previousButton.disabled = pageIndex === 0;
      if (nextButton) nextButton.disabled = start + pageSize >= filteredItems.length;
    }

    function renderInventory(items) {
      inventoryItems = items;
      pageIndex = 0;
      renderInventoryPage();
    }

    async function loadInventory() {
      const { inventory } = await request('/inventory');
      renderInventory(inventory);
    }

    addButton.addEventListener('click', showProductForm);
    inventorySearch?.addEventListener('input', () => { pageIndex = 0; renderInventoryPage(); });
    previousButton?.addEventListener('click', () => {
      if (pageIndex === 0) return;
      pageIndex -= 1;
      renderInventoryPage();
    });
    nextButton?.addEventListener('click', () => {
      if ((pageIndex + 1) * pageSize >= inventoryItems.length) return;
      pageIndex += 1;
      renderInventoryPage();
    });
    if (new URLSearchParams(location.search).get('newProduct') === '1') {
      history.replaceState(null, '', location.pathname);
      showProductForm();
    }
    body.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-inventory-action]');
      const row = button?.closest('tr[data-product-id]');
      if (!button || !row) return;
      const itemId = Number(row.dataset.productId);
      const name = row.cells[0].textContent;
      try {
        if (button.dataset.inventoryAction === 'stock') {
          const current = Number(row.cells[2].textContent);
          const answer = window.prompt(`Nueva cantidad para ${name}:`, String(current));
          if (answer === null) return;
          const quantity = Number(answer);
          if (!Number.isSafeInteger(quantity) || quantity < 0) throw new Error('La cantidad debe ser un entero no negativo.');
          await request(`/inventory/${itemId}`, { method: 'PATCH', body: { quantity, reason: 'Ajuste desde inventario' } });
        } else if (button.dataset.inventoryAction === 'edit') {
          const nameInput = window.prompt('Nombre del producto:', name);
          if (nameInput === null) return;
          const category = window.prompt('Categoría:', row.cells[1].textContent);
          if (category === null) return;
          const currentPrice = (Number(row.dataset.priceCents) / 100).toFixed(2);
          const priceInput = window.prompt('Precio en Bs:', currentPrice);
          if (priceInput === null) return;
          const price = Number(priceInput);
          if (!Number.isFinite(price) || price < 0 || !/^\d+(?:\.\d{1,2})?$/.test(priceInput.trim())) {
            throw new Error('El precio debe ser un importe no negativo con hasta dos decimales.');
          }
          await request(`/products/${itemId}`, { method: 'PATCH', body: {
            name: nameInput,
            category,
            priceCents: Math.round(price * 100)
          } });
        } else if (button.dataset.inventoryAction === 'deactivate') {
          if (!window.confirm(`¿Desactivar ${name}? Se conserva el historial de pedidos.`)) return;
          await request(`/products/${itemId}`, { method: 'DELETE' });
        }
        await loadInventory();
        toast('Cambios guardados en la base de datos.');
      } catch (error) {
        toast(error.message, true);
      }
    });
    loadInventory().catch((error) => toast(error.message, true));
  }

  function posPage() {
    const search = $('input[placeholder="Buscar producto, código..."]');
    const main = search?.closest('main');
    if (!main) return;
    const productGrid = [...main.querySelectorAll('section')][0]?.querySelector('.grid');
    const categoryContainer = $('#posCategoryFilters', main);
    const orderSection = [...main.querySelectorAll('section')].find((section) => section.textContent.includes('Orden Actual'));
    const orderList = orderSection?.querySelector('.overflow-y-auto');
    const template = orderList?.querySelector('.group');
    if (!productGrid || !orderList || !template) return;
    const productCards = [...productGrid.querySelectorAll('.group')];
    const categoryButtons = $$('[data-pos-category]', main);
    const selected = new Map();
    let productCache = [];
    const buttonLabel = (button) => button.textContent.replace(
      button.querySelector('.material-symbols-outlined')?.textContent || '', ''
    ).trim().toLocaleLowerCase();
    const paymentButtons = [...main.querySelectorAll('button')].filter((button) =>
      /^(efectivo|tarjeta|app)$/i.test(buttonLabel(button)));
    const serviceButtons = [...main.querySelectorAll('button')].filter((button) =>
      /^(comer aquí|comer aqui|para llevar)$/i.test(buttonLabel(button)));
    let paymentMethod = 'cash';
    let orderType = 'dine_in';
    let activeCategory = '';
    let submitting = false;
    const submit = [...main.querySelectorAll('button')].find((button) => button.textContent.toLowerCase().includes('enviar a cocina'));
    const submitLabel = $('#posSubmitLabel', main);
    const initialSubmitLabel = submitLabel?.textContent.trim();
    if (submit) submit.disabled = true;

    function normalizeCategory(value) {
      return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    function applyProductFilters() {
      const query = search.value.trim().toLocaleLowerCase();
      const visibleCards = productCards.filter((card) => {
        const categoryMatches = Boolean(card.dataset.productId) && (!activeCategory ||
          card.dataset.category === activeCategory ||
          (activeCategory === 'acompanamientos' && card.dataset.category === 'papas'));
        const queryMatches = !query || card.textContent.toLocaleLowerCase().includes(query);
        card.hidden = !categoryMatches || !queryMatches;
        card.style.display = card.hidden ? 'none' : '';
        return !card.hidden;
      });
      let emptyState = $('#posProductEmptyState', productGrid);
      if (!emptyState) {
        emptyState = element('p', 'col-span-full py-lg text-center text-tertiary', 'No hay productos en esta categoría.');
        emptyState.id = 'posProductEmptyState';
        productGrid.appendChild(emptyState);
      }
      emptyState.hidden = visibleCards.length > 0;
    }

    function setActiveCategory(button) {
      activeCategory = button?.dataset.posCategory || '';
      categoryButtons.forEach((categoryButton) => {
        const active = categoryButton === button;
        categoryButton.setAttribute('aria-pressed', String(active));
        categoryButton.classList.toggle('bg-inverse-surface', active);
        categoryButton.classList.toggle('text-on-primary', active);
        categoryButton.classList.toggle('shadow-md', active);
        categoryButton.classList.toggle('bg-surface-container-lowest', !active);
        categoryButton.classList.toggle('text-on-surface', !active);
        categoryButton.classList.toggle('border', !active);
        categoryButton.classList.toggle('border-surface-variant', !active);
      });
      applyProductFilters();
    }

    function selectOrderType(type) {
      orderType = type;
      serviceButtons.forEach((button) => {
        const selectedType = /para llevar/i.test(button.textContent) ? 'pickup' : 'dine_in';
        const active = selectedType === type;
        button.classList.toggle('bg-surface-container-lowest', active);
        button.classList.toggle('text-on-surface', active);
        button.classList.toggle('shadow-sm', active);
        button.classList.toggle('text-on-surface-variant', !active);
        button.setAttribute('aria-pressed', String(active));
      });
    }

    function renderOrder() {
      orderList.replaceChildren();
      for (const [id, quantity] of selected) {
        const product = productCache.find((item) => item.id === id);
        if (!product) continue;
        const row = template.cloneNode(true);
        row.dataset.productId = String(id);
        setText($('h4', row), product.name);
        setText($('.font-semibold', row), money(product.priceCents));
        const amount = row.querySelector('button')?.parentElement?.querySelector('span:not(.material-symbols-outlined)');
        setText(amount, String(quantity));
        row.querySelectorAll('button').forEach((button) => button.dataset.posAction =
          button.querySelector('.material-symbols-outlined')?.textContent.trim() === 'delete' ? 'remove' :
          button.querySelector('.material-symbols-outlined')?.textContent.trim() === 'add' ? 'increase' : 'decrease');
        orderList.appendChild(row);
      }
      const subtotal = [...selected].reduce((sum, [id, quantity]) =>
        sum + (productCache.find((product) => product.id === id)?.priceCents || 0) * quantity, 0);
      const tax = Math.round(subtotal * 0.08);
      const service = selected.size ? 50 : 0;
      setText($('[data-pos-subtotal]', orderSection), money(subtotal));
      setText($('[data-pos-tax]', orderSection), money(tax));
      setText($('[data-pos-service]', orderSection), money(service));
      setText($('[data-pos-total]', orderSection), money(subtotal + tax + service));
      if (submit) submit.disabled = submitting || selected.size === 0;
    }

    request('/products').then(({ products }) => {
      productCache = products;
      const byName = new Map(products.map((product) => [product.name.toLocaleLowerCase(), product]));
      productCards.forEach((card) => {
        const product = byName.get($('h3', card)?.textContent.trim().toLocaleLowerCase());
        if (!product) {
          card.style.display = 'none';
          return;
        }
        card.style.display = '';
        card.dataset.productId = String(product.id);
        card.dataset.category = normalizeCategory(product.category);
        card.querySelector('.absolute.inset-0')?.remove();
        setText($('p', card), money(product.priceCents));
      });
      selected.clear();
      categoryButtons.forEach((button) => {
        const category = button.dataset.posCategory;
        const exists = products.some((product) => {
          const normalized = normalizeCategory(product.category);
          return category === 'acompanamientos'
            ? normalized === 'acompanamientos' || normalized === 'papas'
            : normalized === category;
        });
        button.disabled = !exists;
        button.title = exists ? '' : 'No hay productos disponibles en esta categoría.';
      });
      setActiveCategory(null);
      renderOrder();
      if (categoryContainer && !products.length) {
        categoryContainer.setAttribute('aria-label', 'No hay productos disponibles');
      }
    }).catch((error) => {
      toast(`No se pudo cargar el catálogo: ${error.message}`, true);
      productGrid.replaceChildren(element('p', 'col-span-full py-lg text-center text-error',
        'No se pudo cargar el catálogo. Comprueba la conexión e inténtalo de nuevo.'));
    });

    search.addEventListener('input', applyProductFilters);
    categoryButtons.forEach((button) => button.addEventListener('click', () => setActiveCategory(button)));

    productGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.group[data-product-id]');
      if (!card) return;
      const id = Number(card.dataset.productId);
      const quantity = selected.get(id) || 0;
      if (quantity >= 25) return toast('La cantidad máxima por producto es 25.', true);
      selected.set(id, quantity + 1);
      renderOrder();
      const product = productCache.find((item) => item.id === id);
      if (product) toast(`${product.name} agregado al pedido.`);
    });
    serviceButtons.forEach((button) => button.addEventListener('click', () => {
      selectOrderType(/para llevar/i.test(buttonLabel(button)) ? 'pickup' : 'dine_in');
    }));
    selectOrderType(orderType);
    orderList.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      const row = button?.closest('[data-product-id]');
      if (!button || !row) return;
      const id = Number(row.dataset.productId);
      const action = button.dataset.posAction;
      const next = (selected.get(id) || 0) + (action === 'increase' ? 1 : action === 'remove' ? -selected.get(id) : -1);
      if (next > 0 && next <= 25) selected.set(id, next);
      else selected.delete(id);
      renderOrder();
    });
    paymentButtons.forEach((button) => button.addEventListener('click', () => {
      const label = buttonLabel(button);
      paymentMethod = /tarjeta/i.test(label) ? 'card' : /app/i.test(label) ? 'qr' : 'cash';
      paymentButtons.forEach((paymentButton) => {
        const active = paymentButton === button;
        paymentButton.setAttribute('aria-pressed', String(active));
        paymentButton.classList.toggle('border-primary', active);
        paymentButton.classList.toggle('text-primary', active);
        paymentButton.classList.toggle('border-transparent', !active);
        paymentButton.classList.toggle('text-on-surface-variant', !active);
      });
      toast(`Método de pago: ${label}.`);
    }));
    paymentButtons[0]?.setAttribute('aria-pressed', 'true');
    submit?.addEventListener('click', async (event) => {
      event.preventDefault();
      if (submitting) return;
      if (!selected.size) {
        toast('Agrega al menos un producto al pedido.', true);
        return;
      }
      submitting = true;
      submit.disabled = true;
      setText(submitLabel, 'Enviando a cocina…');
      try {
        const result = await request('/orders', {
          method: 'POST',
          body: { items: [...selected].map(([productId, quantity]) => ({ productId, quantity })), orderType, paymentMethod }
        });
        selected.clear();
        renderOrder();
        toast(`Pedido ${result.order.code} registrado y enviado a cocina.`);
      } catch (error) {
        toast(error.message, true);
      } finally {
        submitting = false;
        setText(submitLabel, initialSubmitLabel);
        renderOrder();
      }
    });
  }

  function createKitchenCard(order, onAdvance) {
    const card = element('article', 'bg-surface rounded-lg shadow-[0px_4px_12px_rgba(33,33,33,0.08)] border-t-8 border-primary p-sm flex flex-col gap-sm');
    card.dataset.orderId = String(order.id);
    const header = element('div', 'flex justify-between items-start border-b border-surface-variant pb-xs');
    const info = element('div');
    info.append(element('span', 'font-headline-md text-headline-md', `#${order.code}`));
    info.append(element('span', 'font-label-md text-label-md text-on-surface-variant block mt-1', order.type === 'delivery' ? 'Delivery' : order.type === 'pickup' ? 'Para llevar' : 'Comer aquí'));
    header.appendChild(info);
    card.appendChild(header);
    const list = element('ul', 'flex flex-col gap-2 font-body-lg text-body-lg');
    for (const item of order.items) {
      const line = element('li', 'flex items-start gap-2');
      line.append(element('span', 'font-bold', `${item.quantity}x`));
      const details = element('div', '', item.name);
      for (const option of item.personalizations) {
        const choice = element('span', 'block text-error font-bold font-label-lg text-label-lg mt-1', `${option.name}: ${option.value}`);
        details.appendChild(choice);
      }
      line.appendChild(details);
      list.appendChild(line);
    }
    card.appendChild(list);
    if (order.status !== 'ready') {
      const action = element('button', 'w-full bg-primary-container text-on-primary font-label-lg text-label-lg h-12 rounded-md shadow-md');
      action.type = 'button';
      action.textContent = order.status === 'pending' ? 'Aceptar' : 'Listo para despacho';
      action.addEventListener('click', () => onAdvance(order, action));
      card.appendChild(action);
    }
    return card;
  }

  function kitchenPage() {
    const columns = [...$$('main section')];
    if (columns.length < 3) return;
    const [newColumn, prepColumn, readyColumn] = columns;
    const lists = [newColumn, prepColumn, readyColumn].map((column) => column.querySelector('.flex-1.min-h-0'));
    if (lists.some((list) => !list)) return;
    async function load() {
      const { orders } = await request('/orders/kitchen');
      lists.forEach((list) => list.replaceChildren());
      const counts = [0, 0, 0];
      for (const order of orders) {
        const index = order.status === 'pending' ? 0 : order.status === 'preparing' ? 1 : 2;
        counts[index] += 1;
        lists[index].appendChild(createKitchenCard(order, async (current, button) => {
          try {
            const status = current.status === 'pending' ? 'preparing' : 'ready';
            await request(`/orders/${current.id}/status`, { method: 'PATCH', body: { status } });
            await load();
          } catch (error) {
            toast(error.message, true);
            button.disabled = false;
          }
        }));
      }
      columns.forEach((column, index) => setText(column.querySelector('h2 span'), String(counts[index])));
    }
    load().catch((error) => toast(error.message, true));
    setInterval(() => load().catch((error) => toast(error.message, true)), 15000);
  }

  function deliveryPage() {
    const cardsContainer = $('.p-md.space-y-4.overflow-y-auto');
    if (!cardsContainer) return;
    const selectedOrder = { value: null };
    const detailTitle = $$('main h2').find((heading) => heading.textContent.includes('Details'));
    const detailText = detailTitle?.parentElement?.querySelector('p');
    const detailItems = detailTitle?.parentElement?.parentElement?.nextElementSibling;
    const actionButton = $('#deliveryAdvanceButton');
    const contactButton = [...document.querySelectorAll('button')].find((button) =>
      /contactar cliente/i.test(button.textContent));
    const filterButtons = [...(cardsContainer.parentElement?.querySelectorAll('button') || [])]
      .filter((button) => /^(todas|asignadas|en camino)/i.test(button.textContent.trim()));
    filterButtons.forEach((button) => {
      const label = button.textContent.trim().toLocaleLowerCase();
      button.dataset.deliveryFilter = label.startsWith('asignadas') ? 'assigned' : label.startsWith('en camino') ? 'in_route' : 'all';
    });
    const deliverySearch = $('input[placeholder="Buscar pedido o dirección..."]');
    let activeFilter = 'all';
    let allOrders = [];
    let loadingOrders = true;
    actionButton?.parentElement?.previousElementSibling?.remove();
    if (contactButton) {
      contactButton.disabled = true;
      contactButton.title = 'El contacto externo no está integrado.';
    }
    const statuses = { ready: 'Asignada', out_for_delivery: 'En camino' };
    const normalizeDeliveryQuery = (value) => String(value || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();

    function setActiveFilter(filter) {
      activeFilter = filter;
      filterButtons.forEach((button) => {
        const active = button.dataset.deliveryFilter === filter;
        button.classList.toggle('bg-inverse-surface', active);
        button.classList.toggle('text-on-primary', active);
        button.classList.toggle('text-on-surface', !active);
        button.classList.toggle('bg-surface', !active);
        button.classList.toggle('border', !active);
        button.classList.toggle('border-surface-variant', !active);
        button.setAttribute('aria-pressed', String(active));
      });
      renderDeliveryCards();
    }

    function renderDeliveryCards() {
      cardsContainer.replaceChildren();
      const query = normalizeDeliveryQuery(deliverySearch?.value.trim());
      const filteredOrders = allOrders.filter((order) => {
        const matchesFilter = activeFilter === 'all' ||
          (activeFilter === 'assigned' && order.status === 'ready') ||
          (activeFilter === 'in_route' && order.status === 'out_for_delivery');
        const searchableText = normalizeDeliveryQuery([
          order.code, order.delivery?.name, order.delivery?.address, order.status
        ].join(' '));
        return matchesFilter && (!query || searchableText.includes(query));
      });

      for (const order of filteredOrders) {
        const card = element('article', 'bg-surface rounded-xl shadow-[0_4px_12px_rgba(33,33,33,0.08)] border-l-4 border-primary p-4 cursor-pointer');
        card.dataset.orderId = String(order.id);
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Ver entrega ${order.code}`);
        card.appendChild(element('strong', 'text-primary block', order.code));
        card.appendChild(element('span', 'block font-bold mt-1', order.delivery?.name || 'Cliente de demostración'));
        card.appendChild(element('span', 'block text-sm mt-2', order.delivery?.address || 'Dirección no disponible'));
        card.appendChild(element('span', 'inline-block mt-3 rounded-full px-3 py-1 bg-surface-container-high', statuses[order.status]));
        card.addEventListener('click', () => selectOrder(order));
        card.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          selectOrder(order);
        });
        cardsContainer.appendChild(card);
      }
      if (!filteredOrders.length) {
        const emptyMessage = loadingOrders
          ? 'Cargando entregas…'
          : allOrders.length
            ? 'No hay entregas que coincidan con este filtro.'
            : 'No tienes entregas asignadas.';
        cardsContainer.appendChild(element('p', 'text-tertiary', emptyMessage));
      }
    }

    function clearSelection() {
      selectedOrder.value = null;
      setText(detailTitle, 'Selecciona una entrega');
      setText(detailText, 'Los detalles aparecerán al elegir una entrega asignada.');
      detailItems?.replaceChildren();
      if (actionButton) {
        actionButton.disabled = true;
        actionButton.textContent = 'Selecciona una entrega';
      }
      if (contactButton) {
        contactButton.disabled = true;
        contactButton.title = 'Selecciona una entrega para habilitar la llamada.';
      }
    }

    function selectOrder(order) {
      selectedOrder.value = order;
      setText(detailTitle, `${order.code} Detalles`);
      setText(detailText, 'Entrega asignada a tu cuenta');
      if (detailItems) {
        detailItems.replaceChildren();
        detailItems.appendChild(element('p', '', `Cliente: ${order.delivery?.name || 'Cliente de demostración'}`));
        detailItems.appendChild(element('p', '', `Teléfono: ${order.delivery?.phone || 'No disponible'}`));
        detailItems.appendChild(element('p', '', `Dirección: ${order.delivery?.address || 'No disponible'}`));
        for (const item of order.items) detailItems.appendChild(element('p', '', `${item.quantity}x ${item.name}`));
      }
      if (actionButton) {
        actionButton.disabled = false;
        actionButton.textContent = order.status === 'ready' ? 'Iniciar entrega' : 'Marcar como entregado';
      }
      if (contactButton) {
        const phone = order.delivery?.phone;
        contactButton.disabled = !phone;
        contactButton.title = phone ? 'Llamar al cliente de esta entrega.' : 'Esta entrega no tiene teléfono de contacto.';
      }
    }

    clearSelection();

    filterButtons.forEach((button) => button.addEventListener('click', () => {
      setActiveFilter(button.dataset.deliveryFilter || 'all');
    }));
    deliverySearch?.addEventListener('input', renderDeliveryCards);
    setActiveFilter('all');

    async function load() {
      const { orders } = await request('/orders/delivery');
      const totalButton = filterButtons.find((button) => button.dataset.deliveryFilter === 'all');
      const assignedButton = filterButtons.find((button) => button.dataset.deliveryFilter === 'assigned');
      const inRouteButton = filterButtons.find((button) => button.dataset.deliveryFilter === 'in_route');
      allOrders = orders;
      loadingOrders = false;
      setText(totalButton, `Todas (${orders.length})`);
      setText(assignedButton, `Asignadas (${orders.filter((order) => order.status === 'ready').length})`);
      setText(inRouteButton, `En camino (${orders.filter((order) => order.status === 'out_for_delivery').length})`);
      renderDeliveryCards();
      if (selectedOrder.value) {
        const stillAssigned = orders.find((order) => order.id === selectedOrder.value.id);
        if (stillAssigned) selectOrder(stillAssigned);
        else clearSelection();
      }
    }

    actionButton?.addEventListener('click', async () => {
      const order = selectedOrder.value;
      if (!order) return toast('Selecciona una entrega asignada.', true);
      try {
        const status = order.status === 'ready' ? 'out_for_delivery' : 'delivered';
        await request(`/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
        clearSelection();
        await load();
      } catch (error) {
        toast(error.message, true);
      }
    });
    contactButton?.addEventListener('click', () => {
      const phone = selectedOrder.value?.delivery?.phone;
      if (!phone) return toast('Selecciona una entrega que tenga teléfono de contacto.', true);
      window.location.href = `tel:${phone.replace(/[^\d+]/g, '')}`;
    });
    load().catch((error) => {
      loadingOrders = false;
      cardsContainer.replaceChildren(element('p', 'text-error', 'No se pudieron cargar las entregas. Revisa la conexión con el servidor.'));
      toast(error.message, true);
    });
    setInterval(() => load().catch((error) => toast(error.message, true)), 15000);
  }

  function csvCell(value) {
    const safeValue = String(value ?? '').replace(/^[=+@-]/, "'$&");
    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  async function exportOrdersCsv() {
    const { orders } = await request('/orders');
    const rows = [
      ['Pedido', 'Estado', 'Tipo', 'Total Bs', 'Fecha'],
      ...orders.map((order) => [
        order.code,
        order.status,
        order.type,
        (Number(order.totalCents || 0) / 100).toFixed(2),
        order.createdAt ? new Date(order.createdAt).toISOString() : ''
      ])
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const download = element('a');
    download.href = url;
    download.download = `burgerflow-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Reporte de pedidos descargado.');
  }

  async function loadOrdersForCurrentUser() {
    const endpointByRole = {
      admin: '/orders',
      cashier: '/orders',
      customer: '/orders',
      kitchen: '/orders/kitchen',
      delivery: '/orders/delivery'
    };
    const endpoint = endpointByRole[currentUser?.role];
    if (!endpoint) {
      showLogin();
      throw new Error('Inicia sesión con un rol autorizado para consultar los pedidos.');
    }
    return request(endpoint);
  }

  async function showOrderHistory() {
    if ($('#burgerFlowOrdersOverlay')) return;
    const overlay = element('div');
    overlay.id = 'burgerFlowOrdersOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:180;display:grid;place-items:center;padding:16px;background:rgba(20,20,20,.58);';
    const panel = element('section');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'burgerFlowOrdersTitle');
    panel.style.cssText = 'width:min(100%,720px);max-height:min(82vh,760px);overflow:auto;border-radius:16px;padding:20px;background:#fff;box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:Inter,sans-serif;';
    const header = element('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;';
    const title = element('h2', '', 'Pedidos registrados');
    title.id = 'burgerFlowOrdersTitle';
    title.style.cssText = 'margin:0;font:700 21px Montserrat,sans-serif;color:#1a1c1c;';
    const close = element('button', '', 'Cerrar');
    close.type = 'button';
    close.style.cssText = 'padding:9px 12px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer;';
    function dismissDialog() {
      overlay.remove();
      document.removeEventListener('keydown', closeOnEscape);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') dismissDialog();
    }
    close.addEventListener('click', dismissDialog);
    header.append(title, close);
    const list = element('div');
    list.setAttribute('aria-live', 'polite');
    list.textContent = 'Cargando pedidos…';
    panel.append(header, list);
    overlay.appendChild(panel);
    overlay.addEventListener('click', (event) => { if (event.target === overlay) dismissDialog(); });
    document.addEventListener('keydown', closeOnEscape);
    document.body.appendChild(overlay);
    try {
      const { orders } = await loadOrdersForCurrentUser();
      list.replaceChildren();
      if (!orders.length) {
        list.appendChild(element('p', 'text-tertiary', 'Todavía no hay pedidos registrados.'));
        return;
      }
      for (const order of orders) {
        const row = element('article');
        row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:12px 0;border-bottom:1px solid #e5e5e5;';
        row.append(
          element('strong', '', `#${order.code}`),
          element('span', '', `${order.status} · ${order.type}`),
          element('strong', '', money(order.totalCents))
        );
        list.appendChild(row);
      }
    } catch (error) {
      list.replaceChildren(element('p', 'text-error', error.message));
    }
  }

  function ordersPage() {
    const list = $('#ordersList');
    const status = $('#ordersStatus');
    const retryButton = $('#ordersRetry');
    const searchInput = $('#ordersSearch');
    const statusFilter = $('#ordersFilter');
    if (!list || !status || !retryButton) return;

    let orders = [];
    const statusLabels = {
      pending: 'Pendiente',
      preparing: 'En preparación',
      ready: 'Listo',
      out_for_delivery: 'En camino',
      delivered: 'Entregado',
      cancelled: 'Cancelado'
    };
    const typeLabels = {
      dine_in: 'Comer en el local',
      pickup: 'Para llevar',
      delivery: 'Delivery'
    };

    function renderOrders() {
      const query = searchInput?.value.trim().toLocaleLowerCase() || '';
      const selectedStatus = statusFilter?.value || '';
      const visibleOrders = orders.filter((order) => {
        const searchable = `${order.code} ${statusLabels[order.status] || order.status} ${typeLabels[order.type] || order.type}`.toLocaleLowerCase();
        return (!query || searchable.includes(query)) && (!selectedStatus || order.status === selectedStatus);
      });
      list.replaceChildren();
      if (!visibleOrders.length) {
        list.appendChild(element('p', 'empty-state', orders.length
          ? 'No hay pedidos que coincidan con el filtro.'
          : 'Todavía no hay pedidos registrados.'));
      }
      for (const order of visibleOrders) {
        const row = element('article', 'order-card');
        const heading = element('div', 'order-heading');
        heading.append(
          element('strong', '', `#${order.code}`),
          element('span', `status status-${order.status}`, statusLabels[order.status] || order.status)
        );
        const meta = element('div', 'order-meta');
        meta.appendChild(element('span', '', typeLabels[order.type] || order.type));
        if (order.createdAt) {
          const date = new Date(order.createdAt);
          if (!Number.isNaN(date.getTime())) {
            meta.appendChild(element('time', '', new Intl.DateTimeFormat('es-BO', {
              dateStyle: 'medium',
              timeStyle: 'short'
            }).format(date)));
          }
        }
        row.append(heading, meta);
        list.appendChild(row);
      }
      status.textContent = `${visibleOrders.length} de ${orders.length} pedidos`;
    }

    async function loadOrders() {
      retryButton.disabled = true;
      retryButton.textContent = 'Cargando…';
      list.replaceChildren();
      status.textContent = 'Cargando pedidos…';
      try {
        const result = await loadOrdersForCurrentUser();
        orders = Array.isArray(result.orders) ? result.orders : [];
        renderOrders();
      } catch (error) {
        orders = [];
        list.replaceChildren(element('p', 'empty-state error-state', error.message));
        status.textContent = 'No se pudieron cargar los pedidos.';
      } finally {
        retryButton.disabled = false;
        retryButton.textContent = 'Actualizar pedidos';
      }
    }

    searchInput?.addEventListener('input', renderOrders);
    statusFilter?.addEventListener('change', renderOrders);
    retryButton.addEventListener('click', loadOrders);
    loadOrders();
  }

  function dashboardPage() {
    const viewAllButton = $$('button').find((button) => button.dataset.action === 'Todos los pedidos');
    const exportButton = $$('button').find((button) => button.dataset.action === 'Exportar reporte');
    viewAllButton?.addEventListener('click', () => { location.href = appHref('pedidos.html'); });
    exportButton?.addEventListener('click', () => exportOrdersCsv().catch((error) => toast(error.message, true)));
    request('/dashboard').then(({ metrics }) => {
      const cards = $$('.metric');
      for (const card of cards) {
        const label = card.querySelector('.metric-head')?.textContent.toLowerCase() || '';
        const value = $('strong', card);
        if (label.includes('ventas')) setText(value, money(metrics.todaySalesCents));
        else if (label.includes('pedidos')) setText(value, String(metrics.orderCount));
        else if (label.includes('tiempo')) setText(value, `${metrics.inProgress} en curso`);
      }
      if (!cards.length) {
        const sellerCards = $$('main > div.grid > div');
        for (const card of sellerCards) {
          const label = card.textContent.toLowerCase();
          const value = card.querySelector('.font-headline-md');
          if (label.includes('ventas de hoy')) setText(value, money(metrics.todaySalesCents));
          else if (label.includes('pedidos totales')) setText(value, String(metrics.orderCount));
          else if (label.includes('stock bajo')) setText(value, `${metrics.lowStock} alertas`);
          else if (label.includes('en curso')) setText(card.lastElementChild, `En curso: ${metrics.inProgress}`);
        }
      }
      if (pathIncludesSellerDashboard()) {
        request('/inventory').then(({ inventory }) => {
          const alertPanel = $$('main h3').find((heading) => heading.textContent.toLowerCase().includes('alertas de inventario'));
          const list = alertPanel?.parentElement?.querySelector('.flex.flex-col.gap-md.flex-1');
          if (!list) return;
          list.replaceChildren();
          const low = inventory.filter((item) => item.quantity <= item.lowStockThreshold).slice(0, 4);
          if (!low.length) list.appendChild(element('p', 'text-tertiary', 'No hay productos bajo el umbral de stock.'));
          for (const item of low) {
            const row = element('div', 'flex justify-between font-label-lg text-label-lg');
            row.append(element('span', '', item.name), element('span', 'text-error', `${item.quantity} ${item.unit}`));
            list.appendChild(row);
          }
        }).catch((error) => toast(error.message, true));
      }
      request('/orders').then(({ orders }) => {
        const recent = $('.orders');
        if (!recent) return;
        recent.replaceChildren();
        const labels = {
          pending: ['Nuevo', 'new'],
          preparing: ['En preparación', 'prep'],
          ready: ['Listo', 'ready'],
          out_for_delivery: ['En camino', 'prep'],
          delivered: ['Entregado', 'ready'],
          cancelled: ['Cancelado', 'new']
        };
        for (const order of orders.slice(0, 5)) {
          const row = element('div', 'order');
          row.appendChild(element('div', 'order-icon material-symbols-outlined', order.type === 'delivery' ? 'two_wheeler' : 'receipt_long'));
          const details = element('div');
          details.appendChild(element('strong', '', `#${order.code}`));
          details.appendChild(element('span', '', `${order.type === 'delivery' ? 'Delivery' : order.type === 'pickup' ? 'Para llevar' : 'Comer aquí'} · ${money(order.totalCents)}`));
          const [label, state] = labels[order.status] || ['Pendiente', 'new'];
          row.append(details, element('span', `status ${state}`, label));
          recent.appendChild(row);
        }
        if (!orders.length) recent.appendChild(element('p', 'text-tertiary', 'Todavía no hay pedidos registrados.'));
      }).catch((error) => toast(error.message, true));
      if (!pathIncludesSellerDashboard()) {
        request('/inventory').then(({ inventory }) => {
          const rows = $$('.progress-row');
          inventory.slice(0, rows.length).forEach((item, index) => {
            const row = rows[index];
            setText(row.children[0], item.name);
            setText(row.children[2], `${item.quantity} ${item.unit}`);
            const progress = row.querySelector('.progress i');
            if (progress) progress.style.width = `${Math.max(3, Math.min(100, Math.round(item.quantity / Math.max(item.lowStockThreshold * 4, 1) * 100)))}%`;
          });
        }).catch((error) => toast(error.message, true));
      }
    }).catch((error) => toast(error.message, true));
  }

  function pathIncludesSellerDashboard() {
    return location.pathname.toLowerCase().includes('/dashboard_del_vendedor/');
  }

  async function initialize() {
    const path = location.pathname.toLowerCase();
    const publicPage = path.includes('/men_de_clientes/') ||
      path.includes('/carrito_y_confirmaci_n/') ||
      path.includes('/personalizar_hamburguesa/');
    try {
      const result = await request('/auth/me');
      currentUser = result.user;
      window.BurgerFlowUser = currentUser;
      addLogoutControl();
    } catch (error) {
      toast(error.message, true);
      if (!publicPage) return;
    }
    updateCartBadge();
    if (path.includes('/monitor_de_cocina_kds/')) {
      $$('main section .flex-1.min-h-0').forEach((list) => list.replaceChildren());
    }
    if (path.includes('/panel_de_delivery/')) {
      $('.p-md.space-y-4.overflow-y-auto')?.replaceChildren();
    }
    if (path.includes('/gesti_n_de_inventario/')) $('tbody')?.replaceChildren();
    if (path.includes('/gesti_n_de_inventario/')) {
      await requireRole(['admin']);
      inventoryPage();
    } else if (path.includes('/panel_de_cajero_pos/')) {
      await requireRole(['admin', 'cashier']);
      posPage();
    } else if (path.includes('/monitor_de_cocina_kds/')) {
      await requireRole(['admin', 'kitchen']);
      kitchenPage();
    } else if (path.includes('/panel_de_delivery/')) {
      await requireRole(['admin', 'delivery']);
      deliveryPage();
    } else if (path.includes('/carrito_y_confirmaci_n/')) cartPage();
    else if (path.includes('/personalizar_hamburguesa/')) personalize();
    else if (path.includes('/men_de_clientes/')) customerMenu();
    else if (path.includes('/dashboard_del_vendedor/')) {
      await requireRole(['admin']);
      dashboardPage();
    } else if (path.endsWith('/pedidos.html')) {
      ordersPage();
    } else if (path.endsWith('/index.html') || path === '/') {
      dashboardPage();
    }
  }

  window.BurgerFlowAPI = {
    request,
    toast,
    money,
    showLogin,
    loadOrders: loadOrdersForCurrentUser,
    get user() { return currentUser; }
  };
  initialize().catch((error) => {
    if (!/iniciar sesión|rol no autorizado/i.test(error.message)) toast(error.message, true);
  });
})();

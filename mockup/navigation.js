(function () {
  const firstPathSegment = window.location.pathname.split('/').filter(Boolean)[0] || '';
  const appRoot = window.location.hostname.toLowerCase().endsWith('.github.io') && firstPathSegment
    ? `/${firstPathSegment}/`
    : '/';
  const appBase = new URL(appRoot, window.location.origin);

  function appHref(path) {
    const normalized = String(path || '').replace(/^(?:\.\.\/)+/, '').replace(/^\/+/, '');
    return new URL(normalized, appBase).href;
  }

  const routes = {
    dashboard: '../index.html',
    panel: '../index.html',
    ventas: '../panel_de_cajero_pos/code.html',
    sales: '../panel_de_cajero_pos/code.html',
    pedidos: '../pedidos.html',
    orders: '../pedidos.html',
    inventario: '../gesti_n_de_inventario/code.html',
    inventory: '../gesti_n_de_inventario/code.html',
    menú: '../men_de_clientes/code.html',
    menu: '../men_de_clientes/code.html',
    cocina: '../monitor_de_cocina_kds/code.html',
    kitchen: '../monitor_de_cocina_kds/code.html',
    delivery: '../panel_de_delivery/code.html',
    reportes: '../dashboard_del_vendedor/code.html',
    reports: '../dashboard_del_vendedor/code.html',
    settings: '../dashboard_del_vendedor/code.html',
    configuración: '../dashboard_del_vendedor/code.html',
    payments: '../panel_de_cajero_pos/code.html',
    receipt_long: '../pedidos.html',
    inventory_2: '../gesti_n_de_inventario/code.html',
    restaurant_menu: '../men_de_clientes/code.html',
    local_shipping: '../panel_de_delivery/code.html',
    assessment: '../dashboard_del_vendedor/code.html',
    personalizar: '../personalizar_hamburguesa/code.html',
    newProduct: '../gesti_n_de_inventario/code.html?newProduct=1',
    shopping_cart: '../carrito_y_confirmaci_n/code.html',
    agregar_al_carrito: '../carrito_y_confirmaci_n/code.html'
  };

  function addPersistentSidebar() {
    if (document.querySelector('.sidebar, nav.bg-inverse-surface')) return;

    const sidebar = document.createElement('aside');
    sidebar.className = 'persistent-sidebar';
    sidebar.innerHTML = `
      <div class="persistent-brand"><span class="material-symbols-outlined">restaurant</span><strong>BurgerFlow</strong></div>
      <button class="persistent-new-order" data-route="../panel_de_cajero_pos/code.html"><span class="material-symbols-outlined">add</span>Nuevo pedido</button>
      <nav aria-label="Navegación principal">
        <a href="../index.html"><span class="material-symbols-outlined">dashboard</span>Panel principal</a>
        <a href="../panel_de_cajero_pos/code.html"><span class="material-symbols-outlined">payments</span>Ventas</a>
        <a href="../pedidos.html"><span class="material-symbols-outlined">receipt_long</span>Pedidos</a>
        <a href="../gesti_n_de_inventario/code.html"><span class="material-symbols-outlined">inventory_2</span>Inventario</a>
        <a href="../men_de_clientes/code.html"><span class="material-symbols-outlined">restaurant_menu</span>Menú</a>
        <a href="../monitor_de_cocina_kds/code.html"><span class="material-symbols-outlined">kitchen</span>Cocina</a>
        <a href="../panel_de_delivery/code.html"><span class="material-symbols-outlined">local_shipping</span>Delivery</a>
        <a href="../dashboard_del_vendedor/code.html"><span class="material-symbols-outlined">assessment</span>Reportes</a>
      </nav>
      <a class="persistent-settings" href="../dashboard_del_vendedor/code.html"><span class="material-symbols-outlined">settings</span>Configuración</a>`;

    const style = document.createElement('style');
    style.textContent = `
      .persistent-sidebar { position:fixed; inset:0 auto 0 0; z-index:60; width:256px; display:flex; flex-direction:column; gap:16px; padding:24px 16px; color:#f7f7f7; background:#2f3131; box-sizing:border-box; font-family:Inter,sans-serif; }
      .persistent-brand { display:flex; align-items:center; gap:10px; padding:0 10px 12px; font:700 20px Montserrat,sans-serif; }
      .persistent-brand .material-symbols-outlined { color:#fff; background:#d32f2f; border-radius:10px; padding:8px; }
      .persistent-new-order { min-height:48px; display:flex; align-items:center; justify-content:center; gap:8px; border:0; border-radius:9px; color:#fff; background:#d32f2f; font:600 14px Inter,sans-serif; cursor:pointer; }
      .persistent-sidebar nav { display:grid; gap:4px; }
      .persistent-sidebar a { display:flex; align-items:center; gap:12px; min-height:44px; padding:0 12px; border-left:3px solid transparent; border-radius:0 8px 8px 0; color:#c9c9c9; text-decoration:none; font-size:14px; }
      .persistent-sidebar a:hover, .persistent-sidebar a:focus-visible { color:#1a1c1c; background:#e2e2e2; border-left-color:#d32f2f; outline:none; }
      .persistent-settings { margin-top:auto; }
      body.has-persistent-sidebar { padding-left:256px; }
      @media (max-width:760px) { .persistent-sidebar { transform:translateX(-100%); transition:transform .2s ease; } body.has-persistent-sidebar { padding-left:0; } }
    `;
    document.head.appendChild(style);
    document.body.prepend(sidebar);
    document.body.classList.add('has-persistent-sidebar');
  }

  

  function routeFor(label) {
    const normalized = label.trim().toLowerCase().replace(/[.,]/g, '').replace(/\s+/g, ' ');
    const actions = {
      'panel principal': routes.dashboard,
      'todos los pedidos': routes.orders,
      'ver reporte': routes.reports,
      'reporte semanal': routes.reports,
      'ver inventario completo': routes.inventory,
      'gestionar inventario': routes.inventory,
      'nuevo producto': routes.newProduct,
      'abrir cocina': routes.kitchen,
      'ver delivery': routes.delivery,
      'nuevo pedido': routes.ventas,
      'volver al inicio': routes.menu
    };
    return actions[normalized] || routes[normalized];
  }

  function addNotifications(button) {
    let panel = null;
    let dismiss = () => {};
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (panel) {
        dismiss();
        return;
      }

      const make = (tag, text) => {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        return node;
      };
      panel = make('section');
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-labelledby', 'burgerFlowNotificationsTitle');
      panel.style.cssText = 'position:fixed;top:68px;right:16px;z-index:180;width:min(380px,calc(100vw - 32px));max-height:min(70vh,520px);overflow:auto;padding:18px;border:1px solid #e2e2e2;border-radius:12px;background:#fff;color:#1a1c1c;box-shadow:0 12px 32px rgba(0,0,0,.2);font:14px Inter,sans-serif;';
      const header = make('div');
      header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;';
      const title = make('h2', 'Actividad de pedidos');
      title.id = 'burgerFlowNotificationsTitle';
      title.style.cssText = 'margin:0;font:700 18px Montserrat,sans-serif;';
      const close = make('button', 'Cerrar');
      close.type = 'button';
      close.style.cssText = 'padding:7px 10px;border:1px solid #ddd;border-radius:7px;background:#fff;cursor:pointer;';
      const content = make('div');
      content.setAttribute('aria-live', 'polite');
      const allOrders = make('a', 'Ver todos los pedidos');
      allOrders.href = appHref(routes.orders);
      allOrders.style.cssText = 'display:inline-block;margin-top:12px;color:#af101a;font-weight:700;text-decoration:none;';
      header.append(title, close);
      panel.append(header, content, allOrders);
      document.body.appendChild(panel);
      button.setAttribute('aria-expanded', 'true');

      const onOutsideClick = (outsideEvent) => {
        if (panel && !panel.contains(outsideEvent.target) && outsideEvent.target !== button) dismiss();
      };
      const onKeyDown = (keyEvent) => {
        if (keyEvent.key === 'Escape') dismiss();
      };
      dismiss = () => {
        panel?.remove();
        panel = null;
        button.setAttribute('aria-expanded', 'false');
        document.removeEventListener('click', onOutsideClick);
        document.removeEventListener('keydown', onKeyDown);
        button.focus();
      };
      close.addEventListener('click', dismiss);
      document.addEventListener('click', onOutsideClick);
      document.addEventListener('keydown', onKeyDown);

      async function loadActivity() {
        content.textContent = 'Cargando actividad reciente…';
        try {
          const result = await window.BurgerFlowAPI?.loadOrders();
          if (!panel) return;
          const orders = Array.isArray(result?.orders) ? result.orders.slice(0, 5) : [];
          content.replaceChildren();
          if (!orders.length) {
            content.textContent = 'No hay pedidos recientes para mostrar.';
            return;
          }
          const labels = {
            pending: 'Pendiente',
            preparing: 'En preparación',
            ready: 'Listo',
            out_for_delivery: 'En camino',
            delivered: 'Entregado',
            cancelled: 'Cancelado'
          };
          for (const order of orders) {
            const row = make('article');
            row.style.cssText = 'display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #eee;';
            row.append(make('strong', `Pedido #${order.code}`),
              make('span', labels[order.status] || order.status));
            content.appendChild(row);
          }
        } catch (error) {
          if (!panel) return;
          content.replaceChildren(make('p', `No se pudieron cargar los pedidos: ${error.message}`));
          const retry = make('button', 'Reintentar');
          retry.type = 'button';
          retry.addEventListener('click', loadActivity);
          content.appendChild(retry);
        }
      }
      loadActivity();
    });
  }

  function setVisible(node, visible) {
    node.style.display = visible ? '' : 'none';
  }

  const currentPath = window.location.pathname;
  const navigationTargets = {
    dashboard: '../index.html', payments: '../panel_de_cajero_pos/code.html',
    receipt_long: '../pedidos.html', inventory_2: '../gesti_n_de_inventario/code.html',
    restaurant_menu: '../men_de_clientes/code.html', kitchen: '../monitor_de_cocina_kds/code.html',
    local_shipping: '../panel_de_delivery/code.html', assessment: '../dashboard_del_vendedor/code.html',
    settings: '../dashboard_del_vendedor/code.html'
  };

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    const icon = link.querySelector('[data-icon], .material-symbols-outlined');
    const destination = navigationTargets[icon ? icon.textContent.trim().toLowerCase() : ''] || routeFor(link.textContent);
    if (destination) link.href = appHref(destination);
  });

  document.querySelectorAll('nav a, nav button').forEach((item) => {
    const iconName = item.querySelector('[data-icon], .material-symbols-outlined')?.textContent.trim().toLowerCase();
    const destination = navigationTargets[iconName] || item.dataset.route;
    if (destination) {
      if (item.tagName === 'A') {
        item.classList.remove('bg-surface-container-highest', 'text-on-surface', 'font-bold', 'border-primary');
      }
      item.dataset.route = destination;
      const targetPath = new URL(appHref(destination)).pathname;
      if (targetPath === currentPath) item.classList.add('bf-active');
    }
  });

  const shell = document.querySelector('body > nav:not(.persistent-sidebar)');
  shell?.classList.add('bf-standard-sidebar');
  if (shell && !document.querySelector('.bf-mobile-toggle')) {
    const toggle = document.createElement('button');
    toggle.className = 'bf-mobile-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Abrir navegación');
    toggle.innerHTML = '<span class="material-symbols-outlined">menu</span>';
    document.body.appendChild(toggle);
    const backdrop = document.createElement('button');
    backdrop.className = 'bf-nav-backdrop';
    backdrop.type = 'button';
    backdrop.setAttribute('aria-label', 'Cerrar navegación');
    document.body.appendChild(backdrop);
    const closeNavigation = () => { shell.classList.remove('bf-open'); backdrop.classList.remove('bf-visible'); closeButton.style.display = 'none'; toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); };
    backdrop.addEventListener('click', closeNavigation);
    const closeButton = document.createElement('button');
    closeButton.className = 'bf-close-navigation';
    closeButton.type = 'button';
    closeButton.style.display = 'none';
    closeButton.setAttribute('aria-label', 'Cerrar navegación');
    closeButton.innerHTML = '<span class="material-symbols-outlined">close</span>';
    shell.append(closeButton);
    toggle.setAttribute('aria-controls', 'bf-main-navigation');
    toggle.setAttribute('aria-expanded', 'false');
    shell.id = 'bf-main-navigation';
    closeButton.addEventListener('click', closeNavigation);
    toggle.addEventListener('click', () => {
      const open = !shell.classList.contains('bf-open');
      shell.classList.toggle('bf-open', open);
      backdrop.classList.toggle('bf-visible', open);
      toggle.setAttribute('aria-expanded', String(open));
      closeButton.style.display = open ? 'grid' : 'none';
    });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeNavigation(); });
    shell.querySelectorAll('a, button').forEach((item) => item.addEventListener('click', closeNavigation));
  }

  const style = document.createElement('style');
  style.textContent = `
    :root { color-scheme: light; }
    body { color:#1a1c1c; background:#f9f9f9; }
    .text-tertiary, .text-on-surface-variant { color:#575757 !important; }
    .text-surface-variant { color:#e2e2e2 !important; }
    nav.bg-inverse-surface .text-surface-variant,
    nav.bg-inverse-surface a,
    nav.bg-inverse-surface button { color:#f1f1f1 !important; }
    .text-secondary, .text-on-secondary-container { color:#653900 !important; }
    .text-error, .text-on-error-container { color:#8f0008 !important; }
    .text-primary { color:#af101a !important; }
    .bg-primary, .bg-primary-container { background-color:#d32f2f !important; }
    .bg-secondary, .bg-secondary-container { background-color:#ff9800 !important; }
    .bg-error { background-color:#ba1a1a !important; }
    .text-on-secondary { color:#ffffff !important; }
    .text-on-primary-container { color:#ffffff !important; }
    .bg-\[\#4CAF50\] { background-color:#4CAF50 !important; }
    .text-\[\#4CAF50\] { color:#4CAF50 !important; }
    .border-\[\#4CAF50\] { border-color:#4CAF50 !important; }
    .bg-\[\#D32F2F\] { background-color:#D32F2F !important; }
    .bg-primary-fixed, .bg-primary-fixed-dim { background-color:#ffdad6 !important; }
    .bg-secondary-fixed, .bg-secondary-fixed-dim { background-color:#ffdcbe !important; }
    .bg-error-container { background-color:#ffdad6 !important; }
    .border-surface-variant { border-color:#e2e2e2 !important; }
    button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible { outline:3px solid #7a2800 !important; outline-offset:2px; }
    .bf-active { color:#ffffff !important; background:#4a4d4d !important; border-left-color:#d32f2f !important; font-weight:700 !important; }
    .bf-active .material-symbols-outlined { color:#ffb3ac !important; }
    .bf-standard-sidebar { padding:24px 16px !important; }
    .bf-standard-sidebar.bf-open { display:flex !important; }
    .bf-standard-sidebar > div:first-child { display:flex !important; flex-direction:row !important; align-items:center !important; gap:10px !important; margin:0 0 20px !important; padding:0 10px 12px !important; }
    .bf-standard-sidebar > div:first-child > div:first-child { width:40px; height:40px; display:grid; place-items:center; flex:0 0 40px; border-radius:10px; background:#d32f2f; }
    .bf-standard-sidebar > div:first-child > div:first-child img { display:none; }
    .bf-standard-sidebar > div:first-child > div:first-child::before { content:none !important; }
    .bf-standard-sidebar > div:first-child h1 { margin:0 !important; font:700 20px/1.2 Montserrat,sans-serif !important; }
    .bf-standard-sidebar > div:first-child p { margin:5px 0 0 !important; font:11px/1.2 Inter,sans-serif !important; }
    .bf-standard-sidebar > button { width:calc(100% - 0px) !important; margin:0 0 20px !important; min-height:48px; }
    .bf-standard-sidebar ul { gap:4px !important; }
    .bf-standard-sidebar ul a { min-height:44px; border-left:3px solid transparent; border-radius:0 8px 8px 0; }
    body > nav:not(.persistent-sidebar) { width:256px !important; flex:0 0 256px !important; }
    body > nav:not(.persistent-sidebar) a, body > nav:not(.persistent-sidebar) button { min-height:44px; }
    .persistent-sidebar { width:256px !important; flex:0 0 256px !important; }
    .bf-mobile-toggle, .bf-nav-backdrop, .bf-close-navigation { display:none !important; }
    @media (max-width:760px) {
      body > nav:not(.persistent-sidebar) { transform:translateX(-105%); transition:transform .2s ease; }
      body > nav:not(.persistent-sidebar).bf-open { transform:translateX(0); }
      body > main { margin-left:0 !important; }
      .bf-mobile-toggle { position:fixed; top:12px; left:12px; z-index:80; width:44px; height:44px; display:grid !important; place-items:center; border:1px solid #e2e2e2; border-radius:10px; color:#1a1c1c; background:#fff; box-shadow:0 4px 12px rgba(33,33,33,.12); }
      .bf-close-navigation { display:none; }
      .bf-standard-sidebar .bf-close-navigation { position:absolute; top:12px; right:12px; }
      .bf-nav-backdrop { position:fixed; inset:0; z-index:49; border:0; background:rgba(26,28,28,.38); }
      .bf-nav-backdrop.bf-visible { display:block !important; }
      .bf-standard-sidebar.bf-open .bf-close-navigation { display:grid !important; place-items:center; width:44px; height:44px; border:0; border-radius:8px; color:#fff; background:transparent; }
    }
  `;
  document.head.appendChild(style);

  document.querySelectorAll('button').forEach((button) => {
    const label = button.textContent.trim().toLowerCase();
    const icon = button.querySelector('[data-icon], .material-symbols-outlined');
    const iconName = icon ? icon.textContent.trim().toLowerCase() : '';
    let destination;
    if (button.dataset.route) destination = button.dataset.route;
    if (!destination && button.dataset.action) destination = routeFor(button.dataset.action);
    if (label.includes('new order') || label.includes('nuevo pedido')) destination = routes.ventas;
    if (label.includes('volver al menú') || label.includes('volver al menu') || label.includes('inicio')) destination = routes.menu;
    if (label.includes('personalizar')) destination = routes.personalizar;
    if (iconName === 'shopping_cart') destination = routes.shopping_cart;
    if (label.includes('agregar al carrito')) return;
    const isPersonalize = label.includes('personalizar');
    if (!destination && !isPersonalize) return;
    button.addEventListener('click', () => {
      const productId = button.closest('[data-product]')?.dataset.productId;
      const target = isPersonalize && productId
        ? `${routes.personalizar}?product=${encodeURIComponent(productId)}`
        : destination;
      window.location.href = appHref(target);
    });
  });

  document.querySelectorAll('.category-button').forEach((categoryButton) => {
    categoryButton.addEventListener('click', () => {
      if (typeof window.updateMenu === 'function') return;
      const category = categoryButton.dataset.category;
      document.querySelectorAll('.category-button').forEach((item) => item.classList.remove('bg-primary-container', 'text-on-primary-container'));
      categoryButton.classList.add('bg-primary-container', 'text-on-primary-container');
      document.querySelectorAll('[data-product]').forEach((product) => {
        setVisible(product, category === 'all' || product.dataset.category === category);
      });
    });
  });

  const menuSearch = document.getElementById('menuSearch');
  menuSearch?.addEventListener('input', () => {
    const query = menuSearch.value.trim().toLowerCase();
    if (typeof updateMenu === 'function') { updateMenu(); return; }
    document.querySelectorAll('[data-product]').forEach((product) => {
      setVisible(product, !query || product.textContent.toLowerCase().includes(query));
    });
  });

  document.querySelectorAll('button[aria-label="Storefront"]').forEach((button) => {
    button.addEventListener('click', () => { window.location.href = appHref(routes.menu); });
  });

  document.querySelectorAll('button').forEach((button) => {
    const icon = button.querySelector('.material-symbols-outlined')?.textContent.trim().toLowerCase();
    if (icon === 'notifications') addNotifications(button);
  });

  document.querySelectorAll('[data-age-minutes]').forEach((card) => {
    if (Number(card.dataset.ageMinutes) > 15) {
      card.classList.add('bg-error-container/30', 'border-error');
    }
  });

})();

/* ZulRi Admin — Panel de administración */
(function() {
  'use strict';
  
  let products = [];
  let currentImage = null;
  
  // Cargar configuración guardada
  function loadConfig() {
    const config = JSON.parse(localStorage.getItem('zulri_admin_config') || '{}');
    if (config.user) document.getElementById('gh-user').value = config.user;
    if (config.repo) document.getElementById('gh-repo').value = config.repo;
    if (config.branch) document.getElementById('gh-branch').value = config.branch;
    if (config.token) document.getElementById('gh-token').value = config.token;
  }
  
  // Guardar configuración
  document.getElementById('save-config').addEventListener('click', () => {
    const config = {
      user: document.getElementById('gh-user').value.trim(),
      repo: document.getElementById('gh-repo').value.trim(),
      branch: document.getElementById('gh-branch').value.trim(),
      token: document.getElementById('gh-token').value.trim()
    };
    localStorage.setItem('zulri_admin_config', JSON.stringify(config));
    showStatus('config-status', '✓ Configuración guardada', 'success');
    loadProducts();
  });
  
  // Mostrar mensaje de estado
  function showStatus(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.className = 'status-msg ' + type;
    el.textContent = message;
    setTimeout(() => { el.textContent = ''; el.className = ''; }, 5000);
  }
  
  // Cargar productos desde GitHub
  async function loadProducts() {
    const config = JSON.parse(localStorage.getItem('zulri_admin_config') || '{}');
    if (!config.token) {
      document.getElementById('product-list').innerHTML = '<p class="muted">Configura tu token de GitHub primero.</p>';
      return;
    }
    
    try {
      const response = await fetch(`https://api.github.com/repos/${config.user}/${config.repo}/contents/data/products.json?ref=${config.branch}`, {
        headers: { 'Authorization': `token ${config.token}` }
      });
      
      if (!response.ok) throw new Error('Error al cargar');
      
      const data = await response.json();
      const content = atob(data.content);
      const json = JSON.parse(content);
      products = json.productos || [];
      
      renderProductList();
    } catch (error) {
      document.getElementById('product-list').innerHTML = '<p class="muted">Error al cargar productos. Verifica tu configuración.</p>';
      console.error(error);
    }
  }
  
  // Renderizar lista de productos
  function renderProductList() {
    const list = document.getElementById('product-list');
    if (products.length === 0) {
      list.innerHTML = '<p class="muted">No hay productos aún.</p>';
      return;
    }
    
    list.innerHTML = products.map((p, i) => `
      <div class="product-item" data-index="${i}">
        <div class="product-thumb">
          ${p.foto ? `<img src="${p.foto}" alt="${p.nombre}">` : '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>'}
        </div>
        <div class="product-info">
          <h4>${p.nombre}</h4>
          <p>${p.precio} USD · ${p.categoria}</p>
        </div>
        <div class="product-actions">
          <button class="btn azul btn-small" onclick="editProduct(${i})">✏️</button>
          <button class="btn danger btn-small" onclick="deleteProduct(${i})">🗑</button>
        </div>
      </div>
    `).join('');
  }
  
  // Editar producto
  window.editProduct = function(index) {
    const p = products[index];
    document.getElementById('edit-id').value = index;
    document.getElementById('prod-name').value = p.nombre;
    document.getElementById('prod-price').value = p.precio;
    document.getElementById('prod-old-price').value = p.precio_anterior || '';
    document.getElementById('prod-category').value = p.categoria;
    document.getElementById('prod-available').value = p.disponible.toString();
    document.getElementById('prod-desc').value = p.descripcion || '';
    
    if (p.foto) {
      currentImage = p.foto;
      document.getElementById('image-preview').innerHTML = `<img src="${p.foto}" alt="${p.nombre}">`;
    } else {
      currentImage = null;
      document.getElementById('image-preview').innerHTML = '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>';
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  // Eliminar producto
  window.deleteProduct = async function(index) {
    if (!confirm('¿Eliminar este producto?')) return;
    
    products.splice(index, 1);
    await saveProducts();
  };
  
  // Cancelar edición
  document.getElementById('cancel-edit').addEventListener('click', () => {
    document.getElementById('edit-id').value = '';
    document.getElementById('prod-name').value = '';
    document.getElementById('prod-price').value = '';
    document.getElementById('prod-old-price').value = '';
    document.getElementById('prod-category').value = '';
    document.getElementById('prod-available').value = 'true';
    document.getElementById('prod-desc').value = '';
    document.getElementById('prod-image').value = '';
    currentImage = null;
    document.getElementById('image-preview').innerHTML = '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>';
  });
  
  // Manejar selección de imagen
  document.getElementById('prod-image').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = event => {
      currentImage = event.target.result;
      document.getElementById('image-preview').innerHTML = `<img src="${currentImage}" alt="Preview">`;
    };
    reader.readAsDataURL(file);
  });
  
  // Guardar producto
  document.getElementById('save-product').addEventListener('click', async () => {
    const name = document.getElementById('prod-name').value.trim();
    const price = parseFloat(document.getElementById('prod-price').value);
    const oldPrice = parseFloat(document.getElementById('prod-old-price').value) || null;
    const category = document.getElementById('prod-category').value;
    const available = document.getElementById('prod-available').value === 'true';
    const desc = document.getElementById('prod-desc').value.trim();
    const editId = document.getElementById('edit-id').value;
    
    if (!name || !price || !category) {
      showStatus('product-status', '❌ Completa nombre, precio y categoría', 'error');
      return;
    }
    
    const product = {
      id: editId ? products[editId].id : 'prod-' + Date.now(),
      nombre: name,
      precio: price,
      precio_anterior: oldPrice,
      categoria: category,
      descripcion: desc,
      foto: currentImage || '',
      disponible: available,
      destacado: false
    };
    
    if (editId) {
      products[editId] = product;
    } else {
      products.push(product);
    }
    
    await saveProducts();
    
    // Limpiar formulario
    document.getElementById('cancel-edit').click();
  });
  
  // Guardar todos los productos en GitHub
  async function saveProducts() {
    const config = JSON.parse(localStorage.getItem('zulri_admin_config') || '{}');
    if (!config.token) {
      showStatus('product-status', '❌ Configura tu token primero', 'error');
      return;
    }
    
    try {
      // Obtener SHA actual del archivo
      const getResponse = await fetch(`https://api.github.com/repos/${config.user}/${config.repo}/contents/data/products.json?ref=${config.branch}`, {
        headers: { 'Authorization': `token ${config.token}` }
      });
      const getData = await getResponse.json();
      const sha = getData.sha;
      
      // Crear contenido
      const content = JSON.stringify({
        tienda: {
          nombre: "ZulRi Supermarket",
          eslogan: "Electrodomésticos y más, con entrega en Guanajay y Artemisa",
          whatsapp: "5353745048",
          ubicacion: "Guanajay, Artemisa - Domicilio y recogida",
          horario: "Lunes a Sábado - 9:00 am a 6:00 pm",
          tasa_cup: 0
        },
        productos: products
      }, null, 2);
      
      const encoded = btoa(unescape(encodeURIComponent(content)));
      
      // Actualizar archivo
      const putResponse = await fetch(`https://api.github.com/repos/${config.user}/${config.repo}/contents/data/products.json`, {
        method: 'PUT',
        headers: {
          'Authorization': `token ${config.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: 'Actualización desde panel admin',
          content: encoded,
          sha: sha,
          branch: config.branch
        })
      });
      
      if (!putResponse.ok) throw new Error('Error al guardar');
      
      showStatus('product-status', '✓ Producto guardado. Los cambios aparecerán en la web del cliente en ~1 minuto.', 'success');
      renderProductList();
    } catch (error) {
      showStatus('product-status', '❌ Error al guardar: ' + error.message, 'error');
      console.error(error);
    }
  }
  
  // Inicializar
  loadConfig();
  loadProducts();
})();
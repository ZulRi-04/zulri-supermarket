/* ZulRi Admin — Panel simplificado */
(function() {
  'use strict';
  
  // Configuración hardcodeada (oculta al usuario)
  const CONFIG = {
    user: 'ZulRi-04',
    repo: 'zulri-supermarket',
    branch: 'main'
  };
  
  let products = [];
  let currentImage = null;
  let authToken = localStorage.getItem('zulri_admin_token') || '';
  
  // Verificar token
  function checkToken() {
    if (!authToken) {
      document.getElementById('token-section').hidden = false;
      document.getElementById('admin-interface').hidden = true;
    } else {
      document.getElementById('token-section').hidden = true;
      document.getElementById('admin-interface').hidden = false;
      loadProducts();
    }
  }
  
  // Guardar token
  document.getElementById('save-token').addEventListener('click', () => {
    authToken = document.getElementById('gh-token').value.trim();
    if (!authToken) return;
    localStorage.setItem('zulri_admin_token', authToken);
    checkToken();
  });
  
  // Mostrar mensaje
  function showStatus(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.className = 'status-msg ' + type;
    el.textContent = message;
    setTimeout(() => { el.textContent = ''; el.className = ''; }, 5000);
  }
  
  // Cargar productos
  async function loadProducts() {
    try {
      const response = await fetch(`https://api.github.com/repos/${CONFIG.user}/${CONFIG.repo}/contents/data/products.json?ref=${CONFIG.branch}`, {
        headers: { 'Authorization': `token ${authToken}` }
      });
      
      if (!response.ok) throw new Error('Error al cargar');
      
      const data = await response.json();
      const content = atob(data.content);
      const json = JSON.parse(content);
      products = json.productos || [];
      
      renderProductList();
    } catch (error) {
      document.getElementById('product-list').innerHTML = '<p class="muted">Error al cargar. Verifica tu token.</p>';
      console.error(error);
    }
  }
  
  // Renderizar lista
  function renderProductList() {
    const list = document.getElementById('product-list');
    if (products.length === 0) {
      list.innerHTML = '<p class="muted">No hay productos.</p>';
      return;
    }
    
    list.innerHTML = products.map((p, i) => `
      <div class="product-item">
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
  
  // Editar
  window.editProduct = function(index) {
    const p = products[index];
    document.getElementById('edit-id').value = index;
    document.getElementById('form-title').textContent = '✏️ Editar Producto';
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
  
  // Eliminar
  window.deleteProduct = async function(index) {
    if (!confirm('¿Eliminar este producto?')) return;
    products.splice(index, 1);
    await saveProducts();
  };
  
  // Cancelar
  document.getElementById('cancel-edit').addEventListener('click', () => {
    document.getElementById('edit-id').value = '';
    document.getElementById('form-title').textContent = '➕ Agregar Producto';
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
  
  // Imagen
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
    document.getElementById('cancel-edit').click();
  });
  
  // Guardar en GitHub
  async function saveProducts() {
    try {
      const getResponse = await fetch(`https://api.github.com/repos/${CONFIG.user}/${CONFIG.repo}/contents/data/products.json?ref=${CONFIG.branch}`, {
        headers: { 'Authorization': `token ${authToken}` }
      });
      const getData = await getResponse.json();
      const sha = getData.sha;
      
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
      
      const putResponse = await fetch(`https://api.github.com/repos/${CONFIG.user}/${CONFIG.repo}/contents/data/products.json`, {
        method: 'PUT',
        headers: {
          'Authorization': `token ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: 'Actualización desde panel admin',
          content: encoded,
          sha: sha,
          branch: CONFIG.branch
        })
      });
      
      if (!putResponse.ok) throw new Error('Error al guardar');
      
      showStatus('product-status', '✓ Guardado. Los cambios aparecen en la web del cliente en ~1 minuto.', 'success');
      renderProductList();
    } catch (error) {
      showStatus('product-status', '❌ Error: ' + error.message, 'error');
      console.error(error);
    }
  }
  
  checkToken();
})();
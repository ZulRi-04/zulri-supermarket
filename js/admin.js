/* ZulRi Admin — Panel simplificado */
document.addEventListener('DOMContentLoaded', function() {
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
  
  // Referencias a elementos
  const tokenSection = document.getElementById('token-section');
  const adminInterface = document.getElementById('admin-interface');
  const ghTokenInput = document.getElementById('gh-token');
  const saveTokenBtn = document.getElementById('save-token');
  const formTitle = document.getElementById('form-title');
  const editIdInput = document.getElementById('edit-id');
  const prodName = document.getElementById('prod-name');
  const prodPrice = document.getElementById('prod-price');
  const prodOldPrice = document.getElementById('prod-old-price');
  const prodCategory = document.getElementById('prod-category');
  const prodAvailable = document.getElementById('prod-available');
  const prodDesc = document.getElementById('prod-desc');
  const prodImage = document.getElementById('prod-image');
  const imagePreview = document.getElementById('image-preview');
  const saveProductBtn = document.getElementById('save-product');
  const cancelEditBtn = document.getElementById('cancel-edit');
  const productList = document.getElementById('product-list');
  const productStatus = document.getElementById('product-status');
  
  // Verificar token
  function checkToken() {
    if (!authToken) {
      if (tokenSection) tokenSection.hidden = false;
      if (adminInterface) adminInterface.hidden = true;
    } else {
      if (tokenSection) tokenSection.hidden = true;
      if (adminInterface) adminInterface.hidden = false;
      loadProducts();
    }
  }
  
  // Guardar token
  if (saveTokenBtn) {
    saveTokenBtn.addEventListener('click', () => {
      authToken = ghTokenInput.value.trim();
      if (!authToken) return;
      localStorage.setItem('zulri_admin_token', authToken);
      checkToken();
    });
  }
  
  // Mostrar mensaje
  function showStatus(message, type) {
    if (!productStatus) return;
    productStatus.className = 'status-msg ' + type;
    productStatus.textContent = message;
    setTimeout(() => { productStatus.textContent = ''; productStatus.className = ''; }, 5000);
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
      if (productList) productList.innerHTML = '<p class="muted">Error al cargar. Verifica tu token.</p>';
      console.error(error);
    }
  }
  
  // Renderizar lista
  function renderProductList() {
    if (!productList) return;
    if (products.length === 0) {
      productList.innerHTML = '<p class="muted">No hay productos.</p>';
      return;
    }
    
    productList.innerHTML = products.map((p, i) => `
      <div class="product-item">
        <div class="product-thumb">
          ${p.foto ? `<img src="${p.foto}" alt="${p.nombre}">` : '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>'}
        </div>
        <div class="product-info">
          <h4>${p.nombre}</h4>
          <p>${p.precio} USD · ${p.categoria}</p>
        </div>
        <div class="product-actions">
          <button class="btn azul btn-small" data-edit="${i}">✏️</button>
          <button class="btn danger btn-small" data-delete="${i}">🗑</button>
        </div>
      </div>
    `).join('');
    
    // Attach events
    productList.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => editProduct(parseInt(btn.dataset.edit)));
    });
    productList.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', () => deleteProduct(parseInt(btn.dataset.delete)));
    });
  }
  
  // Editar
  function editProduct(index) {
    const p = products[index];
    if (!p) return;
    editIdInput.value = index;
    if (formTitle) formTitle.textContent = '✏️ Editar Producto';
    prodName.value = p.nombre;
    prodPrice.value = p.precio;
    prodOldPrice.value = p.precio_anterior || '';
    prodCategory.value = p.categoria;
    prodAvailable.value = p.disponible.toString();
    prodDesc.value = p.descripcion || '';
    
    if (p.foto) {
      currentImage = p.foto;
      imagePreview.innerHTML = `<img src="${p.foto}" alt="${p.nombre}">`;
    } else {
      currentImage = null;
      imagePreview.innerHTML = '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>';
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  
  // Eliminar
  async function deleteProduct(index) {
    if (!confirm('¿Eliminar este producto?')) return;
    products.splice(index, 1);
    await saveProducts();
  }
  
  // Cancelar
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      editIdInput.value = '';
      if (formTitle) formTitle.textContent = '➕ Agregar Producto';
      prodName.value = '';
      prodPrice.value = '';
      prodOldPrice.value = '';
      prodCategory.value = '';
      prodAvailable.value = 'true';
      prodDesc.value = '';
      prodImage.value = '';
      currentImage = null;
      imagePreview.innerHTML = '<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="18" rx="5"/><path d="M14 26h36"/></svg>';
    });
  }
  
  // Imagen
  if (prodImage) {
    prodImage.addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = event => {
        currentImage = event.target.result;
        imagePreview.innerHTML = `<img src="${currentImage}" alt="Preview">`;
      };
      reader.readAsDataURL(file);
    });
  }
  
  // Guardar producto
  if (saveProductBtn) {
    saveProductBtn.addEventListener('click', async () => {
      const name = prodName.value.trim();
      const price = parseFloat(prodPrice.value);
      const oldPrice = parseFloat(prodOldPrice.value) || null;
      const category = prodCategory.value;
      const available = prodAvailable.value === 'true';
      const desc = prodDesc.value.trim();
      const editId = editIdInput.value;
      
      if (!name || !price || !category) {
        showStatus('❌ Completa nombre, precio y categoría', 'error');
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
      cancelEditBtn.click();
    });
  }
  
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
      
      showStatus('✓ Guardado. Los cambios aparecen en la web del cliente en ~1 minuto.', 'success');
      renderProductList();
    } catch (error) {
      showStatus('❌ Error: ' + error.message, 'error');
      console.error(error);
    }
  }
  
  checkToken();
});
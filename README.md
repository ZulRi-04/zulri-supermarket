# ZulRi Supermarket — Catálogo + Carrito

Web estática para GitHub Pages. Sin servidor ni dependencias.

## Subir a GitHub
1. Crea un repositorio público `zulri-supermarket`.
2. Sube todos los archivos respetando las carpetas (Add file → Upload files).
3. Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
4. Tu web: `https://TU-USUARIO.github.io/zulri-supermarket/`

## Panel del vendedor
- Pie de página → «Panel del vendedor» (o añade `#admin` a la URL).
- Primera vez: crea una clave local.
- Productos: añadir/editar/borrar, foto (se comprime sola), disponible/agotado,
  destacado, arrastrar o ▲▼ para reordenar, selección múltiple, deshacer.
- Tienda: nombre, WhatsApp (5353745048), ubicación, horario, tasa USD→CUP.
- Publicar: sube fotos + catálogo a GitHub con un toque.

## Token de GitHub
Settings → Developer settings → Personal access tokens → Fine-grained tokens:
- Only select repositories → este repo.
- Permissions → Contents: Read and write.
- Vencimiento recomendado: 90 días.
Pégalo en el panel. Se guarda solo en tu dispositivo, nunca en el repo.

## Clientes
Ven fotos y precios, buscan/filtran, añaden al carrito (contador en el header),
ajustan cantidades y finalizan el pedido: se abre WhatsApp con el mensaje listo.
El pago se coordina por WhatsApp; la web no cobra nada.
# ZulRi Supermarket — Catálogo + Carrito

Web estática para GitHub Pages. Sin servidor ni dependencias.

## Panel del vendedor
- Pie de página -> Panel del vendedor (o #admin en la URL).
- Primera vez: crea una clave local.
- Productos: añadir/editar/borrar, foto (se comprime sola), disponible/agotado,
  destacado, arrastrar o flechas para reordenar, selección múltiple, deshacer.
- Tienda: nombre, WhatsApp (5353745048), ubicación, horario, tasa USD->CUP.
- Publicar: sube fotos + catálogo a GitHub con un token fine-grained
  (Contents: Read and write, solo este repo). El token vive solo en tu dispositivo.

## Clientes
Ven fotos y precios, buscan/filtran, añaden al carrito (contador en el header),
ajustan cantidades y finalizan el pedido: se abre WhatsApp con el mensaje listo.
El pago se coordina por WhatsApp; la web no cobra nada.
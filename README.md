# La cazuela

Plan de comidas semanal para uso personal: sin cebolla, con sobras para llevar al trabajo y lista de compras con precios de D1 y Éxito.

- `recetas.js`: las recetas, una por línea, con cantidades por porción.
- `productos.js`: qué se compra para cada ingrediente. Aquí van los precios de Éxito.
- `motor.js`: arma la semana y calcula las compras.
- `app.js`, `estilo.css`, `index.html`: la pantalla. `sw.js` la hace funcionar sin conexión.
- `data/d1.json`: precios de D1. Los renueva cada sábado `scripts/actualizar_precios.py`.

Verla en el computador: `python3 -m http.server` y abrir `http://localhost:8000`.
Pruebas: `node --test tests/pruebas.js`.

Los ajustes y planes se guardan solo en el navegador; no hay datos personales en este repositorio.
- `dibujos.js`: ilustraciones de ingredientes y platos.

Parte de los íconos de ingredientes es de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (Microsoft, licencia MIT, en `LICENSE-iconos.txt`); los demás dibujos y los platos son propios.
La letra de los títulos es Baloo 2 (licencia SIL OFL, en `LICENSE-fuente.txt`).

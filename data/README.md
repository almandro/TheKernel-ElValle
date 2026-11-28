# @el-valle/data

Datos de semilla del caso **Silpanchería El Valle**, transcritos del *Paquete de Datos de Referencia* oficial de la Hackathon Cochabamba 2026.

> **Datos sintéticos.** Son datos del caso de estudio entregados por la organización. No contienen datos personales ni representan precios verificados del mercado.

| Archivo | Hoja original | Notas |
|---|---|---|
| `seed/menu.json` | 01_Menu | El costo base **no** se guarda: se calcula a partir de la receta (`@el-valle/core`). |
| `seed/recetas.json` | 02_Recetas | Una fila por producto × insumo. Cantidades en g, ml o unid. |
| `seed/proveedores.json` | 03_Proveedores | |
| `seed/insumos.json` | 03_Proveedores / 05_Inventario | Costo unitario por g, ml o unid. Incluye INS-13 (envase), en total 13 insumos. |
| `seed/inventario.json` | 05_Inventario | Stock **inicial**, antes del caso práctico. |
| `seed/precios_historicos.json` | 04_Precios_Historicos | Sin PH-04: esa alza se aplica en vivo (ver `caso_practico.json`). |
| `seed/pedidos_historicos.json` | 06_Pedidos_Ventas | Solo PED-098 a PED-100. Son historial y **no** descuentan stock. |
| `seed/mermas.json` | 07_Mermas | Historial. **No** descuentan stock. Supuesto: el stock inicial ya las refleja; si no, el caso no daría 440 g de carne. |
| `seed/caso_practico.json` | Sección 7 | Alza de la carne, pedidos PED-101 a 103 y resultados esperados (los usan los tests). |

## Decisiones de interpretación

- **Envase para llevar:** se descuenta 1 unidad de INS-13 por cada **plato** (producto del área Cocina) en un pedido para llevar. Las bebidas no llevan envase. Así cuadra con el caso PED-102: 4 + 4 platos = 8 envases.
- **Fechas:** en hora de Bolivia (UTC-4).

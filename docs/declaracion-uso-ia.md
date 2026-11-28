# Declaración de uso de IA

> Documento vivo: el equipo lo completa durante la hackathon. Los campos marcados *(completar)* están pendientes.

## 1. Herramientas de IA utilizadas

| Herramienta | Uso |
|---|---|
| Claude Code (Anthropic) | Generación del esqueleto del proyecto: estructura del monorepo, funciones deterministas de `core`, tests del caso práctico, API base, PWA base y documentación inicial. |
| *(completar)* | *(completar)* |

## 2. Para qué se utilizaron

- **Código:** esqueleto y lógica base, revisados y ejecutados por el equipo.
- **Pruebas:** tests que reproducen el caso práctico oficial.
- **Documentación:** README, arquitectura y esta plantilla.
- **IA dentro del producto:** módulo "Compras inteligentes" *(pendiente: modelo, prompt y evaluación)*.

## 3. Qué decidió o implementó el equipo

- Elección del reto de IA: **Compras inteligentes**, comparado contra una regla tradicional.
- Decisión de arquitectura: reglas deterministas en un paquete compartido, sin IA.
- Interpretación de los datos: 1 envase por plato para llevar; ventas históricas sin descuento de stock.
- *(completar)*

## 4. Riesgos identificados y mitigación

| Riesgo | Mitigación |
|---|---|
| Código generado con errores | Tests automáticos con los valores oficiales del caso práctico; revisión del equipo. |
| Alucinaciones del modelo (cantidades o fechas inventadas) | Salida JSON validada con Zod, valores acotados y comparación contra la regla tradicional. |
| Decisiones de compra automáticas | Human-in-the-loop: el administrador aprueba, edita o rechaza cada recomendación, y la decisión queda registrada. |
| Pocos datos históricos (3 pedidos previos) | Se declara la limitación; la IA explica su razonamiento y no se presenta como predicción estadística. |
| Sin conexión | Recurso alternativo: regla tradicional determinista. |
| Datos sensibles | Solo datos sintéticos del reto; la clave de la API queda en `.env`, fuera del repositorio. |

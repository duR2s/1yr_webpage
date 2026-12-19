# Integración con Figma MCP

Este proyecto utiliza el servidor MCP **`figma-developer-mcp`** para leer diseños directamente desde Figma (estructura de nodos, estilos, textos, medidas y descarga de imágenes/SVGs) sin copiar valores manualmente.

---

## Estado de la configuración

El servidor MCP de Figma fue configurado en la configuración global local de Antigravity:

- **Archivo de configuración:** `~/.gemini/config/mcp_config.json`
- **Nombre del servidor:** `figma`
- **Paquete MCP:** `figma-developer-mcp` (ejecutado vía `npx -y figma-developer-mcp ... --stdio`)
- **Herramientas expuestas:**
  - `get_figma_data`: Obtiene la estructura de layout, tipografías, colores, estilos y componentes de un archivo o nodo de Figma.
  - `download_figma_images`: Descarga nodos exportables (PNG/SVG) directamente a una carpeta del proyecto (por ejemplo `src/assets/`).

### Nota importante para activar el token recién actualizado

Si acabas de actualizar el token en `~/.gemini/config/mcp_config.json`, recarga el servidor MCP desde la interfaz (**Additional Options (...) > MCP Servers**) o inicia una nueva sesión para que el proceso `figma-developer-mcp` arranque con la nueva credencial.

---

## Cómo nos conectaremos a tu Figma más adelante

Cuando tengas listo el archivo o frame en Figma, solo necesitas compartir el enlace directo. Por ejemplo:

```text
https://www.figma.com/design/<FILE_KEY>/<Nombre-Del-Archivo>?node-id=<NODE_ID>
```

Con ese enlace podremos:
1. Extraer `fileKey` y `nodeId` específicos.
2. Inspeccionar el árbol de diseño con `get_figma_data`.
3. Mapear colores y tipografías a `src/styles/index.css`.
4. Descargar imágenes/íconos necesarios con `download_figma_images`.
5. Implementar las secciones en React + Tailwind replicando el diseño fielmente.

---

## Seguridad del token de Figma

- **Nunca guardes el token de Figma dentro de este repositorio** (ni en `.env`, ni en `docs/`, ni en código fuente, ni en variables `VITE_*`).
- El token vive exclusivamente fuera del repositorio, en `~/.gemini/config/mcp_config.json`.
- **Recomendación:** Dado que el token personal fue compartido en texto plano en el chat, considera revocarlo y generar uno nuevo desde *Figma > Settings > Personal access tokens* (con permisos de solo lectura `File content: Read`) una vez concluyas o cuando quieras rotar credenciales, actualizando únicamente tu `mcp_config.json` local.

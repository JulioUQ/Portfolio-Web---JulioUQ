# API del chat del portfolio

Servicio Node independiente de la web. Recibe la pregunta, busca en el contenido publicado (`dist/knowledge/es.json` y `en.json`) y responde con los fragmentos más relevantes y sus enlaces. La web en GitHub Pages solo conoce la URL pública de esta API.

**En producción no usa ningún modelo ni clave:** el proveedor `search` es gratuito y nunca inventa texto, porque todo lo que muestra son frases literales de la web.

- `GET /api/health` devuelve `{ status: 'ok' | 'unconfigured', provider, chunks, … }`. Con `search` el estado es siempre `ok`.
- `POST /api/chat` recibe `{ lang: 'es' | 'en', messages: [{ role, content }] }` y devuelve `{ answer, sources: [{ title, url }], insufficient }`.

No guarda preguntas, respuestas ni conversaciones. El registro solo anota método, ruta, estado y duración.

## Cómo responde (`CHAT_PROVIDER=search`)

1. Quita de la pregunta las palabras vacías, los verbos de pregunta («investigó», «encontró») y el nombre de Julio.
2. Ordena los fragmentos con BM25 y acepta variantes de una palabra (investigó → investigación, Islandia → islandés).
3. Exige relevancia: cada fragmento debe cubrir al menos el 70 % del vocabulario de la pregunta (ponderado por IDF) y contener su término más específico. Las palabras que no están en la web pesan al máximo, así que «¿Cuál fue su salario en Tragsatec?» no pasa aunque coincida «Tragsatec».
4. Las preguntas sobre datos personales que la web no publica (edad, salario, teléfono…) reciben directamente «No encuentro esa información en el portfolio.».
5. En una repregunta («¿Y qué encontró sobre Islandia?»), la pregunta anterior ayuda a ordenar los resultados, pero la relevancia se mide con la actual.
6. La respuesta muestra hasta 3 frases (5 tarjetas si se pregunta por proyectos) y enlaza a sus páginas.

Otros proveedores:
- `test` muestra los fragmentos recuperados tal cual, para depurar.
- `anthropic` es opcional: redacta con Claude y necesita `ANTHROPIC_API_KEY` y crédito en la cuenta.
- `none` desactiva el chat.

## Despliegue en Render

El `Dockerfile` de la raíz construye la web para generar `dist/knowledge/` y arranca la API con `HOST=0.0.0.0` y el `PORT` de Render. El servicio se crea con el Blueprint `render.yaml`.

| Variable | Valor |
|---|---|
| `CHAT_PROVIDER` | `search` |
| `ALLOWED_ORIGINS` | `https://juliouq.github.io` (también acepta la URL con ruta) |
| `HOST` | `0.0.0.0` |
| `PORT` | la fija Render |
| `TRUST_PROXY` | `1` |
| `CHAT_MAX_QUESTION_CHARS` / `CHAT_MAX_HISTORY` / `CHAT_MAX_BODY_BYTES` | `500` / `8` / `16384` |
| `CHAT_RATE_PER_MINUTE` / `CHAT_RATE_PER_DAY` | `6` / `60` |

No hace falta ningún secreto.

### Conectar la web

La variable de repositorio `PUBLIC_CHAT_API_URL` (Settings → Secrets and variables → Actions → Variables) contiene la URL de Render, sin `/api`. El workflow de Pages la usa al construir.

## Mantenimiento

- Comprobar el servicio: `curl https://portfolio-chat-api-wyfe.onrender.com/api/health`
- Al cambiar el contenido de la web: hacer push a `main` y, en Render, **Manual Deploy → Deploy latest commit**. El servicio está conectado como repositorio público, así que no se despliega solo.
- Si cambia `render.yaml`: en Render, Blueprints → `portfolio-chat` → **Manual sync**.
- El plan gratuito se duerme tras 15 minutos sin uso; la primera pregunta puede tardar unos 50 s.

## Local

```
npm run build
npm run api
npm --prefix api test
```

`npm run build` genera `dist/knowledge/`, que también usan los tests.

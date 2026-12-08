# API del chat del portfolio

Servicio Node independiente de la web: recupera el contenido publicado (`dist/knowledge/es.json` y `en.json`) y pide la respuesta a un modelo de Anthropic. La web en GitHub Pages solo conoce la URL pública de esta API; la clave vive únicamente aquí.

- `GET /api/health` devuelve `{ status: 'ok' | 'unconfigured', provider, model?, modelCheck?, reason?, detail?, chunks }`. Si el chat no está disponible, `reason` lo resume (`no_provider`, `missing_credential`, `auth_error`, `model_not_found`, `unreachable`) y `detail` lo explica sin mostrar la clave. Si la comprobación del modelo falla, se repite como mucho una vez por minuto al consultar este endpoint.
- `CHAT_PROVIDER=test` responde con los fragmentos recuperados, sin modelo ni clave. Sirve para validar la API, no para producción.
- `POST /api/chat` recibe `{ lang: 'es' | 'en', messages: [{ role, content }] }` y devuelve `{ answer, sources: [{ title, url }], insufficient }`.

No guarda preguntas, respuestas ni conversaciones. El registro solo anota método, ruta, estado y duración.

## Despliegue

El `Dockerfile` de la raíz construye la web para generar `dist/knowledge/` y arranca la API con `HOST=0.0.0.0` y el `PORT` de la plataforma.

- **Render:** Dashboard → New → Blueprint → este repositorio (`render.yaml`). Introduce `ANTHROPIC_API_KEY` cuando lo pida.
- **Railway:** New project → Deploy from GitHub repo (`railway.json`). Añade las variables de abajo en Variables.

### Variables del servicio

| Variable | Valor |
|---|---|
| `CHAT_PROVIDER` | `anthropic` |
| `CHAT_MODEL` | `claude-sonnet-5-5` (activo; al arrancar se comprueba con `/v1/models`) |
| `CHAT_EFFORT` | `low` |
| `ANTHROPIC_API_KEY` | **secreta**, solo en la plataforma |
| `ALLOWED_ORIGINS` | `https://juliouq.github.io` (también acepta la URL con ruta) |
| `HOST` | `0.0.0.0` |
| `PORT` | la fija la plataforma |
| `TRUST_PROXY` | `1` |
| `CHAT_MAX_QUESTION_CHARS` / `CHAT_MAX_HISTORY` / `CHAT_MAX_BODY_BYTES` | `500` / `8` / `16384` |
| `CHAT_RATE_PER_MINUTE` / `CHAT_RATE_PER_DAY` | `6` / `60` |

### Conectar la web

```
gh variable set PUBLIC_CHAT_API_URL --body "https://<url-de-la-api>"
gh workflow run pages.yml
```

## Mantenimiento

- Comprobar el servicio: `curl https://<url-de-la-api>/api/health`
- Validar respuestas reales: `API_URL=https://<url-de-la-api> npm --prefix api run validate`
- Al cambiar el contenido de la web, la plataforma vuelve a desplegar la API con cada push a `main` y regenera el conocimiento.
- Cambiar de modelo: edita `CHAT_MODEL` en la plataforma tras revisar https://platform.claude.com/docs/en/about-claude/model-deprecations.

## Local

```
cp api/.env.example api/.env   # rellena CHAT_PROVIDER y, si procede, la clave
npm run build
npm run api
npm --prefix api test
```

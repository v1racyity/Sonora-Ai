# Sonora AI

Sonora AI — русскоязычный ИИ-помощник проекта SonoraLab.

## Архитектура
- Frontend: HTML/CSS/JavaScript на GitHub Pages.
- API gateway: Supabase Edge Function `chat`.
- Inference: собственный сервер Ollama с открытой моделью `qwen3:4b` по умолчанию.

Это собственная инфраструктура запуска открытой модели, а не обучение нейросети с нуля. Для генерации нужен отдельный постоянно работающий сервер с подходящей RAM/VRAM: GitHub Pages и Supabase Edge Functions не предоставляют GPU.

## Сервер модели
На Linux-сервере с Docker:
```bash
docker compose up -d
docker exec -it sonora-model ollama pull qwen3:4b
```
Ollama привязан к localhost:11434. Не публикуйте этот порт напрямую в интернет. Настройте защищённый HTTPS reverse proxy с авторизацией, доступный Supabase Edge Function.

## Secrets в Supabase
- `SONORA_MODEL_URL` — HTTPS URL защищённого прокси к Ollama (без завершающего слеша).
- `SONORA_MODEL_NAME` — модель, по умолчанию `qwen3:4b`.
- `SONORA_GATEWAY_KEY` — необязательный общий Bearer secret, который должен проверять reverse proxy.

Разверните `supabase/functions/chat/index.ts` как функцию `chat` с JWT verification. Не размещайте секреты в браузере или GitHub.

## Тест
POST на `/functions/v1/chat`:
```json
{"messages":[{"role":"user","content":"Привет! Представься."}]}
```
Успешный ответ содержит `reply`, `model`, `provider: "sonora-self-hosted"`.

## Ограничения
Пока не настроены сервер модели и secrets, API вернёт `MODEL_NOT_CONFIGURED`. Публичные API-ключи разработчиков, квоты и биллинг — следующий этап.

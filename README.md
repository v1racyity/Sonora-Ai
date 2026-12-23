# Sonora AI

Sonora AI — русскоязычный ИИ-помощник проекта SonoraLab.

## Архитектура
- Frontend: HTML, CSS и JavaScript на GitHub Pages.
- Backend: Supabase Edge Function.
- AI: OpenAI Responses API.

## Безопасность
Ключ OpenAI API должен храниться только в Supabase Secrets как `OPENAI_API_KEY`. Не размещайте его в frontend-коде или GitHub.

## Настройка
1. Разверните Edge Function `chat` в Supabase.
2. Добавьте секрет `OPENAI_API_KEY` в настройках Supabase.
3. Укажите URL функции в `config.js`.
4. Включите GitHub Pages для ветки `main`.

История диалогов в стартовой версии хранится локально в браузере.

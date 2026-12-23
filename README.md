# Sonora AI

Sonora AI — русскоязычный ИИ-помощник проекта SonoraLab.

## Архитектура
- Frontend: HTML/CSS/JavaScript на GitHub Pages.
- API gateway: Supabase Edge Function `chat`.
- Inference: Cloudflare Workers AI с открытой моделью Qwen 3.8 27B.

Модель размещается на инфраструктуре Cloudflare, а код сайта и серверная логика Sonora AI остаются в нашем GitHub/Supabase. Это не обучение нейросети с нуля и не собственный физический сервер.

## Бесплатный лимит
Workers AI предоставляет 10 000 Neurons в день бесплатно на Free-плане. Лимит общий для использования Workers AI в аккаунте и сбрасывается ежедневно в 00:00 UTC. При исчерпании дневной квоты новые запросы остановятся до сброса лимита. У некоторых моделей могут быть дополнительные требования к оплате; выбранная модель должна быть доступна на Free-плане.

## Подключение Cloudflare
1. Создайте бесплатный аккаунт Cloudflare.
2. Откройте Workers AI в панели Cloudflare и создайте API Token с правами Workers AI Read и Workers AI Edit.
3. Скопируйте Account ID.
4. В Supabase → Edge Functions → Secrets добавьте:
   - `CLOUDFLARE_ACCOUNT_ID` — Account ID из Cloudflare.
   - `CLOUDFLARE_API_TOKEN` — созданный API Token (никому его не отправляйте в чат и не добавляйте в GitHub).
   - `SONORA_MODEL_NAME` — необязательно; по умолчанию `@cf/qwen/qwen3.8-27b`.

Не размещайте Cloudflare API Token в браузере или публичном репозитории. Он должен храниться только в секретах Supabase.

## API
POST на `/functions/v1/chat`:
```json
{"messages":[{"role":"user","content":"Привет! Представься."}]}
```
Успешный ответ содержит `reply`, `model` и `provider: "cloudflare-workers-ai"`.

## Ограничения
Пока секреты Cloudflare не добавлены в Supabase, API вернёт `CLOUDFLARE_NOT_CONFIGURED`. Бесплатный дневной лимит не гарантирует неограниченную работу или доступность без перерывов.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SYSTEM_PROMPT = "Ты — Sonora AI, русскоязычный ИИ-помощник проекта SonoraLab. Отвечай на русском языке, если пользователь не просит иначе. Будь полезным, ясным и честным. Помогай с музыкой, творчеством, релизами, продвижением и повседневными задачами. Не выдумывай факты и прямо говори, если чего-то не знаешь.";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  const modelName = Deno.env.get("SONORA_MODEL_NAME") || "@cf/qwen/qwen3.8-27b";

  if (!accountId || !apiToken) {
    return json({
      error: "Облачная модель Sonora AI ещё не подключена. Требуются CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_API_TOKEN в секретах Supabase.",
      code: "CLOUDFLARE_NOT_CONFIGURED"
    }, 503);
  }

  try {
    const body = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const input = messages
      .filter((m: any) => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-24)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 10000) }));

    if (!input.length) return json({ error: "Нет сообщений" }, 400);

    const upstream = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${encodeURIComponent(modelName)}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...input],
          stream: false,
          max_completion_tokens: 1200,
          temperature: 0.7
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok || data.success === false) {
      console.error("Cloudflare Workers AI error:", upstream.status, JSON.stringify(data.errors ?? []).slice(0, 1000));
      const code = upstream.status === 429 ? "MODEL_DAILY_LIMIT" : "MODEL_UPSTREAM_ERROR";
      const message = upstream.status === 429
        ? "Бесплатный дневной лимит Sonora AI исчерпан. Попробуйте завтра."
        : "Облачная модель Sonora AI временно недоступна.";
      return json({ error: message, code }, upstream.status === 429 ? 429 : 502);
    }

    const result = data.result ?? data;
    const reply =
      (typeof result.response === "string" && result.response) ||
      (typeof result.choices?.[0]?.message?.content === "string" && result.choices[0].message.content) ||
      (typeof result.content === "string" && result.content) ||
      "";

    if (!reply) {
      console.error("Cloudflare Workers AI returned an unexpected response shape.");
      return json({ error: "Модель вернула пустой ответ.", code: "EMPTY_MODEL_RESPONSE" }, 502);
    }

    return json({ reply, model: modelName, provider: "cloudflare-workers-ai" });
  } catch (error) {
    console.error("Sonora AI request failed:", error);
    return json({ error: "Не удалось связаться с облачной моделью Sonora AI." }, 500);
  }
});

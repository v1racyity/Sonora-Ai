import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const modelUrl = Deno.env.get("SONORA_MODEL_URL");
  const modelName = Deno.env.get("SONORA_MODEL_NAME") || "qwen3:4b";
  const gatewayKey = Deno.env.get("SONORA_GATEWAY_KEY");
  if (!modelUrl) return json({
    error: "Собственная модель Sonora AI ещё не подключена. Требуется настроить SONORA_MODEL_URL.",
    code: "MODEL_NOT_CONFIGURED"
  }, 503);

  try {
    const body = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const input = messages
      .filter((m: any) => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-30)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 12000) }));
    if (!input.length) return json({ error: "Нет сообщений" }, 400);

    const upstream = await fetch(new URL("/api/chat", modelUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(gatewayKey ? { "Authorization": `Bearer ${gatewayKey}` } : {}) },
      body: JSON.stringify({
        model: modelName,
        stream: false,
        messages: [
          { role: "system", content: "Ты — Sonora AI, русскоязычный ИИ-помощник проекта SonoraLab. Отвечай полезно, ясно и честно. Помогай с музыкой, творчеством, релизами и повседневными задачами." },
          ...input
        ]
      }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("Sonora model server error:", upstream.status);
      return json({ error: "Сервер собственной модели временно недоступен.", code: "MODEL_UPSTREAM_ERROR" }, 502);
    }
    const reply = typeof data.message?.content === "string" ? data.message.content : "";
    if (!reply) return json({ error: "Модель вернула пустой ответ." }, 502);
    return json({ reply, model: modelName, provider: "sonora-self-hosted" });
  } catch (error) {
    console.error("Sonora AI request failed:", error);
    return json({ error: "Не удалось связаться с сервером Sonora AI." }, 500);
  }
});
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
serve(async req=>{
if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405,headers:corsHeaders});
try{
const apiKey=Deno.env.get("OPENAI_API_KEY");if(!apiKey)return Response.json({error:"На сервере не настроен OPENAI_API_KEY."},{status:500,headers:corsHeaders});
const body=await req.json(),messages=Array.isArray(body.messages)?body.messages:[];
const input=messages.slice(-30).map((m:{role:string;content:string})=>({role:m.role==="assistant"?"assistant":"user",content:String(m.content||"").slice(0,12000)}));
if(!input.length)return Response.json({error:"Пустое сообщение."},{status:400,headers:corsHeaders});
const upstream=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":`Bearer ${apiKey}`,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-4.1-mini",instructions:"Ты Sonora AI — дружелюбный и грамотный ИИ-помощник проекта SonoraLab. Отвечай на русском, если пользователь не просит другой язык. Будь полезным и честным, не выдумывай факты.",input})});
const result=await upstream.json();if(!upstream.ok)return Response.json({error:result.error?.message||"Ошибка OpenAI API."},{status:upstream.status,headers:corsHeaders});
const reply=(result.output||[]).flatMap((item:any)=>item.content||[]).filter((part:any)=>part.type==="output_text").map((part:any)=>part.text).join("\n");
return Response.json({reply},{headers:{...corsHeaders,"Content-Type":"application/json"}});
}catch(error){return Response.json({error:error instanceof Error?error.message:"Внутренняя ошибка сервера."},{status:500,headers:corsHeaders})}
});
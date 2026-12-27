import express from "express";
const app = express();
app.use(express.json({limit:"1mb"}));
app.get("/api/status",(_req,res)=>res.json({ready:true,mode:"chatgpt-handoff"}));
app.post("/api/chat",async(req,res)=>{
  try{
    const apiKey=process.env.GEMINI_API_KEY;
    if(!apiKey)return res.status(503).json({error:"Add GEMINI_API_KEY in Render environment settings to activate MINA."});
    const messages=Array.isArray(req.body.messages)?req.body.messages.slice(-20):[];
    const contents=messages.filter(m=>m&&["user","assistant"].includes(m.role)&&typeof m.content==="string").map(m=>({
      role:m.role==="assistant"?"model":"user",
      parts:[{text:m.content.slice(0,5000)}]
    }));
    const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key="+encodeURIComponent(apiKey),{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        systemInstruction:{parts:[{text:"You are MINA, a capable, warm, concise personal AI assistant. Be practical, perceptive, and honest about actions you cannot perform. Use Google Search grounding for current facts when useful."}]},
        contents,
        tools:[{googleSearch:{}}],
        generationConfig:{temperature:0.7}
      })
    });
    const data=await response.json();
    if(!response.ok){
      const detail=data?.error?.message||"Gemini API request failed.";
      console.error("MINA Gemini request failed:",response.status,detail);
      if(response.status===429)return res.status(503).json({error:"MINA has reached the free Gemini usage limit for now. Please wait and try again later."});
      if(response.status===401||response.status===403)return res.status(503).json({error:"Google did not accept this Gemini key or the project is not eligible for free API access. Check the key and Free Tier status in Google AI Studio."});
      return res.status(503).json({error:"Gemini could not process that request: "+detail});
    }
    const reply=(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("").trim();
    res.json({reply:reply||"I'm here. What would you like to work on?"});
  }catch(e){
    console.error("MINA Gemini connection failed:",e.message||"");
    res.status(500).json({error:"MINA could not reach Gemini. Please try again in a moment."});
  }
});
app.get("/",(_req,res)=>res.type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#10130f"><title>MINA — Personal AI</title><style>
:root{color-scheme:dark;--bg:#10130f;--panel:#1b2119;--line:#30392b;--lime:#c7f27b;--muted:#9ca796}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 70% 0,#293523 0,transparent 45%),var(--bg);color:#f3f5ef;font:15px system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}.shell{max-width:1000px;margin:auto;padding:24px}.top{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:10px 0 22px}.brand{font-size:25px;letter-spacing:.18em;font-weight:750}.brand span{color:var(--lime)}.status{font-size:12px;color:var(--muted)}.hero{padding:48px 0 26px}.eyebrow{font-size:10px;letter-spacing:.2em;color:var(--lime)}h1{font-size:clamp(34px,7vw,58px);letter-spacing:-.05em;margin:10px 0}p{color:var(--muted)}.layout{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:18px}.panel,.side{background:#171d16eF;border:1px solid var(--line);border-radius:16px}.panel{min-height:500px;display:flex;flex-direction:column}.bar{padding:16px 18px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between}.chat{padding:20px;flex:1;max-height:480px;overflow:auto}.msg{white-space:pre-wrap;line-height:1.6;padding:13px 15px;border-radius:12px;background:#222a1f;margin:0 0 14px;max-width:90%}.msg.user{margin-left:auto;background:#303e27}.who{font-size:10px;letter-spacing:.14em;color:var(--lime);margin-bottom:6px}.composer{display:flex;gap:8px;padding:14px;border-top:1px solid var(--line)}textarea{flex:1;min-width:0;resize:vertical;min-height:46px;max-height:130px;background:#0d110c;color:white;border:1px solid var(--line);border-radius:10px;padding:12px;font:inherit}button{border:1px solid var(--line);background:#273221;color:var(--lime);border-radius:10px;padding:0 15px;font-weight:650;cursor:pointer}button:disabled{opacity:.5}.side{padding:20px;height:max-content}.orb{width:90px;height:90px;margin:15px auto;border-radius:28px;background:linear-gradient(145deg,#e2ffae,#92bb53);color:#1b2512;display:grid;place-items:center;font-size:48px;font-weight:800;box-shadow:0 0 45px #c7f27b33}.side h3{text-align:center}.side p{font-size:13px;line-height:1.6}.foot{font-size:11px;color:#73806d;margin-top:20px}@media(max-width:700px){.shell{padding:14px}.layout{grid-template-columns:1fr}.side{display:none}.hero{padding:30px 0 20px}.panel{min-height:65vh}.chat{max-height:none}}
</style></head><body><main class="shell"><header class="top"><div class="brand">M<span>.</span> MINA</div><div class="status" id="status">CONNECTING</div></header><section class="hero"><div class="eyebrow">PERSONAL INTELLIGENCE</div><h1>Good to see you<span style="color:var(--lime)">.</span></h1><p>Your assistant for ideas, decisions, research, and getting things done.</p></section><section class="layout"><div class="panel"><div class="bar"><strong>MINA · ASSISTANT</strong><button id="clear" style="padding:6px 10px">New chat</button></div><div class="chat" id="chat"><div class="who">MINA</div><div class="msg">Hey. I'm here and ready. What's on your mind?</div></div><form class="composer" id="form"><button type="button" id="voice" title="Voice input">🎙</button><textarea id="input" placeholder="Message MINA…" required></textarea><button id="send">Send ↗</button></form></div><aside class="side"><div class="orb">m</div><h3>At your side.</h3><p>Talk or type. MINA can help you think, plan, create, and research with live web search.</p><p class="foot">Voice features depend on your browser. Microphone access requires HTTPS.</p></aside></section></main><script>
const $=id=>document.getElementById(id),chat=$("chat"),input=$("input");let history=[],busy=false;
function add(role,text){const d=document.createElement("div");const w=document.createElement("div");w.className="who";w.textContent=role==="user"?"YOU":"MINA";d.append(w);const b=document.createElement("div");b.className="msg"+(role==="user"?" user":"");b.textContent=text;d.append(b);chat.append(d);chat.scrollTop=chat.scrollHeight;return b}
$("form").onsubmit=async e=>{e.preventDefault();const text=input.value.trim();if(!text||busy)return;input.value="";history.push({role:"user",content:text});add("user",text);const pending=add("assistant","Opening ChatGPT so you can continue with MINA…");const prompt="Act as MINA, my friendly personal AI assistant. Be warm, intelligent, practical, and helpful. Help me with this request: "+text;window.open("https://chatgpt.com/?q="+encodeURIComponent(prompt),"_blank","noopener");return;busy=true;$("send").disabled=true;try{const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history})});const data=await r.json();if(!r.ok)throw Error(data.error||"Request failed");pending.textContent=data.reply;history.push({role:"assistant",content:data.reply});if("speechSynthesis"in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(data.reply))}}catch(err){pending.textContent=err.message;history.pop();const fallback=document.createElement("button");fallback.type="button";fallback.textContent="Continue with MINA in ChatGPT";fallback.style.cssText="display:block;margin:10px 0 16px auto;padding:10px 14px";fallback.onclick=()=>window.open("https://chatgpt.com/?q="+encodeURIComponent("Act as MINA, my friendly personal AI assistant. Help me with this request: "+text)," _blank");pending.after(fallback)}finally{busy=false;$("send").disabled=false;input.focus()}};
$("clear").onclick=()=>{history=[];chat.innerHTML="";add("assistant","Fresh start. What would you like to work on?")};
$("voice").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert("Voice input is not supported in this browser.");return}const rec=new SR();rec.lang=navigator.language||"en-US";rec.onresult=e=>{input.value=e.results[0][0].transcript;$("form").requestSubmit()};rec.start()};
$("status").textContent="CHATGPT HANDOFF";
</script></body></html>`));
const port=process.env.PORT||10000;
app.listen(port,"0.0.0.0",()=>console.log("MINA listening on "+port));

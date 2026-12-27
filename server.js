import express from "express";
const app = express();
app.use(express.json({limit:"1mb"}));
app.get("/api/status", (_req,res) => res.json({ready:true,mode:"free-cloud-ai",provider:"Google Gemini"}));
app.post("/api/chat", async (req,res) => {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(503).json({error:"MINA's free AI connection is not configured. Add GEMINI_API_KEY in Render Environment."});
    const messages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-20) : [];
    if (!messages.length) return res.status(400).json({error:"Please enter a message."});
    const system = messages.find(m => m.role === "system")?.content || "You are MINA, a warm, capable, thoughtful personal AI assistant. Be conversational, clear, practical, and kind. Be honest about uncertainty.";
    const contents = messages.filter(m => m.role !== "system").map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{text:String(m.content || "")}]
    }));
    const models = ["gemini-2.5-flash-lite","gemini-2.5-flash","gemini-2.0-flash"];
    let lastError = "The free AI service is temporarily unavailable.";
    for (const model of models) {
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent?key="+encodeURIComponent(key), {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{temperature:0.7,maxOutputTokens:1200}})
      });
      const data = await response.json().catch(()=>({}));
      if (response.ok) {
        const answer = data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
        if (answer) return res.json({reply:answer,model});
        lastError = "The AI returned an empty response.";
      } else {
        lastError = data.error?.message || ("AI service returned "+response.status);
        if (![404,429,503].includes(response.status)) break;
      }
    }
    return res.status(503).json({error:"MINA's free AI limit may have been reached or the provider is temporarily unavailable. "+lastError});
  } catch (error) {
    console.error("MINA chat error:",error);
    return res.status(500).json({error:"MINA could not reach the free AI service. Please try again shortly."});
  }
});
app.get("/", (_req,res) => res.type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#10130f"><title>MINA — Personal AI</title>
<style>
:root{color-scheme:dark;--bg:#10130f;--panel:#1b2119;--line:#30392b;--lime:#c7f27b;--muted:#9ca796}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 70% 0,#293523 0,transparent 45%),var(--bg);color:#f3f5ef;font:15px system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}.shell{max-width:1000px;margin:auto;padding:24px}.top{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:10px 0 22px}.brand{font-size:25px;letter-spacing:.18em;font-weight:750}.brand span{color:var(--lime)}.status{font-size:12px;color:var(--muted)}.hero{padding:48px 0 26px}.eyebrow{font-size:10px;letter-spacing:.2em;color:var(--lime)}h1{font-size:clamp(34px,7vw,58px);letter-spacing:-.05em;margin:10px 0}p{color:var(--muted)}.layout{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:18px}.panel,.side{background:#171d16ef;border:1px solid var(--line);border-radius:16px}.panel{min-height:500px;display:flex;flex-direction:column}.bar{padding:16px 18px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}.chat{padding:20px;flex:1;max-height:480px;overflow:auto}.msg{white-space:pre-wrap;line-height:1.6;padding:13px 15px;border-radius:12px;background:#222a1f;margin:0 0 14px;max-width:90%}.msg.user{margin-left:auto;background:#303e27}.who{font-size:10px;letter-spacing:.14em;color:var(--lime);margin-bottom:6px}.composer{display:flex;gap:8px;padding:14px;border-top:1px solid var(--line)}textarea{flex:1;min-width:0;resize:vertical;min-height:46px;max-height:130px;background:#0d110c;color:white;border:1px solid var(--line);border-radius:10px;padding:12px;font:inherit}button{border:1px solid var(--line);background:#273221;color:var(--lime);border-radius:10px;padding:0 15px;font-weight:650;cursor:pointer}button:disabled{opacity:.5}.side{padding:20px;height:max-content}.orb{width:90px;height:90px;margin:15px auto;border-radius:28px;background:linear-gradient(145deg,#e2ffae,#92bb53);color:#1b2512;display:grid;place-items:center;font-size:48px;font-weight:800;box-shadow:0 0 45px #c7f27b33}.side h3{text-align:center}.side p{font-size:13px;line-height:1.6}.foot{font-size:11px;color:#73806d;margin-top:20px}.hint{font-size:12px;color:var(--muted);padding:0 16px 12px}.tools{display:flex;gap:8px;align-items:center}.tools button{padding:7px 10px}.error{color:#ffc1a8}@media(max-width:700px){.shell{padding:14px}.layout{grid-template-columns:1fr}.side{display:none}.hero{padding:30px 0 20px}.panel{min-height:65vh}.chat{max-height:none}.composer{flex-wrap:wrap}textarea{flex-basis:100%;order:0}.composer button{min-height:42px}}
</style></head><body><main class="shell"><header class="top"><div class="brand">M<span>.</span> MINA</div><div class="status" id="status">CONNECTING TO AI…</div></header><section class="hero"><div class="eyebrow">YOUR PERSONAL AI</div><h1>Good to see you<span style="color:var(--lime)">.</span></h1><p>Talk naturally with MINA. Replies are powered by a free cloud AI service.</p></section><section class="layout"><div class="panel"><div class="bar"><strong>MINA · ASSISTANT</strong><div class="tools"><button id="voice" title="Speak to MINA">🎙 Mic</button><button id="sound" title="Toggle spoken replies">🔊 Voice on</button><button id="clear">New chat</button></div></div><div class="chat" id="chat"><div class="who">MINA</div><div class="msg">Hi! I'm MINA. We can talk right here. Turn on your microphone or type below.</div></div><form class="composer" id="form"><textarea id="input" placeholder="Message MINA…" required></textarea><button id="send">Send ↗</button></form><div class="hint" id="hint">Checking whether the local AI is running on this computer…</div></div><aside class="side"><div class="orb">m</div><h3>At your side.</h3><p>MINA listens to your voice, replies in chat, and can read her answers aloud. MINA runs in the cloud — no local AI installation needed.</p><p class="foot">MINA uses a free AI allowance. Free services have daily limits and may pause when those limits are reached.</p></aside></section></main><script>
const $=id=>document.getElementById(id),chat=$("chat"),input=$("input");
const MODEL="Gemini", ENDPOINT="/api";
let history=[],busy=false,speakReplies=true,recognition=null;
function add(role,text){const d=document.createElement("div"),w=document.createElement("div"),b=document.createElement("div");w.className="who";w.textContent=role==="user"?"YOU":"MINA";b.className="msg"+(role==="user"?" user":"");b.textContent=text;d.append(w,b);chat.append(d);chat.scrollTop=chat.scrollHeight;return b}
async function checkLocal(){try{const r=await fetch(ENDPOINT+"/status");if(!r.ok)throw Error("AI status unavailable");const d=await r.json();$("status").textContent="FREE CLOUD AI";$("status").style.color="var(--lime)";$("hint").textContent="Connected to MINA's cloud AI. No Ollama or installation required.";return true}catch(e){$("status").textContent="AI CONNECTION ISSUE";$("hint").textContent="MINA's server is waking up or temporarily unavailable. Try again in a moment.";return false}}
async function sendMessage(text){if(busy)return;busy=true;$("send").disabled=true;history.push({role:"user",content:text});add("user",text);const reply=add("assistant","Thinking…");try{const res=await fetch(ENDPOINT+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:[{role:"system",content:"You are MINA, a warm, capable, thoughtful personal AI assistant. Be conversational, clear, practical, and kind. Help with planning, learning, writing, coding, and everyday questions. Be honest about uncertainty. You are speaking directly to the user."},...history.slice(-20)]}),signal:AbortSignal.timeout(120000)});const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||("AI service returned "+res.status));const answer=data.reply||"I couldn't create a reply. Please try again.";reply.textContent=answer;history.push({role:"assistant",content:answer});if(speakReplies&&"speechSynthesis"in window){speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(answer);utterance.rate=1;speechSynthesis.speak(utterance)}}catch(e){reply.textContent="MINA is temporarily unable to answer: "+e.message;reply.classList.add("error")}finally{busy=false;$("send").disabled=false;await checkLocal()}}
$("form").onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;input.value="";sendMessage(text)};
$("clear").onclick=()=>{history=[];chat.innerHTML="";add("assistant","Fresh start. What would you like to talk about?")};
$("sound").onclick=()=>{speakReplies=!speakReplies;$("sound").textContent=speakReplies?"🔊 Voice on":"🔇 Voice off";if(!speakReplies&&"speechSynthesis"in window)speechSynthesis.cancel()};
$("voice").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){add("assistant","Voice input isn't supported by this browser. Please try Chrome or Edge.");return}if(recognition){recognition.stop();recognition=null;$("voice").textContent="🎙 Mic";return}recognition=new SR();recognition.lang=navigator.language||"en-US";recognition.interimResults=false;recognition.onstart=()=>{$("voice").textContent="⏹ Stop";$("hint").textContent="Listening… speak now."};recognition.onresult=e=>{input.value=e.results[0][0].transcript;$("form").requestSubmit()};recognition.onerror=e=>{$("hint").textContent="Microphone issue: "+e.error+". Check browser microphone permission."};recognition.onend=()=>{$("voice").textContent="🎙 Mic";recognition=null;checkLocal()};recognition.start()};
checkLocal();setInterval(checkLocal,15000);
</script></body></html>`));
const port=process.env.PORT||10000;
app.listen(port,"0.0.0.0",()=>console.log("MINA web interface listening on "+port));

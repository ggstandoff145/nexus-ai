 "use client";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Plus, Search, Paperclip, Send, Image as ImageIcon, PanelLeftClose, PanelLeft, MessageSquare, Sparkles, Trash2, X, Menu, Bot, User, Loader2, Download } from "lucide-react";

type Msg = {role:"user"|"assistant"; content:string; image?:string};
type Chat = {id:string; title:string; messages:Msg[]; updated:number};
const starter = ():Chat => ({id:crypto.randomUUID(),title:"Новый чат",messages:[],updated:Date.now()});
export default function Home() {
  const [chats,setChats] = useState<Chat[]>([]);
  const [active,setActive] = useState("");
  const [input,setInput] = useState("");
  const [busy,setBusy] = useState(false);
  const [sidebar,setSidebar] = useState(true);
  const [mode,setMode] = useState<"chat"|"image">("chat");
  const [filesText,setFilesText] = useState("");
  const [fileNames,setFileNames] = useState<string[]>([]);
  const [search,setSearch] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const current = chats.find(c=>c.id===active);
  const messages = current?.messages || [];

  useEffect(()=>{
    try {
      const saved = localStorage.getItem("nexus-chats");
      if(saved){const parsed=JSON.parse(saved) as Chat[]; if(parsed.length){setChats(parsed);setActive(parsed[0].id);return;}}
    } catch {}
    const c=starter(); setChats([c]); setActive(c.id);
  },[]);
  useEffect(()=>{if(chats.length) localStorage.setItem("nexus-chats",JSON.stringify(chats));},[chats]);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[messages.length,busy]);
  function updateMessages(next:Msg[]) {
    setChats(old=>old.map(c=>c.id===active?{...c,messages:next, title:c.messages.length?c.title:(next.find(m=>m.role==="user")?.content.slice(0, thirty) || "Новый чат"),updated:Date.now()}:c));
  }
  const thirty= thirtyConst();
  async function send() {
    const text=input.trim(); if(!text||busy||!current)return;
    const next=[...messages,{role:"user" as const,content:text}];
    updateMessages(next); setInput(""); setBusy(true);
    try {
      const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next,filesText})});
      const data=await r.json(); if(!r.ok) throw new Error(data.error||"Ошибка сервера");
      updateMessages([...next,{role:"assistant",content:data.reply}]);
    } catch(e){updateMessages([...next,{role:"assistant",content:"⚠️ "+(e as Error).message}]);}
    finally{setBusy(false);setFilesText("");setFileNames([]);}
  }
  async function makeImage(){
    const prompt=input.trim(); if(!prompt||busy||!current)return;
    const next=[...messages,{role:"user" as const,content:"Создай изображение: "+prompt}];
    updateMessages(next);setInput("");setBusy(true);
    try {
      const r=await fetch("/api/image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
      const data=await r.json(); if(!r.ok)throw new Error(data.error||"Ошибка генерации");
      updateMessages([...next,{role:"assistant",content:"Готово! Вот твоё изображение.",image:data.url}]);
    }catch(e){updateMessages([...next,{role:"assistant",content:"⚠️ "+(e as Error).message}]);}
    finally{setBusy(false);}
  }
  async function attach(list:FileList|null){
    if(!list)return;
    const names:string[]=[]; const chunks:string[]=[];
    for(const f of Array.from(list)){
      names.push(f.name);
      if(f.type==="text/plain"||f.name.endsWith(".md")||f.name.endsWith(".txt")) chunks.push(await f.text());
      else if(f.type==="application/pdf"){
        chunks.push(`[${f.name}: PDF выбран. Для извлечения текста PDF настрой серверный парсер.]`);
      } else if(f.type.startsWith("image/")) chunks.push(`[Изображение ${f.name} прикреплено; в этой версии содержимое изображения не передаётся модели.]`);
      else chunks.push(`[Файл ${f.name} прикреплён, но формат не поддерживает извлечение текста.]`);
    }
    setFileNames(old=>[...old,...names]);setFilesText(old=>[old,...chunks].join("\n\n").slice(0,50000));
  }
  function newChat(){const c=starter();setChats(old=>[c,...old]);setActive(c.id);setMode("chat");}
  function removeChat(id:string){const rest=chats.filter(c=>c.id!==id);if(!rest.length){const c=starter();setChats([c]);setActive(c.id);}else{setChats(rest);if(active===id)setActive(rest[0].id);}}
  const shown=chats.filter(c=>c.title.toLowerCase().includes(search.toLowerCase()));
  return <main className="shell">
    {sidebar&&<aside className="sidebar">
      <div className="brand"><div className="brandMark"><Sparkles size={19}/></div><span>NEXUS <b>AI</b></span><button className="iconBtn closeSide" onClick={()=>setSidebar(false)} aria-label="Скрыть меню"><PanelLeftClose size={18}/></button></div>
      <button className="newChat" onClick={newChat}><Plus size={17}/> Новый чат</button>
      <div className="searchBox"><Search size={16}/><input placeholder="Поиск чатов" value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <div className="sideLabel">ИСТОРИЯ</div>
      <div className="chatList">{shown.sort((a,b)=>b.updated-a.updated).map(c=><div className={"chatItem "+(active===c.id?"selected":"")} key={c.id}><button onClick={()=>{setActive(c.id);setMode("chat");}}><MessageSquare size={15}/><span>{c.title}</span></button><button className="deleteBtn" onClick={()=>removeChat(c.id)} aria-label="Удалить чат"><Trash2 size={14}/></button></div>)}</div>
      <div className="sideBottom"><div className="avatar">N</div><div><b>NEXUS AI</b><small>Личное пространство</small></div><span className="onlineDot"/></div>
    </aside>}
    <section className="main">
      <header className="topbar"><button className="iconBtn" onClick={()=>setSidebar(!sidebar)}>{sidebar?<PanelLeftClose size={18}/>:<PanelLeft size={18}/>}</button><div className="topTitle">NEXUS AI <span className="status"><i/> Онлайн</span></div><div className="topRight"><span className="modelTag">GPT · API</span></div></header>
      <div className="content">
        {messages.length===0?<div className="welcome"><div className="heroIcon"><Sparkles size={27}/></div><div className="eyebrow">ВАШ ИНТЕЛЛЕКТУАЛЬНЫЙ ПОМОЩНИК</div><h1>С чего начнём?</h1><p>Задай вопрос, загрузи файл или создай изображение.</p>
          <div className="suggestions"><button onClick={()=>setInput("Объясни сложную тему простыми словами") }><span>✦</span><b>Объяснить тему</b><small>Разберёмся шаг за шагом</small></button><button onClick={()=>setInput("Помоги придумать идею для проекта") }><span>⌘</span><b>Найти идею</b><small>Мозговой штурм и варианты</small></button><button onClick={()=>{setMode("image");setInput("Футуристичный город ночью, кинематографичный свет");}}><ImageIcon size={17}/><b>Создать изображение</b><small>Преврати идею в картинку</small></button></div>
        </div>:<div className="messages">{messages.map((m,i)=><div className={"message "+m.role} key={i}><div className="msgAvatar">{m.role==="assistant"?<Sparkles size={16}/>:<User size={16}/>}</div><div className="msgBody"><div className="msgName">{m.role==="assistant"?"NEXUS":"Вы"}</div><div className="markdown"><ReactMarkdown>{m.content}</ReactMarkdown></div>{m.image&&<div className="generated"><img src={m.image} alt="Сгенерированное изображение"/><a href={m.image} target="_blank" rel="noreferrer"><Download size={15}/> Открыть изображение</a></div>}</div></div>)}{busy&&<div className="message assistant"><div className="msgAvatar"><Sparkles size={16}/></div><div className="msgBody"><div className="msgName">NEXUS</div><div className="typing"><i/><i/><i/></div></div></div>}<div ref={endRef}/></div>}
      </div>
      <div className="composerWrap"><div className="composer">
        {fileNames.length>0&&<div className="attached">{fileNames.map((n,i)=><span key={i}>📎 {n}</span>)}<button onClick={()=>{setFileNames([]);setFilesText("");}}><X size={13}/></button></div>}
        <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();mode==="image"?makeImage():send();}}} placeholder={mode==="image"?"Опиши изображение, которое хочешь создать...":"Напиши сообщение NEXUS AI..."} rows={2}/>
        <div className="composerTools"><div className="toolGroup"><button className="toolBtn" onClick={()=>fileRef.current?.click()}><Paperclip size={16}/> <span>Файл</span></button><input ref={fileRef} type="file" multiple accept=".txt,.md,.pdf,image/*" hidden onChange={e=>attach(e.target.files)}/><button className={"toolBtn "+(mode==="image"?"activeTool":"")} onClick={()=>setMode(mode==="image"?"chat":"image")}><ImageIcon size={16}/><span>Изображение</span></button></div><div className="sendGroup">{mode==="image"&&<span className="modeLabel">РЕЖИМ ИЗОБРАЖЕНИЯ</span>}<button className="sendBtn" disabled={!input.trim()||busy} onClick={mode==="image"?makeImage:send}>{busy?<Loader2 className="spin" size={17}/>:<Send size={17}/>}</button></div></div>
      </div><div className="disclaimer">NEXUS AI может ошибаться. Проверяй важную информацию.</div></div>
    </section>
  </main>;
}
function thirtyConst(){return 30;}

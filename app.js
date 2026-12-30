"use strict";
const $=s=>document.querySelector(s), v=id=>$("#"+id).value.trim();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"$"+Number(n).toFixed(2);
const hoy=()=>new Date().toLocaleDateString("en-CA",{timeZone:"America/Mexico_City"});
const clave=()=>(location.hash.match(/^#m=([0-9a-f]{32})$/)||[])[1];
let ses=JSON.parse(sessionStorage.getItem("ses")||"null"), rol=null, D=null, cart={}, nota="", mesa=1, tab="", firma="", ocupado=false, tk=null, edit={}, desde=hoy(), hasta=hoy();
const code=()=>localStorage.getItem("cod_"+clave())||"";
function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,4000)}
function setSes(s){ses=s;s?sessionStorage.setItem("ses",JSON.stringify(s)):sessionStorage.removeItem("ses")}
async function http(url,body,token){
 const h={apikey:SUPABASE_KEY,"Content-Type":"application/json"};if(token)h.Authorization="Bearer "+token;
 const r=await fetch(url,{method:"POST",headers:h,body:JSON.stringify(body||{})});
 const d=await r.json().catch(()=>null);
 if(!r.ok)throw Object.assign(new Error(d?.message||d?.msg||d?.error_description||"Error "+r.status),{status:r.status});
 return d}
const auth=async(tipo,body)=>{const d=await http(SUPABASE_URL+"/auth/v1/token?grant_type="+tipo,body);setSes({a:d.access_token,r:d.refresh_token,exp:Date.now()+d.expires_in*1000})};
async function token(){if(ses&&ses.exp-Date.now()<60000)await auth("refresh_token",{refresh_token:ses.r}).catch(()=>salir());return ses?.a}
const rpc=async(fn,b)=>http(SUPABASE_URL+"/rest/v1/rpc/"+fn,b,clave()?null:await token());
async function salir(){const a=ses?.a;setSes(null);rol=D=null;tab="";if(a)http(SUPABASE_URL+"/auth/v1/logout",{},a).catch(()=>{});render()}
async function cargar(forzar){
 try{
  let d=null;
  if(clave())d=await rpc("mesa_estado",{p_clave:clave(),p_codigo:code()});
  else if(ses){
   if(!rol){rol=await rpc("mi_rol");if(!rol){toast("Usuario sin acceso");return salir()}tab={admin:"admin",mesero:"mesero",cocina:"cocina"}[rol]}
   if(tab==="admin"){if(!forzar)return;d=await rpc("admin_datos",{p_desde:desde,p_hasta:hasta})}else d=await rpc("panel")}
  const f=tab+JSON.stringify(d);
  if(!forzar&&(f===firma||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))return;
  firma=f;D=d;render()
 }catch(e){toast(e.message);if(e.status===401)salir()}}
const menu=()=>{let h="",cat="";for(const p of D.menu){if(p.categoria!==cat){cat=p.categoria;h+=`<h3>${esc(cat)}</h3>`}
 h+=`<div class="card row">${p.foto?`<img class="foto" src="${esc(p.foto)}" alt="">`:""}<span>${esc(p.nombre)}<br>${p.antes?`<s class="mut">${money(p.antes)}</s> `:""}<b>${money(p.precio)}</b></span>${p.agotado?"<b>Agotado</b>":`<span><button class="g" data-a="menos" data-id="${p.id}">−</button> ${cart[p.id]||0} <button data-a="mas" data-id="${p.id}">+</button></span>`}</div>`}
 const tot=D.menu.reduce((s,p)=>s+(cart[p.id]||0)*p.precio,0);
 return h+`<textarea id="nota" maxlength="200" placeholder="Nota para cocina (puede enviarse sola)">${esc(nota)}</textarea><div class="row"><b>Tu pedido: ${money(tot)}</b><button data-a="enviar">Enviar a cocina</button></div>`};
const ticket=t=>`<div class="card"><b>${esc(D.ajustes.nombre)}</b> · Ticket #${t.folio} · Mesa ${t.mesa}<div class="mut">${new Date(t.cerrada||t.abierta).toLocaleString("es-MX")} ${esc(t.metodo||"Cuenta abierta")}</div>${t.items.map(i=>`<div class="row"><span>${i.q}× ${esc(i.n)}</span><span>${money(i.sub)}</span></div>`).join("")}<hr><div class="row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div><div class="row"><span>IVA 16%</span><span>${money(t.iva)}</span></div><div class="row"><b>TOTAL</b><b>${money(t.total)}</b></div></div>`;
const pedido=(p,m,btns)=>`<div class="card"><div class="row"><b>#${p.id} · Mesa ${m}</b><span>${p.estado}</span></div>${p.items.map(i=>`<div>${i.q}× ${esc(i.n)}</div>`).join("")}${p.nota?`<div><b>Nota:</b> ${esc(p.nota)}</div>`:""}${btns.map(e=>`<button data-a="estado" data-id="${p.id}" data-e="${e}">${e}</button> `).join("")}</div>`;
const cab=()=>(D.ajustes.logo_url?`<img class="logo" src="${esc(D.ajustes.logo_url)}" alt="">`:"")+`<h1>${esc(D.ajustes.nombre)}</h1>`;
function cliente(){
 let h=cab()+`<h2>Mesa ${D.mesa}</h2>`;
 if(D.estado==="cerrada")return h+ticket(D.ticket)+`<button data-a="imprimir">Imprimir</button> <button class="g" data-a="nuevo">Nuevo pedido</button>`;
 h+=`<button class="g" data-a="llamar" ${D.llamada?"disabled":""}>${D.llamada?"Mesero avisado":"Llamar al mesero"}</button>`;
 if(D.estado==="bloqueada")return h+`<div class="card">Esta mesa ya tiene cuenta. Escribe el código que tiene quien hizo el primer pedido.<input id="cod" class="full" maxlength="8"><button data-a="unir">Unirme</button></div>`;
 if(D.estado==="abierta")h+=`<p>Código para tus acompañantes: <b>${esc(D.codigo)}</b></p>`+D.ticket.pedidos.map(p=>pedido(p,D.mesa,[])).join("")+ticket(D.ticket);
 return h+menu()}
function personal(){
 const tabs=rol==="admin"?["admin","mesero","cocina"]:[rol];
 let h=cab()+`<nav class="row">${tabs.map(t=>`<button class="${t===tab?"":"g"}" data-a="tab" data-t="${t}">${t}</button>`).join("")}<button class="g" data-a="salir">Salir</button></nav>`;
 if(tab==="admin")return h+admin();
 const ps=D.cuentas.flatMap(c=>c.pedidos.map(p=>[p,c.mesa]));
 if(tab==="cocina")return h+["Nuevo","Preparando","Listo"].map(e=>`<h2>${e}</h2>`+ps.filter(x=>x[0].estado===e).map(([p,m])=>pedido(p,m,{Nuevo:["Preparando"],Preparando:["Listo"],Listo:[]}[e])).join("")).join("")+"<h2>Disponibilidad</h2>"+D.menu.map(p=>`<div class="row card">${esc(p.nombre)}<button class="${p.agotado?"":"g"}" data-a="agotado" data-id="${p.id}" data-e="${!p.agotado}">${p.agotado?"Reactivar":"Marcar agotado"}</button></div>`).join("");
 h+=D.mesas.filter(m=>m.llamada).map(m=>`<div class="card alerta row"><b>Mesa ${m.numero} llama</b><button data-a="atender" data-m="${m.numero}">Voy</button></div>`).join("");
 if(tk)h+=ticket(tk)+`<button data-a="imprimir">Imprimir</button> <button class="g" data-a="ocultar">Ocultar</button>`;
 h+=D.cuentas.map(c=>`<div class="card"><h3>Mesa ${c.mesa} · ${money(c.total)} · código ${esc(c.codigo)}</h3>${c.pedidos.map(p=>pedido(p,c.mesa,p.estado==="Listo"?["Entregado"]:p.estado==="Nuevo"?["Cancelado"]:[])).join("")}<select id="mp${c.mesa}"><option>efectivo</option><option>tarjeta</option><option>transferencia</option></select> <button data-a="cerrar" data-m="${c.mesa}">Cerrar cuenta</button></div>`).join("");
 return h+`<h2>Tomar pedido</h2>Mesa <select id="mesa">${D.mesas.map(m=>`<option ${m.numero==mesa?"selected":""}>${m.numero}</option>`).join("")}</select>`+menu()}
const inp=(id,ph,val="",type="text")=>`<input class="full" id="${id}" type="${type}" placeholder="${ph}" aria-label="${ph}" value="${esc(val)}">`;
function admin(){
 const tot=D.ventas.reduce((s,t)=>s+t.total,0);
 return `<h2>Caja</h2>${inp("desde","Desde",desde,"date")}${inp("hasta","Hasta",hasta,"date")}<button data-a="rango">Consultar</button> <button class="g" data-a="csv">Exportar a Excel (CSV)</button><p><b>${D.ventas.length} cuentas · ${money(tot)}</b> (${["efectivo","tarjeta","transferencia"].map(m=>m+" "+money(D.ventas.filter(t=>t.metodo===m).reduce((s,t)=>s+t.total,0))).join(" · ")})</p>
 <h2>${edit.id?"Editar":"Nuevo"} producto</h2>${inp("pc","Categoría",edit.categoria)}${inp("pn","Nombre",edit.nombre)}${inp("pp","Precio",edit.precio,"number")}${inp("pa","Precio normal (solo promoción)",edit.precio_normal??"","number")}${inp("ph","Vigencia (solo promoción)",edit.promo_hasta??"","date")}${inp("pf","Foto: liga https",edit.foto_url)}<button data-a="guardar">Guardar</button>
 ${D.productos.map(p=>`<div class="row card">${esc(p.nombre)} · ${money(p.precio)}<span><button class="g" data-a="editar" data-id="${p.id}">Editar</button> <button data-a="borrar" data-id="${p.id}">Quitar</button></span></div>`).join("")}
 <h2>Usuarios</h2>${inp("un","Nombre")}${inp("ue","Correo","","email")}${inp("up","Contraseña (mínimo 12)","","password")}<select id="ur"><option>mesero</option><option>cocina</option><option>admin</option></select> <button data-a="crear">Crear usuario</button>
 ${D.usuarios.map(u=>`<div class="row card">${esc(u.nombre)} · ${u.rol} ${u.activo?"":"(bloqueado)"}<button class="g" data-a="bloquear" data-id="${u.id}">${u.activo?"Bloquear":"Activar"}</button></div>`).join("")}
 <h2>Restaurante</h2>${inp("an","Nombre",D.ajustes.nombre)}${inp("al","Logo: liga https",D.ajustes.logo_url)}<button data-a="ajustes">Guardar</button>
 <h2>Mesas y QR</h2>${inp("nm","Número de mesa nueva","","number")}<button data-a="nuevamesa">Agregar mesa</button> <button class="g" data-a="imprimir">Imprimir QR</button>
 ${D.mesas.map(m=>`<div class="card"><b>Mesa ${m.numero}</b><div class="qr" data-url="${location.origin+location.pathname}#m=${m.clave}"></div><button class="g" data-a="rotar" data-m="${m.numero}">Cambiar QR</button></div>`).join("")}`}
function render(){
 const y=scrollY;
 $("#app").innerHTML=clave()?(D?cliente():"Cargando…"):!ses?`<h1>Acceso del personal</h1><p class="mut">Comensales: escaneen el QR de su mesa.</p>${inp("em","Correo","","email")}${inp("pw","Contraseña","","password")}<button data-a="entrar">Entrar</button>`:D?personal():"Cargando…";
 document.querySelectorAll(".qr").forEach(e=>new QRCode(e,{text:e.dataset.url,width:160,height:160}));scrollTo(0,y)}
function csv(){
 const c=x=>{let s=String(x??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const rows=[["Folio","Mesa","Cerrada","Pago","Subtotal","IVA","Total"],...D.ventas.map(t=>[t.folio,t.mesa,new Date(t.cerrada).toLocaleString("es-MX"),t.metodo,t.subtotal,t.iva,t.total])];
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(c).join(",")).join("\n")],{type:"text/csv"}));a.download=`ventas_${desde}_${hasta}.csv`;a.click()}
const num=id=>v(id)===""?null:Number(v(id));
const A={
 entrar:async()=>{await auth("password",{email:v("em"),password:$("#pw").value})},
 salir,
 tab:d=>{tab=d.t;D=null;cart={};nota=""},
 mas:d=>{cart[d.id]=Math.min(20,(cart[d.id]||0)+1)},menos:d=>{cart[d.id]=Math.max(0,(cart[d.id]||0)-1)},
 enviar:async()=>{const items=Object.entries(cart).filter(x=>x[1]).map(([id,q])=>({id:Number(id),q}));
  if(clave())localStorage.setItem("cod_"+clave(),await rpc("mesa_pedir",{p_clave:clave(),p_codigo:code(),p_items:items,p_nota:nota}));
  else await rpc("pedir_personal",{p_mesa:Number(mesa),p_items:items,p_nota:nota});
  cart={};nota="";toast("Pedido enviado")},
 unir:async()=>{const c=v("cod").toUpperCase();localStorage.setItem("cod_"+clave(),c)},
 nuevo:()=>localStorage.removeItem("cod_"+clave()),
 llamar:()=>rpc("mesa_llamar",{p_clave:clave()}),
 atender:d=>rpc("atender",{p_mesa:+d.m}),
 estado:d=>rpc("cambiar_estado",{p_id:+d.id,p_estado:d.e}),
 agotado:d=>rpc("marcar_agotado",{p_id:+d.id,p_val:d.e==="true"}),
 cerrar:async d=>{if(!window.confirm("¿Cerrar la cuenta de la mesa "+d.m+"?"))return;tk=await rpc("cerrar_cuenta",{p_mesa:+d.m,p_metodo:v("mp"+d.m)})},
 ocultar:()=>{tk=null},imprimir:()=>window.print(),
 rango:()=>{desde=v("desde");hasta=v("hasta")},csv,
 editar:d=>{edit=D.productos.find(p=>p.id==d.id)},
 guardar:async()=>{await rpc("admin_producto",{p:{id:edit.id,categoria:v("pc"),nombre:v("pn"),precio:num("pp"),precio_normal:num("pa"),promo_hasta:v("ph")||null,foto_url:v("pf")}});edit={}},
 borrar:async d=>{if(window.confirm("¿Quitar producto?"))await rpc("admin_producto",{p:{...D.productos.find(p=>p.id==d.id),activo:false}})},
 crear:async()=>{const r=await fetch("/api/usuarios",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await token()},body:JSON.stringify({nombre:v("un"),email:v("ue"),password:$("#up").value,rol:v("ur")})});
  if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||"No se pudo crear");toast("Usuario creado")},
 bloquear:d=>{const u=D.usuarios.find(u=>u.id===d.id);return rpc("admin_usuario",{p_id:u.id,p_rol:u.rol,p_activo:!u.activo})},
 ajustes:()=>rpc("admin_ajustes",{p_nombre:v("an"),p_logo:v("al")}),
 nuevamesa:async()=>{const n=num("nm");if(D.mesas.some(m=>m.numero===n))throw new Error("Esa mesa ya existe");await rpc("admin_mesa",{p_numero:n})},
 rotar:async d=>{if(window.confirm("El QR impreso dejará de funcionar. ¿Continuar?"))await rpc("admin_mesa",{p_numero:+d.m})}
};
addEventListener("click",async e=>{const b=e.target.closest("[data-a]");if(!b||ocupado)return;ocupado=true;
 try{await A[b.dataset.a](b.dataset);
  if(["mas","menos","editar"].includes(b.dataset.a))render();else if(!["csv","imprimir"].includes(b.dataset.a)){b.blur();await cargar(true);if(!ses)render()}
 }catch(x){toast(/invalid login/i.test(x.message)?"Correo o contraseña incorrectos":x.message)}ocupado=false});
addEventListener("input",e=>{if(e.target.id==="nota")nota=e.target.value;if(e.target.id==="mesa"){mesa=e.target.value;e.target.blur()}});
addEventListener("hashchange",()=>location.reload());
render();cargar(true);setInterval(()=>{if(!document.hidden&&!ocupado)cargar()},4000);

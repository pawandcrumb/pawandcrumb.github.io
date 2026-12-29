const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => "$" + Number(n).toFixed(2);

// Shown only until the Google script is connected
const STARTER = {products:[
 {id:"p1",name:"Peanut Butter Pumpkin Biscuits",pet:"dog",price:8.5,size:"200 g bag",description:"",image:""},
 {id:"p2",name:"Beef Liver Crunchies",pet:"dog",price:10,size:"120 g bag",description:"",image:""},
 {id:"p3",name:"Salmon Crisps",pet:"cat",price:7,size:"80 g jar",description:"",image:""},
 {id:"p4",name:"Tuna & Catnip Nibbles",pet:"cat",price:6.5,size:"80 g jar",description:"",image:""}],
 settings:{about:"Paw & Crumb makes small-batch treats for dogs and cats.\n\nA little goodness in every bite.",phone:"",instagram:"",delivery:"We confirm the delivery fee with you before sending your order."}};

async function api(body){
  const res = body
    ? await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(body)})
    : await fetch(API_URL+"?t="+Date.now());
  const data = await res.json();
  if(data.error) throw new Error(data.error);
  return data;
}
let catalogPromise;
const catalog = () => catalogPromise ||= API_URL ? api() : Promise.resolve(STARTER);

const cart = {
  get(){ try{ return JSON.parse(localStorage.getItem("cart")) || window._cart || {} }catch(e){ return window._cart || {} } },
  set(c){ window._cart=c; try{ localStorage.setItem("cart",JSON.stringify(c)) }catch(e){} badge() },
  add(id){ const c=this.get(); c[id]=Math.min((c[id]||0)+1,50); this.set(c) }
};
function badge(){ const n=Object.values(cart.get()).reduce((a,b)=>a+b,0); const el=$("#count"); if(el) el.textContent=n }

function layout(page){
  const link=(h,t)=>`<a href="${h}" class="${page===h?"on":""}">${t}</a>`;
  document.body.insertAdjacentHTML("afterbegin",`<div class="bar">Small-batch treats · Cash on delivery or Whish Money</div>
  <header><a class="brand" href="index.html"><img src="logo.png" alt="Paw and Crumb logo"><span><b>Paw &amp; Crumb</b><small>Treats for dogs &amp; cats</small></span></a>
  <nav>${link("dogs.html","Dog Treats")}${link("cats.html","Cat Treats")}${link("about.html","Our Story")}<a href="order.html" class="${page==="order.html"?"on":""}">Cart (<span id="count">0</span>)</a></nav></header>`);
  document.body.insertAdjacentHTML("beforeend",`<footer><img src="logo.png" alt=""><br><b>Paw &amp; Crumb</b><br>A little goodness in every bite.<div id="contact"></div><a href="privacy.html">Privacy Policy</a></footer>`);
  badge();
  catalog().then(d=>{
    const s=d.settings, parts=[];
    if(s.phone) parts.push(esc(s.phone));
    if(s.instagram) parts.push("Instagram: "+esc(s.instagram));
    parts.push('<a href="mailto:pawandcrumb.treats@gmail.com">pawandcrumb.treats@gmail.com</a>');
    $("#contact").innerHTML=parts.join(" · ");
  }).catch(()=>{});
}
const fail = el => { el.innerHTML='<div class="msg">We could not load the shop. Please refresh the page.</div>' };

function showProducts(pet){
  const el=$("#products"); el.innerHTML="<p>Loading treats…</p>";
  catalog().then(d=>{
    const list=d.products.filter(p=>!pet||p.pet===pet).slice(0,pet?999:4);
    el.innerHTML=list.length?list.map(p=>`<article class="card"><div class="pic">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}">`:'<img class="ph" src="logo.png" alt="">'}</div>
      <div class="body"><h3>${esc(p.name)}</h3><p>${esc(p.size)}</p><p>${esc(p.description)}</p>
      <div class="row" style="margin-top:auto"><span class="price">${money(p.price)}</span>${p.soldout===true?"<button disabled>Sold out</button>":`<button data-id="${esc(p.id)}">Add to cart</button>`}</div></div></article>`).join(""):"<p>New treats are coming soon.</p>";
    el.onclick=e=>{const b=e.target.closest("button[data-id]"); if(!b)return; cart.add(b.dataset.id); b.textContent="Added ✓"; setTimeout(()=>b.textContent="Add to cart",1200)};
  }).catch(()=>fail(el));
}

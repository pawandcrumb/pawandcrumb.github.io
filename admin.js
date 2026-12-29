layout("admin.html");
let password="", data, image="";
const say = t => { $("#msg").innerHTML = t ? `<div class="msg">${esc(t)}</div>` : "" };
const call = (action, extra={}) => api({action, password, ...extra});

async function load(){
  data = await call("adminData");
  $("#login").hidden=true; $("#admin").hidden=false;
  $("#orders").innerHTML = data.orders.length ? data.orders.map(o=>`<div class="panel"><div class="row"><h3>${esc(o.id)} · ${money(o.total)}</h3>
    <select data-order="${esc(o.id)}" style="width:auto" aria-label="Order status">${["New","Confirmed","Delivered","Cancelled"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></div>
    <p>${esc(o.date)}<br><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${o.email?`<a href="mailto:${esc(o.email)}">${esc(o.email)}</a><br>`:""}${esc(o.address)}</p>
    <p style="white-space:pre-line">${esc(o.items)}</p><p>${o.delivery?"Delivery: "+money(o.delivery)+"<br>":""}${esc(o.payment)}${o.notes?"<br>Notes: "+esc(o.notes):""}</p></div>`).join("") : '<div class="panel">No orders yet.</div>';
  $("#list").innerHTML = data.products.map(p=>`<div class="line"><span><b>${esc(p.name)}</b><br><small>${p.pet==="dog"?"Dogs":"Cats"} · ${money(p.price)}${p.active?"":" · hidden"}</small><label style="margin:6px 0 0"><input type="checkbox" data-sold="${esc(p.id)}" style="width:auto" ${p.soldout===true?"checked":""}> Sold out</label></span>
    <span><button class="alt small" data-edit="${esc(p.id)}">Edit</button> <button class="alt small" data-del="${esc(p.id)}">Delete</button></span></div>`).join("") || "No treats yet.";
  for(const [k,v] of Object.entries(data.settings)) if($("#info").elements[k]) $("#info").elements[k].value=v;
}
async function run(fn, done){
  say("Please wait…");
  try{ await fn(); say(done||"") }catch(e){ say(e.message) }
}
$("#login").onsubmit=e=>{e.preventDefault();
  if(!API_URL) return say("The Google script is not connected yet. Paste its link into config.js, then upload the folder again.");
  password=$("#pw").value; run(load)};
$("#out").onclick=()=>location.reload();
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{for(const id of ["orders","treats","info"]) $("#"+id).hidden=id!==b.dataset.tab; say("")});
$("#orders").onchange=e=>{const id=e.target.dataset.order; if(id) run(()=>call("setStatus",{id,status:e.target.value}),"Order updated.")};

const form=$("#treat");
function preview(){ const p=$("#preview"); p.src=image||"logo.png"; p.className=image?"":"ph" }
function reset(){ form.reset(); form.elements.id.value=""; image=""; preview(); $("#formTitle").textContent="Add a treat" }
$("#clear").onclick=reset;

// Shrinks the photo so it fits in one spreadsheet cell
function shrink(file){
  return new Promise((ok,no)=>{
    const img=new Image();
    img.onload=()=>{
      let side=800, q=0.82, out;
      do{
        const s=Math.min(1,side/Math.max(img.width,img.height)), c=document.createElement("canvas");
        c.width=Math.round(img.width*s); c.height=Math.round(img.height*s);
        const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
        out=c.toDataURL("image/jpeg",q);
        if(q>0.55) q-=0.09; else side=Math.round(side*0.85);
      }while(out.length>48000);
      URL.revokeObjectURL(img.src); ok(out);
    };
    img.onerror=()=>no(new Error("That picture could not be opened. Use a JPG or PNG."));
    img.src=URL.createObjectURL(file);
  });
}
$("#file").onchange=e=>{const f=e.target.files[0]; if(f) run(async()=>{image=await shrink(f); preview()})};
form.onsubmit=e=>{e.preventDefault();
  const product={...Object.fromEntries(new FormData(form)), active:form.elements.active.checked, image};
  product.soldout=data.products.find(x=>x.id===product.id)?.soldout===true;
  run(async()=>{await call("saveProduct",{product}); reset(); await load()},"Saved. The shop is updated.")};
$("#list").onclick=e=>{
  const edit=e.target.dataset.edit, del=e.target.dataset.del;
  if(edit){ const p=data.products.find(x=>x.id===edit);
    for(const k of ["id","name","pet","price","size","description"]) form.elements[k].value=p[k];
    form.elements.active.checked=p.active; image=p.image; $("#file").value=""; preview(); $("#formTitle").textContent="Edit treat"; form.scrollIntoView() }
  if(del && confirm("Delete this treat?")) run(async()=>{await call("deleteProduct",{id:del}); reset(); await load()},"Deleted.");
};
$("#list").onchange=e=>{const id=e.target.dataset.sold; if(id) run(async()=>{await call("setSoldOut",{id,soldout:e.target.checked}); await load()},"Saved. The shop is updated.")};
$("#info").onsubmit=e=>{e.preventDefault(); const settings=Object.fromEntries(new FormData(e.target)); run(()=>call("saveSettings",{settings}),"Saved.")};

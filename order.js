layout("order.html");
let data;
function draw(){
  const c=cart.get(), s=data.settings;
  const gone=data.products.filter(p=>c[p.id]&&p.soldout===true);
  if(gone.length){ gone.forEach(p=>delete c[p.id]); cart.set(c); $("#error").innerHTML=`<div class="msg">Sold out and removed from your cart: ${esc(gone.map(p=>p.name).join(", "))}</div>` }
  const rows=data.products.filter(p=>c[p.id]);
  let total=0;
  const sub=Math.round(rows.reduce((t,p)=>t+p.price*c[p.id],0)*100)/100;
  const fee=Number(s.deliveryFee)>0?Number(s.deliveryFee):0, above=Number(s.freeAbove)>0?Number(s.freeAbove):0;
  const charge=above&&sub>above?0:fee;
  $("#delivery").textContent=fee?(above?`Free delivery for orders above ${money(above)}.`:""):s.delivery;
  $("#items").innerHTML=rows.length?rows.map(p=>{total+=p.price*c[p.id];return `<div class="line"><span>${esc(p.name)}<br><small>${money(p.price)}</small></span>
    <span><button type="button" class="alt small" data-id="${esc(p.id)}" data-d="-1" aria-label="One less">−</button> <b>${c[p.id]}</b> <button type="button" class="alt small" data-id="${esc(p.id)}" data-d="1" aria-label="One more">+</button></span></div>`}).join("")
    +(fee?`<div class="line"><span>Delivery</span><span>${charge?money(charge):"Free"}</span></div>`:"")
    +`<div class="line"><b>Total</b><span class="price">${money(total+charge)}</span></div>`:'<p>Your cart is empty. <a href="dogs.html">Dog treats</a> · <a href="cats.html">Cat treats</a></p>';
  $("#send").disabled=!rows.length;
  whishNote();
}
function whishNote(){ const n=data&&data.settings.whish, el=$("#whish");
  el.hidden=!(n&&$("#form").elements.payment.value==="Whish Money"); el.textContent=n?`Send the total by Whish Money to ${n}.`:"" }
$("#form").elements.payment.onchange=whishNote;
catalog().then(d=>{data=d;draw()}).catch(()=>fail($("#items")));
$("#items").onclick=e=>{const b=e.target.closest("button[data-id]"); if(!b)return; const c=cart.get(), id=b.dataset.id;
  c[id]=Math.min((c[id]||0)+Number(b.dataset.d),50); if(c[id]<=0) delete c[id]; cart.set(c); draw()};
$("#form").onsubmit=async e=>{
  e.preventDefault();
  const err=$("#error"), btn=$("#send"); err.innerHTML="";
  if(!API_URL){err.innerHTML='<div class="msg">Online ordering is not switched on yet. Please email us your order.</div>';return}
  const f=Object.fromEntries(new FormData(e.target));
  const c=cart.get(), items=data.products.filter(p=>c[p.id]).map(p=>({id:p.id,qty:c[p.id]}));
  btn.disabled=true; btn.textContent="Sending…";
  try{
    const r=await api({action:"order",...f,items});
    cart.set({}); $("#shop").hidden=true;
    $("#done").innerHTML=`<div class="panel center"><h2>Thank you!</h2><p>Your order (${money(r.total)}) has arrived. We will contact you to confirm delivery.</p>${r.whish?`<p>Please send <b>${money(r.total)}</b> by Whish Money to <b>${esc(r.whish)}</b>.</p>`:""}</div>`;
  }catch(x){err.innerHTML=`<div class="msg">${esc(x.message)} Your order was not confirmed. Please try again.</div>`; btn.disabled=false; btn.textContent="Place order"}
};

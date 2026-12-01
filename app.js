/* SmartCart - vanilla JS single-page app. State is kept in localStorage. */
const $=s=>document.querySelector(s);
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const money=n=>'₹'+n.toLocaleString('en-IN');
let products=load('products',DEFAULT_PRODUCTS),cart=load('cart',{}),wish=load('wish',[]),
    orders=load('orders',[]),user=load('user',null),coupon=load('coupon',false);
let f={q:'',cat:'All',max:100000,sort:'rel'};
const find=id=>products.find(p=>p.id==id);

function toast(m){const t=$('#toast');t.textContent=m;t.className='show';setTimeout(()=>t.className='',1800)}
function badges(){$('#cc').textContent=Object.values(cart).reduce((a,b)=>a+b,0);$('#wc').textContent=wish.length}

let nav=true;
const hue=c=>[...c].reduce((a,x)=>a+x.charCodeAt(0),0)*7%360;
function play(el){el.classList.remove('anim');void el.offsetWidth;el.classList.add('anim');setTimeout(()=>el.classList.remove('anim'),1500)}
function bump(){const b=$('#cc');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}
/* ---------- cart / wishlist actions ---------- */
function add(id,q=1){const p=find(id);if(!p||p.stock<1)return toast('Out of stock');
  cart[id]=Math.min((cart[id]||0)+q,p.stock);save('cart',cart);badges();bump();toast('Added to cart')}
function setQty(id,d){const p=find(id);const n=(cart[id]||0)+d;
  if(n<1)delete cart[id];else cart[id]=Math.min(n,p.stock);save('cart',cart);route()}
function rm(id){delete cart[id];save('cart',cart);route()}
function tw(id){wish=wish.includes(id)?wish.filter(x=>x!=id):[...wish,id];save('wish',wish);route()}
function applyCoupon(){const c=$('#cp').value.trim().toUpperCase();
  if(c=='SMART10'){coupon=true;save('coupon',true);toast('10% discount applied')}else toast('Invalid coupon');route()}
function totals(){let sub=0;for(const id in cart){const p=find(id);if(p)sub+=p.price*cart[id]}
  const disc=coupon?Math.round(sub*.1):0,ship=(!sub||sub-disc>=999)?0:49,tax=Math.round((sub-disc)*.18);
  return{sub,disc,ship,tax,total:sub-disc+ship+tax}}

/* ---------- views ---------- */
function card(p,i){return`<div class="card" style="--i:${i||0}"><button class="heart" onclick="tw(${p.id})">${wish.includes(p.id)?'♥':'♡'}</button>
<a href="#/product/${p.id}"><div class="img" style="--h:${hue(p.cat)}">${p.img}</div><div class="cat">${p.cat}</div><h3>${p.name}</h3></a>
<div class="meta">★ ${p.rating} · ${p.stock>0?(p.stock<10?'Only '+p.stock+' left':'In stock'):'Out of stock'}</div><div class="price">${money(p.price)}</div>
<button class="btn" ${p.stock<1?'disabled':''} onclick="add(${p.id})">Add to cart</button></div>`}

function home(){
  const cats=['All',...new Set(products.map(p=>p.cat))];
  $('#app').innerHTML=`<section class="hero"><h1>Smart shopping, made simple</h1>
  <p>Free shipping above ₹999 · Use code <b>SMART10</b> for 10% off</p></section>
  <div class="perks"><div><span>🚚</span><b>Free delivery</b><small>On orders above ₹999</small></div><div><span>🔒</span><b>Secure checkout</b><small>Safe and easy payments</small></div><div><span>↩️</span><b>Easy returns</b><small>7-day return policy</small></div></div>
  <div class="filters"><div>${cats.map(c=>`<button class="chip ${c==f.cat?'on':''}" onclick="f.cat='${c}';home();play($('#grid'))">${c}</button>`).join('')}</div>
  <label>Max price: <b id="mv">${money(f.max)}</b> <input type="range" min="500" max="100000" step="500" value="${f.max}"
   oninput="f.max=+this.value;$('#mv').textContent=money(f.max);grid()"></label>
  <select onchange="f.sort=this.value;grid();play($('#grid'))">${[['rel','Sort: Relevance'],['lo','Price: Low to High'],['hi','Price: High to Low'],['rt','Top Rated']]
   .map(o=>`<option value="${o[0]}" ${f.sort==o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>
  <div id="grid" class="grid"></div>`;grid()}

function grid(){
  let l=products.filter(p=>(f.cat=='All'||p.cat==f.cat)&&p.price<=f.max&&(p.name+p.cat+p.desc).toLowerCase().includes(f.q.toLowerCase()));
  if(f.sort=='lo')l.sort((a,b)=>a.price-b.price);if(f.sort=='hi')l.sort((a,b)=>b.price-a.price);if(f.sort=='rt')l.sort((a,b)=>b.rating-a.rating);
  $('#grid').innerHTML=l.map(card).join('')||'<p>No products match your search.</p>'}

function product(id){const p=find(id);if(!p)return home();
  $('#app').innerHTML=`<p><a href="#/">← Back to shop</a></p><div class="box detail"><div class="img" style="--h:${hue(p.cat)}">${p.img}</div><div>
  <h2>${p.name}</h2><div class="meta">${p.cat} · ⭐ ${p.rating}</div><div class="price" style="font-size:1.6rem">${money(p.price)}</div>
  <p>${p.desc}</p><p>${p.stock>0?`<span class="tag">${p.stock} in stock</span>`:'<b>Out of stock</b>'}</p>
  <button class="btn" ${p.stock<1?'disabled':''} onclick="add(${p.id})">Add to cart</button>
  <button class="btn alt" onclick="tw(${p.id})">${wish.includes(p.id)?'♥ In wishlist':'♡ Add to wishlist'}</button></div></div>
  <h3>Related products</h3><div class="grid">${products.filter(x=>x.cat==p.cat&&x.id!=p.id).slice(0,4).map(card).join('')}</div>`}

function wishV(){const l=wish.map(find).filter(Boolean);
  $('#app').innerHTML=`<h2>My Wishlist</h2>${l.length?`<div class="grid">${l.map(card).join('')}</div>`:'<p>Your wishlist is empty.</p>'}`}

function cartV(){const ids=Object.keys(cart).filter(find);
  if(!ids.length){$('#app').innerHTML='<h2>Your Cart</h2><p>Cart is empty. <a href="#/"><u>Continue shopping</u></a></p>';return}
  const t=totals();
  $('#app').innerHTML=`<h2>Your Cart</h2><div class="box">${ids.map(id=>{const p=find(id);return`<div class="row">
  <span class="line"><span class="thumb" style="--h:${hue(p.cat)}">${p.img}</span><span><b>${p.name}</b><br><small>${money(p.price)}</small></span></span>
  <span class="qty"><button onclick="setQty(${id},-1)">−</button> ${cart[id]} <button onclick="setQty(${id},1)">+</button></span>
  <b>${money(p.price*cart[id])}</b><button class="btn red" onclick="rm(${id})">Remove</button></div>`}).join('')}</div>
  <div class="box sum"><div><input id="cp" placeholder="Coupon code"><button class="btn alt" onclick="applyCoupon()">Apply</button></div>
  <div><span>Subtotal</span><span>${money(t.sub)}</span></div>${t.disc?`<div><span>Discount (10%)</span><span>−${money(t.disc)}</span></div>`:''}
  <div><span>Shipping</span><span>${t.ship?money(t.ship):'FREE'}</span></div><div><span>GST (18%)</span><span>${money(t.tax)}</span></div>
  <div class="tot"><span>Total</span><span>${money(t.total)}</span></div><br><a href="#/checkout"><button class="btn" style="width:100%">Proceed to Checkout</button></a></div>`}

function checkout(){
  if(!Object.keys(cart).length)return location.hash='#/cart';
  if(!user){toast('Please sign in to checkout');return location.hash='#/account'}
  const t=totals();
  $('#app').innerHTML=`<h2>Checkout</h2><div class="box"><form class="f" onsubmit="place(event)">
  <input id="n" placeholder="Full name" value="${user.name}" required><input id="ph" placeholder="Phone (10 digits)" pattern="[0-9]{10}" required>
  <textarea id="ad" placeholder="Delivery address" required></textarea>
  <select id="pm"><option>Cash on Delivery</option><option>UPI</option><option>Credit / Debit Card</option></select>
  <b>Order total: ${money(t.total)}</b><button class="btn">Place Order</button></form></div>`}

function place(e){e.preventDefault();const t=totals();
  const items=Object.keys(cart).map(id=>{const p=find(id);p.stock-=cart[id];return{name:p.name,qty:cart[id],price:p.price}});
  orders.unshift({id:'ORD'+Date.now().toString().slice(-6),date:new Date().toLocaleDateString('en-IN'),email:user.email,items,total:t.total,
    status:'Processing',pay:$('#pm').value,addr:$('#ad').value});
  cart={};coupon=false;save('products',products);save('orders',orders);save('cart',cart);save('coupon',false);
  toast('Order placed successfully!');location.hash='#/account'}

function account(){
  if(!user){$('#app').innerHTML=`<h2>Sign in / Register</h2><div class="box"><form class="f" onsubmit="login(event)">
  <input id="un" placeholder="Name" required><input id="ue" type="email" placeholder="Email" required>
  <button class="btn">Continue</button><small>Demo login: no password needed.</small></form></div>`;return}
  const mine=orders.filter(o=>o.email==user.email);
  $('#app').innerHTML=`<h2>Hello, ${user.name} 👋</h2><div class="box"><b>${user.email}</b> <button class="btn alt" onclick="user=null;save('user',null);route()">Logout</button></div>
  <h3>My Orders</h3>${mine.length?mine.map(o=>`<div class="box"><div class="row"><b>${o.id}</b><span>${o.date}</span><span class="tag">${o.status}</span><b>${money(o.total)}</b></div>
  ${o.items.map(i=>`<div>${i.name} × ${i.qty}</div>`).join('')}<small>Paid via: ${o.pay} · Deliver to: ${o.addr}</small></div>`).join(''):'<p>No orders yet.</p>'}`}
function login(e){e.preventDefault();user={name:$('#un').value,email:$('#ue').value.toLowerCase()};save('user',user);route()}

function admin(){
  const rev=orders.reduce((a,o)=>a+o.total,0);
  $('#app').innerHTML=`<h2>Admin Panel (concept)</h2><div class="stats"><div class="box"><b>${products.length}</b><br>Products</div>
  <div class="box"><b>${orders.length}</b><br>Orders</div><div class="box"><b>${money(rev)}</b><br>Revenue</div></div>
  <div class="box"><h3>Add Product</h3><form class="f" onsubmit="addP(event)"><input id="an" placeholder="Name" required>
  <input id="ac" placeholder="Category" required><input id="ap" type="number" min="1" placeholder="Price (₹)" required>
  <input id="as" type="number" min="0" placeholder="Stock" required><input id="ai" placeholder="Emoji icon (e.g. 🎒)" value="📦">
  <input id="ad2" placeholder="Description"><button class="btn">Add Product</button></form></div>
  <div class="box"><h3>Products</h3><table><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr>
  ${products.map(p=>`<tr><td>${p.img} ${p.name}</td><td>${p.cat}</td><td>${money(p.price)}</td><td>${p.stock}</td>
  <td><button class="btn red" onclick="delP(${p.id})">Delete</button></td></tr>`).join('')}</table></div>
  <div class="box"><h3>Orders</h3>${orders.length?`<table><tr><th>ID</th><th>Customer</th><th>Total</th><th>Status</th></tr>${orders.map((o,i)=>`<tr><td>${o.id}</td><td>${o.email}</td><td>${money(o.total)}</td>
  <td><select onchange="orders[${i}].status=this.value;save('orders',orders)">${['Processing','Shipped','Delivered','Cancelled'].map(s=>`<option ${s==o.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table>`:'<p>No orders yet.</p>'}
  <br><button class="btn alt" onclick="if(confirm('Reset all demo data?')){try{localStorage.clear()}catch(e){};location.reload()}">Reset demo data</button></div>`}
function addP(e){e.preventDefault();
  products.push({id:Date.now(),name:$('#an').value,cat:$('#ac').value,price:+$('#ap').value,stock:+$('#as').value,img:$('#ai').value||'📦',rating:4,desc:$('#ad2').value});
  save('products',products);toast('Product added');route()}
function delP(id){products=products.filter(p=>p.id!=id);delete cart[id];save('products',products);save('cart',cart);route()}

/* ---------- router ---------- */
function route(){const h=location.hash.slice(2).split('/');
  ({product:()=>product(h[1]),cart:cartV,wishlist:wishV,checkout,account,admin}[h[0]]||home)();badges();if(nav){play($('#app'));nav=false}}
window.addEventListener('hashchange',()=>{scrollTo(0,0);nav=true;route()});
$('#q').addEventListener('input',e=>{f.q=e.target.value;if(location.hash.length>2&&location.hash!='#/'){location.hash='#/'}else if($('#grid')){grid();play($('#grid'))}else home()});
route();

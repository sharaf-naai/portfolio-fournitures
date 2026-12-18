import {pieces, rooms, findPiece, change, subtotal, readBag, money} from './catalog.js'

const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const bag = readBag()
const header = $('header')
const shade = () => header.classList.toggle('solid',scrollY > 10)
addEventListener('scroll',shade)
shade()

const photo = (path,alt,sizes) => {
  const room = path.startsWith('rooms')
  const src = '/images/'+path
  return `<img loading="lazy" src="${src}.webp" srcset="${src}-sm.webp ${room?560:600}w, ${src}.webp ${room?1122:1200}w" sizes="${sizes}" alt="${alt}">`
}
const roomLink = (room,content=room) => `<a href="#collection" data-room="${room}">${content}</a>`
const roomPhoto = room => photo('rooms/'+room.toLowerCase(),{
  Living:'Orme chair facing the Serein sofa at dusk',
  Dining:'Four Rive chairs around Lune under a linen pendant',
  Bedroom:'Voile bed beside the Nuit cabinet in warm window light'
}[room],'(max-width:759px) 80vw, 26vw')
const portraits = $('.portraits')
portraits.innerHTML = rooms.map(room => roomLink(room,`<div class="crop">${roomPhoto(room)}</div>
  <div class="row">${room}<span class="arrow"></span></div>`)).join('')
$('footer nav').innerHTML = rooms.map(r=>roomLink(r)).join('')+'<a href="#collection">Collection</a><button data-open="bag"><span>Bag (<span data-count></span>)</span></button>'
const [prev,next] = document.querySelectorAll('.controls button')
const syncControls = () => {
  prev.disabled = portraits.scrollLeft < 2
  next.disabled = portraits.scrollLeft + portraits.clientWidth >= portraits.scrollWidth - 2
}
portraits.onscroll = syncControls
new ResizeObserver(syncControls).observe(portraits)
const step = () => portraits.children[1].offsetLeft - portraits.children[0].offsetLeft
prev.onclick = () => portraits.scrollBy(-step(),0)
next.onclick = () => portraits.scrollBy(step(),0)

$('.filters').innerHTML = ['All',...rooms].map(r=>`<button data-filter="${r}">${r}</button>`).join('')
function filter(room) {
  for(const b of document.querySelectorAll('[data-filter]')) b.setAttribute('aria-pressed', b.dataset.filter===room)
  $('.grid').innerHTML = pieces.filter(p=>room==='All'||p.room===room).map(p=>`
    <article><a href="?piece=${p.id}">
      <div class="crop">${photo('products/'+p.id,'','(max-width:359px) 100vw,(max-width:900px) 46vw,30vw')}</div>
      <h3>${p.name}</h3></a><span>${p.material}</span><strong>${money(p.price)}</strong>
    </article>`).join('')
}
filter('All')

function panel(type,title,body) {
  dialog.className = type
  dialog.innerHTML = `<div class="row bar"><h2 id="title">${title}</h2>
    <button class="icon" aria-label="Close" data-close><svg viewBox="0 0 24 24"><path d="m4 4 16 16M20 4 4 20"/></svg></button></div>${body}`
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  ;(dialog.querySelector('input') || $('[data-close]')).focus({preventScroll:true})
}
function search() {
  panel('search','Search',`<div class="row field"><input type="search" aria-label="Search pieces" placeholder="Name, material or room"><button id="clear">Clear</button></div>
    <p role="status"></p><div id="results"></div>`)
  const input = $('input')
  input.oninput = () => {
    const term = input.value.trim().toLowerCase()
    const matches = pieces.filter(p=>[p.name,p.room,p.material].join(' ').toLowerCase().includes(term))
    $('.search p').textContent = matches.length ? matches.length+' '+(matches.length===1?'piece':'pieces') : 'No pieces found. Try “oak” or clear your search.'
    $('#results').innerHTML = matches.map(p=>`<a class="item" href="?piece=${p.id}">${photo('products/'+p.id,'','100px')}
      <div>${p.name}<small>${p.material}</small></div>${money(p.price)}</a>`).join('')
  }
  $('#clear').onclick = () => { input.value=''; input.oninput(); input.focus() }
  input.oninput()
}

function counter(p,n) {
  return `<div class="counter"><button aria-label="Decrease ${p.name} quantity" data-step="-1" ${n===1?'disabled':''}>−</button>
    <output>${n}</output><button aria-label="Increase ${p.name} quantity" data-step="1">+</button></div>`
}
let current, quantity, afterBack
function route() {
  current = findPiece(new URLSearchParams(location.search).get('piece'))
  if(!current) {
    dialog.close()
    afterBack?.()
    afterBack = null
    return
  }
  quantity = 1
  const p = current
  panel('product',p.name,`<div class="details">
    <div class="gallery">${photo('products/'+p.id,p.name+' in '+p.material,'(max-width:759px) 95vw, 52vw')}</div>
    <div><strong>${money(p.price)}</strong><p>${p.description}</p>
      <small>${p.material}</small><small>${p.size} cm (W × D × H)</small>
      <div class="purchase">${counter(p,quantity)}<button class="primary" id="add">Add to bag</button></div>
    </div>
    <div class="context">${roomPhoto(p.room)}</div></div>`)
}
function closePanel(then) {
  if(current && history.state?.fromShop) {
    afterBack = then
    history.back()
  } else {
    if(current) history.replaceState(null,'',location.pathname)
    current = null
    dialog.close()
    then?.()
  }
}
dialog.oncancel = e => {e.preventDefault();closePanel()}
dialog.onclick = e => {
  const box = dialog.getBoundingClientRect()
  if(e.target===dialog && (e.clientX<box.left || e.clientY<box.top || e.clientX>box.right || e.clientY>box.bottom)) closePanel()
}
addEventListener('popstate',route)
route()

function count() {
  const units = Object.values(bag).reduce((a,b)=>a+b,0)
  for(const el of document.querySelectorAll('[data-count]')) el.textContent = units
  $('header [data-open="bag"]').setAttribute('aria-label',`Bag (${units})`)
  return units
}
count()
function save(message) {
  $('.sr').textContent = message+' · '+count()+' in bag'
  try { localStorage.setItem('vesper', JSON.stringify(bag)) } catch { /* Keep shopping in memory. */ }
}
function showBag(stage='bag') {
  const edit = stage==='bag'
  const done = stage==='done'
  const shopping = '<a class="primary" href="#collection">Continue shopping</a>'
  const lines = pieces.filter(p=>bag[p.id]).map(p=>`
    <div class="item" data-id="${p.id}">${photo('products/'+p.id,'','100px')}
      <div>${p.name}${edit?counter(p,bag[p.id])+`<button class="remove" aria-label="Remove ${p.name}">Remove</button>`:`<small>Qty ${bag[p.id]}</small>`}</div>
      <strong>${money(p.price*bag[p.id])}</strong></div>`).join('')
  panel(stage,edit?'Your bag':done?'Demo complete':'Review your bag',lines ? `
    ${edit?'':'<p>This is a demo. No payment or shipment occurs.</p>'}
    ${lines}<div class="row total">Subtotal <strong>${money(subtotal(bag))}</strong></div>
    ${done?shopping:edit?'<button class="primary" data-open="review">Demo checkout</button>':
    '<button data-open="bag">Edit bag</button><button class="primary" id="complete">Complete demo order</button>'}`
    : '<p>Your bag is empty.</p>'+shopping)
}

document.addEventListener('click',e=>{
  const el = e.target.closest('button,a')
  if(!el || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const {open,filter:room,step} = el.dataset
  if(el.hasAttribute('data-close')) return closePanel()
  if(open==='menu') return panel('menu','Menu','<nav>'+$('header nav').innerHTML+'</nav>')
  if(open==='search') return search()
  if(open) return showBag(open)
  if(room) return filter(room)
  if(el.matches('a[href^="?piece"]')) {
    e.preventDefault()
    dialog.close()
    history.pushState({fromShop:true},'',el.href)
    return route()
  }
  if(el.hash) {
    dialog.close()
    if(el.hash==='#collection') {
      filter(el.dataset.room || 'All')
    }
    return
  }
  if(step && current) {
    quantity += Number(step)
    $('output').value = quantity
    $('[data-step="-1"]').disabled = quantity===1
  } else if(el.id==='add') {
    change(bag,current.id,quantity)
    save(current.name+' added')
    closePanel(()=>showBag())
  } else if(step || el.matches('.remove')) {
    const id = el.closest('.item').dataset.id
    const y = dialog.scrollTop
    change(bag,id,step?Number(step):-bag[id])
    save(findPiece(id).name+(bag[id]?' quantity '+bag[id]:' removed'))
    showBag()
    dialog.scrollTop = y
    const line = $(`[data-id="${id}"]`)
    if(line) (line.querySelector(`[data-step="${step}"]:enabled`) || line.querySelector('[data-step="1"]')).focus()
  } else if(el.id==='complete') {
    showBag('done')
    for(const id of Object.keys(bag)) delete bag[id]
    save('Demo complete')
  }
})

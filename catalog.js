export const pieces = [
  { id:'serein', name:'Serein Sofa', room:'Living', price:485000, size:'248 × 104 × 74', material:'Oat bouclé, smoked oak', description:'A continuous back curves around two broad cushions. A recessed oak base gives the low seat a floating profile.' },
  { id:'orme', name:'Orme Lounge Chair', room:'Living', price:165000, size:'76 × 83 × 78', material:'Smoked oak, flax linen', description:'Rounded arms meet the back posts in a flush joint. An open oak frame holds two plump linen cushions.' },
  { id:'lune', name:'Lune Dining Table', room:'Dining', price:325000, size:'152 × 152 × 75', material:'Honed ivory travertine', description:'A soft bevel finishes the circular stone top. The single pedestal leaves room for chairs on every side.' },
  { id:'rive', name:'Rive Dining Chair', room:'Dining', price:89000, size:'53 × 55 × 79', material:'Walnut, dark olive velvet', description:'A curved rail of solid walnut cradles the back above a velvet seat and four tapered legs.' },
  { id:'voile', name:'Voile Bed', room:'Bedroom', price:395000, size:'198 × 224 × 110', material:'Cocoa linen', description:'A single seam divides the gently bowed headboard. Cocoa linen continues around the low upholstered frame.' },
  { id:'nuit', name:'Nuit Bedside Table', room:'Bedroom', price:115000, size:'54 × 42 × 48', material:'Smoked walnut, aged bronze', description:'Two flush drawers follow the rounded walnut case. Small bronze pulls sit above an inset foot.' }
]
export const findPiece = id => pieces.find(p => p.id === id)
export const rooms = [...new Set(pieces.map(p => p.room))]
const usd = new Intl.NumberFormat('en-US', { style:'currency', currency:'USD', maximumFractionDigits:0 })
export const money = cents => usd.format(cents / 100)

export function change(bag, id, delta) {
  const piece = findPiece(id)
  if (!piece || !Number.isSafeInteger(delta)) return
  const quantity = (bag[id] || 0) + delta
  if (quantity <= 0) delete bag[id]
  else if (Number.isSafeInteger(quantity * piece.price * pieces.length)) bag[id] = quantity
}
export function subtotal(bag) {
  return pieces.reduce((sum, p) => sum + p.price * (bag[p.id] || 0), 0)
}
export function readBag() {
  const bag = {}
  try {
    const data = JSON.parse(localStorage.getItem('vesper'))
    for (const p of pieces) change(bag, p.id, data?.[p.id])
  } catch { /* Storage can be disabled or malformed. */ }
  return bag
}

// Keep touch targets large. Preserve the current page across purchases and rotation.
export function paginate(list,count,reset=false){
  let nav=list.nextElementSibling
  if(!nav?.classList.contains('pager')){
    nav=document.createElement('div')
    nav.className='pager'
    list.after(nav)
  }
  const items=[...list.children],pages=Math.ceil(items.length/count)
  let page=reset?0:Math.min(Number(list.dataset.page)||0,Math.max(0,pages-1))
  function render(){
    list.dataset.page=page
    items.forEach((item,i)=>item.hidden=Math.floor(i/count)!==page)
    nav.hidden=pages<2
    const make=(n,text)=>{
      const b=document.createElement('button')
      b.textContent=text;b.disabled=page+n<0||page+n>=pages
      b.onclick=()=>{page+=n;render()}
      return b
    }
    nav.replaceChildren(make(-1,'‹ Prev'),(page+1)+' / '+pages,make(1,'Next ›'))
  }
  render()
}

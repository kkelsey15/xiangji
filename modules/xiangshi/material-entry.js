(() => {
 const id=new URLSearchParams(location.search).get('material');
 if(!id || !window.CANGXIANGGE_NOTES?.[id])return;
 window.dispatchEvent(new CustomEvent('cangxiangge:ingredient-select',{detail:{id}}));
 const layer=document.querySelector('#note-layer');let opened=!layer.hidden;
 new MutationObserver(()=>{if(!layer.hidden)opened=true;else if(opened)window.close();}).observe(layer,{attributes:true,attributeFilter:['hidden']});
 document.querySelector('#folio-close').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();window.close();},true);
})();

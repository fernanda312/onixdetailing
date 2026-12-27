(function(){
  ['IMG','MEDIA'].forEach(function(v){var parts=window[v+'_PARTS'];if(parts){window[v]=window[v]||{};Object.keys(parts).forEach(function(k){window[v][k]=parts[k].join('');});}});
  function dataUriToBlob(u){var p=u.split(','),m=p[0].match(/:(.*?);/)[1],b=atob(p[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:m});}
  var origFetch=window.fetch.bind(window);
  window.fetch=function(u,o){var s=String(u&&u.url||u);var key=s.replace(/^\.?\//,'');
    if(window.MEDIA&&MEDIA[key])return Promise.resolve(new Response(dataUriToBlob(MEDIA[key])));
    return origFetch(u,o);};
  function sw(el){var s=el.getAttribute('src');if(s&&window.IMG&&IMG[s])el.src=IMG[s];
    var p=el.getAttribute&&el.getAttribute('poster');if(p&&window.IMG&&IMG[p])el.poster=IMG[p];
    if(el.tagName==='VIDEO'&&s&&window.MEDIA&&MEDIA[s])el.src=MEDIA[s];}
  function scan(){document.querySelectorAll('img[src^="img/"],video').forEach(sw);}
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',scan);scan();
})();
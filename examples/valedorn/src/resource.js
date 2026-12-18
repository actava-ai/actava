// The portable edition embeds each generated resource as a separate,
// non-executable data block. Release its source text immediately on decode.
export async function resource(path){
  if(!document.documentElement.hasAttribute('data-portable'))return fetch(path)
  const el=document.getElementById(path)
  if(!el)throw Error('The portable file is incomplete. Missing '+path)
  const data=el.textContent
  el.remove()
  let body
  if(Uint8Array.fromBase64)body=Uint8Array.fromBase64(data)
  else{
    const bytes=atob(data)
    body=new Uint8Array(bytes.length)
    for(let i=0;i<body.length;i++)body[i]=bytes.charCodeAt(i)
  }
  const type=path.endsWith('.png')?'image/png':path.endsWith('.jpg')?'image/jpeg':'application/octet-stream'
  const headers={'Content-Type':type}
  if(el.hasAttribute('data-z'))return new Response(new Response(body).body.pipeThrough(new DecompressionStream('gzip')),{headers})
  return new Response(body,{headers})
}

const form = document.querySelector('#downloadForm');
const urlInput = document.querySelector('#url');
const statusBox = document.querySelector('#status');
const results = document.querySelector('#results');
const submitBtn = document.querySelector('#submitBtn');
document.querySelector('#year').textContent = new Date().getFullYear();
function status(message, error=false){ statusBox.textContent=message; statusBox.className='status'+(error?' error':''); }
document.querySelector('#pasteBtn').addEventListener('click', async()=>{
  try { urlInput.value = await navigator.clipboard.readText(); status('Link berhasil ditempel.'); }
  catch { urlInput.focus(); status('Clipboard tidak diizinkan browser. Tempel link secara manual.', true); }
});
function addLink(label, href, filename){
  const row=document.createElement('div'); row.className='result-item';
  const text=document.createElement('span'); text.textContent=filename || label;
  const a=document.createElement('a'); a.href=href; a.target='_blank'; a.rel='noopener noreferrer'; a.textContent='UNDUH';
  row.append(text,a); results.append(row);
}
form.addEventListener('submit', async(e)=>{
  e.preventDefault(); results.replaceChildren();
  const url=urlInput.value.trim();
  submitBtn.disabled=true; submitBtn.querySelector('span').textContent='MEMPROSES...'; status('Sedang menghubungi mesin downloader...');
  try{
    const response=await fetch('/api/download',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,videoQuality:document.querySelector('#quality').value,downloadMode:document.querySelector('#mode').value})});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error || 'Permintaan gagal.');
    if(data.status==='tunnel' || data.status==='redirect'){
      addLink('File siap diunduh',data.url,data.filename || 'Media siap diunduh'); status('Berhasil! Tekan tombol UNDUH.');
    } else if(data.status==='picker' && Array.isArray(data.picker)){
      data.picker.forEach((item,i)=>addLink(item.type || `Media ${i+1}`,item.url,`${item.type || 'Media'} ${i+1}`));
      if(data.audio) addLink('Audio',data.audio,data.audioFilename || 'Audio'); status('Beberapa file tersedia. Pilih yang ingin diunduh.');
    } else if(data.status==='local-processing'){
      if(Array.isArray(data.tunnel)) data.tunnel.forEach((link,i)=>addLink('Bagian media',link,`File ${i+1} — perlu penggabungan lokal`));
      status('Sumber mengembalikan local-processing. Hasil mungkin perlu digabungkan; versi ini belum melakukan penggabungan lokal.',true);
    } else if(data.status==='error') throw new Error(data.error?.code || 'Media tidak dapat diproses.');
    else throw new Error('Format respons mesin downloader belum dikenali.');
  }catch(err){status(err.message || 'Terjadi kesalahan.',true);}
  finally{submitBtn.disabled=false;submitBtn.querySelector('span').textContent='DOWNLOAD SEKARANG';}
});

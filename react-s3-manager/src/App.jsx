import { useCallback, useEffect, useRef, useState } from 'react';
const API = '/api/aws/s3';
const extension = (name) => name.split('.').pop()?.toLowerCase() || '';
const typeFor = (name) => {
  const ext = extension(name);
  if (ext === 'pdf') return 'application/pdf';
  if (['png','jpg','jpeg','gif','webp','svg'].includes(ext)) return ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
  if (['txt','csv','log','json','md'].includes(ext)) return 'text/plain';
  return 'application/octet-stream';
};
const previewable = (name) => typeFor(name) !== 'application/octet-stream';
async function messageFor(response) {
  const text = await response.text();
  try { const data = JSON.parse(text); return data.message || data.error || text || `HTTP ${response.status}`; }
  catch { return text || `HTTP ${response.status}`; }
}
export default function App() {
  const [files,setFiles] = useState([]);
  const [selected,setSelected] = useState(null);
  const [filter,setFilter] = useState('');
  const [busy,setBusy] = useState('');
  const [notice,setNotice] = useState(null);
  const [preview,setPreview] = useState(null);
  const [loaded,setLoaded] = useState(false);
  const input = useRef(null);
  const previewUrl = useRef(null);
  const clearPreview = useCallback(() => { setPreview(null); if(previewUrl.current){ URL.revokeObjectURL(previewUrl.current); previewUrl.current=null; } },[]);
  useEffect(() => () => { if(previewUrl.current) URL.revokeObjectURL(previewUrl.current); },[]);
  const refresh = useCallback(async () => {
    setBusy('refresh');
    try {
      const res=await fetch(`${API}/files`);
      if(!res.ok) throw new Error(await messageFor(res));
      const data=await res.json();
      if(!Array.isArray(data)) throw new Error('Expected a JSON array of filenames from /files');
      setFiles(data.filter(x=>typeof x==='string'));
      setLoaded(true);
      setNotice(null);
    } catch(e) { setNotice({kind:'error',text:`Could not load files: ${e.message}`}); }
    finally {setBusy('');}
  },[]);
  useEffect(()=>{refresh();},[refresh]);
  async function upload(e) {
    e.preventDefault();
    if(!selected) {setNotice({kind:'error',text:'Choose a file first.'});return;}
    setBusy('upload'); setNotice(null);
    try {
      const data=new FormData(); data.append('file',selected);
      const res=await fetch(`${API}/upload`,{method:'POST',body:data});
      if(!res.ok) throw new Error(await messageFor(res));
      const text=await res.text();
      setSelected(null); if(input.current) input.current.value='';
      await refresh();
      setNotice({kind:'success',text:text || 'File uploaded successfully.'});
    } catch(e) {setNotice({kind:'error',text:`Upload failed: ${e.message}`});}
    finally {setBusy('');}
  }
  async function getBlob(key) {
    const res=await fetch(`${API}/download?fileName=${encodeURIComponent(key)}`);
    if(!res.ok) throw new Error(await messageFor(res));
    return await res.blob();
  }
  async function download(key) {
    setBusy(key);setNotice(null);
    try {
      const blob=await getBlob(key);
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download=key.split('/').pop() || 'download';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch(e) {setNotice({kind:'error',text:`Download failed: ${e.message}`});}
    finally {setBusy('');}
  }
  async function openPreview(key) {
    clearPreview();setBusy(key);setNotice(null);
    try {
      const blob=await getBlob(key);
      const mime=typeFor(key);
      const url=URL.createObjectURL(new Blob([blob],{type:mime}));
      previewUrl.current=url;setPreview({key,url,mime});
    } catch(e) {setNotice({kind:'error',text:`Preview failed: ${e.message}`});}
    finally {setBusy('');}
  }
  const shown=files.filter(key=>key.toLowerCase().includes(filter.toLowerCase()));
  return <main className="shell">
    <header className="top"><div className="brand"><span className="logo">☁</span><div><strong>CloudFiles</strong><small>AWS S3 file manager</small></div></div><span className="badge">Spring Boot + React</span></header>
    <section className="hero"><div><p className="eyebrow">YOUR CLOUD WORKSPACE</p><h1>Manage your files,<br/><em>simply.</em></h1><p className="muted">Upload documents, browse your S3 objects, preview supported formats, and download what you need.</p></div><div className="stat"><span>FILES IN BUCKET</span><strong>{loaded?files.length:'—'}</strong><small>Connected via Spring Boot API</small></div></section>
    <section className="panel upload"><div><h2>Upload a file</h2><p className="muted">Choose a file from your computer to store in Amazon S3.</p></div><form onSubmit={upload}><label className="picker"><input ref={input} type="file" onChange={e=>setSelected(e.target.files?.[0]||null)} /><span>＋</span><b>{selected?selected.name:'Choose a file'}</b><small>{selected?`${(selected.size/1024).toFixed(1)} KB`:'PDF, images, text, or other documents'}</small></label><button className="primary" disabled={!!busy || !selected}>{busy==='upload'?'Uploading…':'↑ Upload to S3'}</button></form></section>
    {notice&&<div role="alert" className={`notice ${notice.kind}`}>{notice.text}<button type="button" onClick={()=>setNotice(null)} aria-label="Dismiss message">×</button></div>}
    <section className="panel listing"><div className="sectionhead"><div><h2>Stored files</h2><p className="muted">Browse and manage objects in your S3 bucket</p></div><button className="secondary" onClick={refresh} disabled={!!busy}>↻ Refresh</button></div><div className="searchrow"><input aria-label="Search files" placeholder="Search by filename..." value={filter} onChange={e=>setFilter(e.target.value)}/><span>{shown.length} file{shown.length===1?'':'s'}</span></div>
    {shown.length===0?<div className="empty">{busy==='refresh'?'Loading files…':loaded?(filter?'No files match your search.':'No files found in the bucket. Upload one above!'):'No file list loaded.'}</div>:<div className="filelist">{shown.map(key=><div className="file" key={key}><div className="fileicon">{extension(key)==='pdf'?'PDF':['png','jpg','jpeg','gif','webp','svg'].includes(extension(key))?'IMG':'FILE'}</div><div className="fileinfo"><strong title={key}>{key}</strong><small>S3 object</small></div><div className="actions">{previewable(key)&&<button className="secondary" disabled={!!busy} onClick={()=>openPreview(key)}>Preview</button>}<button className="primary small" disabled={!!busy} onClick={()=>download(key)}>↓ Download</button></div></div>)}</div>}
    </section>
    <footer>API: <code>POST /upload</code> · <code>GET /files</code> · <code>GET /download?fileName=...</code></footer>
    {preview&&<div className="overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)clearPreview();}}><section className="modal" role="dialog" aria-modal="true" aria-label={`Preview ${preview.key}`}><div className="modalhead"><strong>{preview.key}</strong><button className="secondary" onClick={clearPreview}>Close ×</button></div>{preview.mime.startsWith('image/')?<img src={preview.url} alt={preview.key}/>:preview.mime==='application/pdf'?<iframe title={preview.key} src={preview.url}/>:<iframe title={preview.key} src={preview.url}/>}<div className="modalfoot"><button className="primary" onClick={()=>download(preview.key)}>↓ Download</button></div></section></div>}
  </main>;
}

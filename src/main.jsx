import React from 'react'
import {createRoot} from 'react-dom/client'
import App from './App'
import './ayvon.css'
const root=createRoot(document.getElementById('root'))
fetch('/residence.json').then(response=>{
  if(!response.ok)throw Error(response.status)
  return response.json()
}).then(data=>root.render(<App data={data}/>)).catch(()=>root.render(
  <div className="empty"><h3>Ma’lumotlarni yuklab bo‘lmadi</h3>
  <button onClick={()=>location.reload()}>Qayta yuklash</button></div>
))

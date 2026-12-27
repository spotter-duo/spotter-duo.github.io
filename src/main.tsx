import { createRoot } from 'react-dom/client'
import '@fontsource-variable/red-hat-display/wght.css'
import '@fontsource-variable/red-hat-text/wght.css'
import './app.css'
import { App } from './App'
import { Proveedor } from './estado'
import { apiDemo } from './demo'
import { apiSupabase } from './supa'
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, clave = import.meta.env.VITE_SUPABASE_KEY as string | undefined
createRoot(document.getElementById('root')!).render(<Proveedor api={url && clave ? apiSupabase(url, clave) : apiDemo}><App /></Proveedor>)

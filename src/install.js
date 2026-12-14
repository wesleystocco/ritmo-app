/* Instalação no celular. O Chrome só oferece "Instalar app" quando o RITMO
   é aberto no Chrome de verdade (não dentro do WhatsApp/Instagram) e o
   service worker já está ativo. Aqui guardamos o convite do Chrome para
   mostrar um botão "Instalar" dentro do próprio app. */
let deferred = null
const subs = new Set()
const emit = () => subs.forEach(f => f())
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; emit() })
  window.addEventListener('appinstalled', () => { deferred = null; emit() })
}
export const onInstallChange = f => { subs.add(f); return () => subs.delete(f) }
export const canPrompt = () => !!deferred
export const isStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true } catch (e) { return false } }
export const ua = () => (typeof navigator !== 'undefined' ? navigator.userAgent : '')
export const isAndroid = () => /Android/i.test(ua())
export const isIOS = () => /iPhone|iPad|iPod/i.test(ua())
// navegadores embutidos em apps: não instalam PWA
export const inApp = () => /FBAN|FBAV|Instagram|Line\/|WhatsApp|Snapchat|TikTok|musical_ly|Twitter|; wv\)|GSA\//i.test(ua())
export const isSamsung = () => /SamsungBrowser/i.test(ua())
export const chromeIntent = () => `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`
export async function promptInstall() {
  if (!deferred) return 'indisponivel'
  deferred.prompt()
  const r = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }))
  deferred = null; emit()
  return r.outcome
}

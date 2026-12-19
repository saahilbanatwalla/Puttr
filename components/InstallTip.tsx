"use client";
import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "puttr-install-tip-dismissed";

/** First-visit tip to add Puttr to the home screen. Hidden once installed or dismissed. */
export default function InstallTip() {
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  const [deferred, setDeferred] = useState<BIP | null>(null);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch {}
    if (standalone || dismissed) return;
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
    setIos(isIos);
    if (isIos) setShow(true);
    const onBip = (e: Event) => { e.preventDefault(); setDeferred(e as BIP); setShow(true); };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  const dismiss = () => { setShow(false); try { localStorage.setItem(KEY, "1"); } catch {} };
  if (!show) return null;

  return (
    <section className="panel mb-4 flex items-start gap-3 !p-4" aria-label="Install Puttr">
      <img src="/icon-192.png" alt="" width={44} height={44} className="shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Add Puttr to your home screen</p>
        {ios ? (
          <p className="mt-0.5 text-sm text-muted">In Safari, tap the Share button, then <b className="text-ink">Add to Home Screen</b>. It opens full screen, like an app.</p>
        ) : (
          <>
            <p className="mt-0.5 text-sm text-muted">It opens full screen, like an app, and works offline.</p>
            <button className="btn mt-2 !min-h-10 text-sm" onClick={async () => { await deferred?.prompt(); dismiss(); }}>Install Puttr</button>
          </>
        )}
      </div>
      <button className="btn-quiet -mr-1 -mt-1 shrink-0" onClick={dismiss} aria-label="Dismiss install tip">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </section>
  );
}

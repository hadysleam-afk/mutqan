import { useEffect, useRef, useState } from 'react';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const isSafari = () =>
  /^((?!chrome|android|crios|fxios|edgios|opr|samsungbrowser).)*safari/i.test(navigator.userAgent);

function ShareIcon() {
  return (
    <svg className="install__share" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v11" />
      <path d="M8.5 6.5L12 3l3.5 3.5" />
      <path d="M7 11H5.5v9h13v-9H17" />
    </svg>
  );
}

export default function InstallHint() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [used, setUsed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [safari, setSafari] = useState(false);
  const [sheet, setSheet] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(isIOS());
    setSafari(isSafari());

    const onPrompt = (event) => {
      event.preventDefault();
      setPromptEvent(event);
      setUsed(false);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setSheet(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!sheet) return undefined;
    const onDown = (event) => {
      if (wrap.current && !wrap.current.contains(event.target)) setSheet(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setSheet(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [sheet]);

  if (installed) return null;

  const canPrompt = Boolean(promptEvent) && !used;
  if (!canPrompt && !ios && !used) return null;

  const onClick = async () => {
    if (!canPrompt) {
      setSheet((open) => !open);
      return;
    }
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') {
        setInstalled(true);
      } else {
        setUsed(true);
        setSheet(true);
      }
    } catch {
      setUsed(true);
      setSheet(true);
    } finally {
      setPromptEvent(null);
    }
  };

  return (
    <div className="install" ref={wrap}>
      <button
        type="button"
        className="install__btn"
        onClick={onClick}
        aria-expanded={canPrompt ? undefined : sheet}
        aria-label="ثبّت التطبيق على جهازك"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v10" />
          <path d="M8 10.5L12 14.5L16 10.5" />
          <path d="M5 19h14" />
        </svg>
        <span>ثبّت التطبيق</span>
      </button>

      {sheet ? (
        <div className="install__sheet" role="dialog" aria-label="طريقة تثبيت التطبيق">
          {ios && safari ? (
            <>
              <p className="install__lead">تثبيت على الآيفون من سفاري:</p>
              <ol className="install__steps">
                <li>
                  اضغط زر المشاركة
                  <ShareIcon />
                </li>
                <li>اختار «إضافة إلى الشاشة الرئيسية»</li>
              </ol>
              <p className="install__note">هيفتح بعدها لوحده، من غير شريط المتصفح.</p>
            </>
          ) : ios ? (
            <p className="install__lead">
              افتح اللينك في سفاري عشان تقدر تضيفه للشاشة الرئيسية.
            </p>
          ) : (
            <>
              <p className="install__lead">التثبيت من قائمة المتصفح:</p>
              <ol className="install__steps">
                <li>افتح قائمة المتصفح (⋮)</li>
                <li>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</li>
              </ol>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

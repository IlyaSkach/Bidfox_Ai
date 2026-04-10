import { useState, useEffect } from "react";

const BUDGET_OPTIONS = ["30 000 ₽", "50 000 ₽", "100 000 ₽", "200 000+ ₽"];

function SparkleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path fillRule="evenodd" clipRule="evenodd" d="M9.37954 0.0592016C9.35942 0.0917488 9.1225 0.731524 8.8531 1.481C8.58377 2.23041 8.24226 3.10397 8.0942 3.42218C7.20201 5.34014 5.348 7.19848 3.47846 8.04854C3.18434 8.1823 2.38671 8.49269 1.70589 8.73841C0.00858421 9.35098 0 9.35495 0 9.52434C0 9.69372 0.00858421 9.69769 1.70589 10.3103C2.38671 10.556 3.18434 10.8664 3.47846 11.0001C5.34786 11.8502 7.20112 13.7076 8.09441 15.6265C8.24253 15.9447 8.58892 16.8326 8.86409 17.5995C9.14386 18.3794 9.40839 19.0109 9.46422 19.0322C9.51915 19.0533 9.61227 19.0402 9.67106 19.0032C9.72991 18.9662 10.0185 18.2752 10.3124 17.4677C10.6062 16.6602 10.9846 15.7211 11.1529 15.3808C12.0116 13.6461 13.5379 12.1061 15.3227 11.1736C15.6767 10.9886 16.6694 10.5837 17.5286 10.2736C19.0424 9.72743 19.0909 9.7042 19.0909 9.52434C19.0909 9.34447 19.0424 9.32124 17.5286 8.77507C15.8334 8.16339 14.9855 7.75706 14.125 7.14401C13.418 6.64038 12.4377 5.66294 11.9353 4.96088C11.2262 3.9698 11 3.47419 9.99169 0.702334C9.76734 0.0854452 9.71672 0 9.57622 0C9.48818 0 9.39973 0.0266544 9.37954 0.0592016Z" fill="currentColor"/>
    </svg>
  );
}

export default function MagicPopup() {
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [botLink, setBotLink] = useState("");
  const [url, setUrl] = useState("");
  const [desc, setDesc] = useState("");
  const [selectedPill, setSelectedPill] = useState("");
  const [customBudget, setCustomBudget] = useState("");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const API_URL = import.meta.env.VITE_API_URL || "/bidfox-api";

  const budget = selectedPill || customBudget;

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  function handlePill(val) {
    setSelectedPill(val);
    setCustomBudget("");
    setErrors((e) => ({ ...e, budget: false }));
  }

  function handleCustomBudget(val) {
    setCustomBudget(val);
    setSelectedPill("");
    setErrors((e) => ({ ...e, budget: false }));
  }

  async function handleSubmit() {
    const newErrors = {
      url: !url.trim(),
      desc: !desc.trim(),
      budget: !budget.trim(),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setSubmitError("");
    try {
      const res = await fetch(`${API_URL}/api/brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), desc: desc.trim(), budget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка отправки");
      setBotLink(data.botLink);
      setSuccess(true);
    } catch (e) {
      const msg = e.message === "Failed to fetch"
        ? "API не отвечает. Запустите: npm run api"
        : (e.message || "Не удалось отправить. Попробуйте позже.");
      setSubmitError(msg);
    }
  }

  function handleClose() {
    setOpen(false);
    setTimeout(() => {
      setSuccess(false);
      setBotLink("");
      setUrl("");
      setDesc("");
      setSelectedPill("");
      setCustomBudget("");
      setErrors({});
      setSubmitError("");
    }, 300);
  }

  return (
    <>
      <style>{css}</style>

      {/* КНОПКА НА САЙТЕ */}
      <button className="bf-trigger" onClick={() => setOpen(true)}>
        <span className="bf-trigger-main">
          <SparkleIcon />
          <span className="bf-trigger-label">Сделать всё за меня</span>
          <SparkleIcon />
        </span>
        <span className="bf-trigger-note">Наш умный алгоритм всё сделает бесплатно</span>
      </button>

      {/* ОВЕРЛЕЙ */}
      {open && (
        <div
          className="bf-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
        >
          <div className="bf-popup">
            <button className="bf-close" onClick={handleClose}>✕</button>

            {!success ? (
              /* ФОРМА */
              <div>
                <h2 className="bf-title">
                  Просто скажи что рекламируешь — всё остальное сделает наш умный алгоритм
                </h2>
                <p className="bf-sub">Подберём каналы и напишем креатив бесплатно.</p>

                <div className="bf-group">
                  <label className="bf-label">Ссылка на ваш продукт</label>
                  <input
                    type="url"
                    className={`bf-input${errors.url ? " bf-error" : ""}`}
                    placeholder="https://вашсайт.ru или https://t.me/ваш_канал"
                    value={url}
                    onChange={(e) => { setUrl(e.target.value); setErrors((er) => ({ ...er, url: false })); }}
                  />
                </div>

                <div className="bf-group">
                  <label className="bf-label">Что рекламируем?</label>
                  <textarea
                    className={`bf-input bf-textarea${errors.desc ? " bf-error" : ""}`}
                    placeholder="Торты на заказ в Казани, хотим новых клиентов"
                    value={desc}
                    onChange={(e) => { setDesc(e.target.value); setErrors((er) => ({ ...er, desc: false })); }}
                  />
                </div>

                <div className="bf-group">
                  <label className="bf-label">Бюджет</label>
                  <div className="bf-pills">
                    {BUDGET_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        className={`bf-pill${selectedPill === opt ? " bf-pill-active" : ""}`}
                        onClick={() => handlePill(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    className={`bf-input bf-budget-custom${errors.budget && !budget ? " bf-error" : ""}`}
                    placeholder="Или введите свою сумму"
                    value={customBudget}
                    onChange={(e) => handleCustomBudget(e.target.value)}
                  />
                </div>

                {submitError && <p className="bf-error-msg">{submitError}</p>}
                <button className="bf-submit" onClick={handleSubmit}>
                  Получить подходящую подборку
                </button>

                <p className="bf-note">
                  Нажимая кнопку, вы соглашаетесь с{" "}
                  <a href="/legal" className="bf-link">политикой конфиденциальности</a>
                </p>
              </div>
            ) : (
              /* ЭКРАН УСПЕХА */
              <div>
                <h2 className="bf-success-title">Алгоритм уже работает</h2>
                <p className="bf-success-desc">
                  Через пару минут наш бот пришлёт готовую подборку каналов и креатив прямо в{" "}
                  <strong>Telegram</strong>.
                </p>
                <a href={botLink || `https://t.me/${import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'BidFox_bot'}`} target="_blank" rel="noreferrer" className="bf-tg-btn">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c-.242-.213-.054-.333-.373-.12L7.13 13.954l-2.99-.937c-.648-.204-.661-.648.136-.961l11.67-4.498c.54-.194 1.01.131.948.663z"/>
                  </svg>
                  Получить готовую подборку в боте
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const css = `
  .bf-trigger {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    background: #1D2128;
    color: #fff;
    font-family: 'Cera Pro', 'Inter', sans-serif;
    border-radius: 50px;
    border: none;
    cursor: pointer;
    padding: 16px 26px 13px;
    transition: background 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease;
  }
  .bf-trigger:hover {
    background: #ffffff;
    color: #1D2128;
    box-shadow: 0 8px 28px rgba(0,0,0,0.18);
    transform: translateY(-1px);
  }
  .bf-trigger:active { transform: translateY(0); }
  .bf-trigger-main {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .bf-trigger-main svg { flex-shrink: 0; }
  .bf-trigger-label { font-weight: 500; font-size: 20px; line-height: 1; }
  .bf-trigger-note { font-size: 12px; font-weight: 400; opacity: 0.7; letter-spacing: 0.01em; }

  .bf-overlay {
    position: fixed;
    inset: 0;
    background: rgba(26,29,46,0.5);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    animation: bf-fade-in 0.2s ease;
  }
  @keyframes bf-fade-in { from { opacity: 0; } to { opacity: 1; } }

  .bf-popup {
    background: #fff;
    border-radius: 24px;
    width: 100%;
    max-width: 460px;
    padding: 36px 32px 32px;
    position: relative;
    box-shadow: 0 24px 64px rgba(26,29,46,0.18);
    animation: bf-slide-in 0.28s cubic-bezier(0.34,1.4,0.64,1);
  }
  @keyframes bf-slide-in { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

  .bf-close {
    position: absolute;
    top: 18px; right: 18px;
    width: 32px; height: 32px;
    border-radius: 50%;
    border: 1.5px solid #E2E4EF;
    background: #fff;
    color: #8B90A7;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    transition: all 0.15s ease;
  }
  .bf-close:hover { background: #F7F8FC; color: #1A1D2E; }

  .bf-title {
    font-size: 22px; font-weight: 700; color: #1A1D2E;
    line-height: 1.25; margin-bottom: 8px; letter-spacing: -0.02em;
    font-family: 'Inter', sans-serif;
  }
  .bf-sub {
    font-size: 14px; color: #8B90A7; line-height: 1.55;
    margin-bottom: 24px; font-weight: 400; font-family: 'Inter', sans-serif;
  }

  .bf-group { margin-bottom: 14px; }
  .bf-label {
    display: block; font-size: 13px; font-weight: 500;
    color: #1A1D2E; margin-bottom: 7px; font-family: 'Inter', sans-serif;
  }
  .bf-input {
    width: 100%; background: #F7F8FC; border: 1.5px solid #E2E4EF;
    border-radius: 14px; padding: 13px 16px;
    font-family: 'Inter', sans-serif; font-size: 14px; color: #1A1D2E;
    outline: none; transition: border-color 0.15s ease, background 0.15s ease;
    -webkit-appearance: none; font-weight: 400; box-sizing: border-box;
  }
  .bf-input::placeholder { color: #8B90A7; }
  .bf-input:focus { border-color: #4B5BE0; background: #fff; }
  .bf-input.bf-error { border-color: #E53935; background: #FFF5F5; }
  .bf-textarea { resize: none; height: 86px; line-height: 1.5; }
  .bf-budget-custom { margin-top: 8px; }

  .bf-pills { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
  .bf-pill {
    padding: 8px 14px; border-radius: 10px;
    border: 1.5px solid #E2E4EF; background: #F7F8FC;
    font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 500;
    color: #8B90A7; cursor: pointer; transition: all 0.15s ease; white-space: nowrap;
  }
  .bf-pill:hover { border-color: #4B5BE0; color: #4B5BE0; background: #EEF0FD; }
  .bf-pill.bf-pill-active { background: #EEF0FD; border-color: #4B5BE0; color: #4B5BE0; font-weight: 600; }

  .bf-submit {
    width: 100%; background: #4B5BE0; color: #fff;
    font-family: 'Inter', sans-serif; font-weight: 600; font-size: 15px;
    padding: 15px 24px; border-radius: 14px; border: none;
    cursor: pointer; margin-top: 20px;
    transition: background 0.2s ease, box-shadow 0.2s ease;
    letter-spacing: -0.01em;
  }
  .bf-submit:hover { background: #3A4ACF; box-shadow: 0 6px 20px rgba(75,91,224,0.3); }

  .bf-error-msg { color: #E53935; font-size: 13px; margin-top: 8px; }

  .bf-note {
    text-align: center; font-size: 11px; color: #8B90A7;
    margin-top: 12px; line-height: 1.5; font-weight: 400;
    font-family: 'Inter', sans-serif;
  }
  .bf-link { color: #4B5BE0; text-decoration: none; }
  .bf-link:hover { text-decoration: underline; }

  .bf-success-title {
    font-size: 28px; font-weight: 700; color: #1A1D2E;
    margin-bottom: 12px; letter-spacing: -0.02em; line-height: 1.2;
    font-family: 'Inter', sans-serif;
  }
  .bf-success-desc {
    font-size: 14px; color: #8B90A7; line-height: 1.6;
    margin-bottom: 26px; font-weight: 400; font-family: 'Inter', sans-serif;
  }
  .bf-success-desc strong { color: #1A1D2E; font-weight: 600; }

  .bf-tg-btn {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; background: #4B5BE0; color: #fff;
    font-family: 'Inter', sans-serif; font-weight: 600; font-size: 15px;
    padding: 15px 24px; border-radius: 14px; border: none;
    cursor: pointer; text-decoration: none;
    transition: background 0.2s ease, box-shadow 0.2s ease;
    box-sizing: border-box;
  }
  .bf-tg-btn:hover { background: #3A4ACF; box-shadow: 0 6px 20px rgba(75,91,224,0.3); }
`;

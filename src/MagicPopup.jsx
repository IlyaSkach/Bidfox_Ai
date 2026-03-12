import { useState, useEffect } from "react";

const BUDGET_OPTIONS = ["30 000 ₽", "50 000 ₽", "100 000 ₽", "200 000+ ₽"];

export default function MagicPopup() {
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [url, setUrl] = useState("");
  const [desc, setDesc] = useState("");
  const [selectedPill, setSelectedPill] = useState("");
  const [customBudget, setCustomBudget] = useState("");
  const [errors, setErrors] = useState({});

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

  function handleSubmit() {
    const newErrors = {
      url: !url.trim(),
      desc: !desc.trim(),
      budget: !budget.trim(),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    // TODO: подключить webhook Make
    // fetch("YOUR_WEBHOOK_URL", {
    //   method: "POST",
    //   headers: { "Content-Type": "application/json" },
    //   body: JSON.stringify({ url, desc, budget }),
    // });

    console.log("Бриф отправлен:", { url, desc, budget });
    setSuccess(true);
  }

  function handleClose() {
    setOpen(false);
    setTimeout(() => {
      setSuccess(false);
      setUrl("");
      setDesc("");
      setSelectedPill("");
      setCustomBudget("");
      setErrors({});
    }, 300);
  }

  return (
    <>
      <style>{css}</style>

      {/* КНОПКА НА САЙТЕ */}
      <button className="bf-trigger" onClick={() => setOpen(true)}>
        <span className="bf-trigger-label">✦ Сделать всё за меня ✦</span>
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
                <a href={`https://t.me/${import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'BidFox_bot'}`} target="_blank" rel="noreferrer" className="bf-tg-btn">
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
    gap: 4px;
    background: #4B5BE0;
    color: #fff;
    font-family: 'Inter', sans-serif;
    border-radius: 14px;
    border: none;
    cursor: pointer;
    padding: 14px 28px 12px;
    transition: background 0.2s ease, box-shadow 0.2s ease;
  }
  .bf-trigger:hover {
    background: #3A4ACF;
    box-shadow: 0 6px 20px rgba(75,91,224,0.3);
  }
  .bf-trigger-label { font-weight: 600; font-size: 20px; }
  .bf-trigger-note { font-size: 11px; font-weight: 400; opacity: 0.75; }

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

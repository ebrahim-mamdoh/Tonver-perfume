import { useState } from "react";
import { useLang } from "./LangContext";
import { useReveal } from "../lib/hooks";
import { STORE } from "../config";
import { Caret, IconArrow, IconInstagram, IconTikTok } from "./Icons";

export default function Footer() {
  const { t, lang, setLang } = useLang();
  const reveal = useReveal();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    // TODO: send `email` to your newsletter provider / Supabase table
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="footer">
      <div className="footer__content-top page-width reveal" ref={reveal}>
        <div className="footer-block footer-block--newsletter">
          <h2 className="footer-block__heading">{t("subscribe")}</h2>
          <form className="newsletter-form" onSubmit={onSubmit}>
            <div className="field">
              <input
                id="newsletterEmail"
                type="email"
                className="field__input"
                placeholder=" "
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <label className="field__label" htmlFor="newsletterEmail">{t("email")}</label>
              <button type="submit" className="newsletter-form__button field__button" aria-label="Subscribe">
                <IconArrow />
              </button>
            </div>
            {subscribed && <p className="newsletter-form__message">{t("thanks")}</p>}
          </form>
          <ul className="list-social">
            <li><a href={STORE.social.instagram} aria-label="Instagram"><IconInstagram /></a></li>
            <li><a href={STORE.social.tiktok} aria-label="TikTok"><IconTikTok /></a></li>
          </ul>
        </div>
      </div>

      <div className="footer__content-bottom">
        <div className="page-width">
          <div className="footer__column footer__localization">
            <div className="footer-lang">
              <h2 className="caption-large">{t("language")}</h2>
              <div className="select select--footer">
                <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t("language")}>
                  <option value="en">English</option>
                  <option value="ar">العربية</option>
                </select>
                <Caret />
              </div>
            </div>
          </div>
          <div className="footer__payment">
            <span className="visually-hidden">{t("payments")}</span>
            <ul className="list-payment">
              <li><img src="/assets/icons/visa.svg" alt="Visa" width="38" height="24" /></li>
              <li><img src="/assets/icons/mastercard.svg" alt="Mastercard" width="38" height="24" /></li>
              <li><img src="/assets/icons/cod.svg" alt="Cash on delivery" width="38" height="24" /></li>
            </ul>
          </div>
          <div className="footer__copyright">
            <small className="copyright__content">
              © {new Date().getFullYear()}, <a href="/">{STORE.name}</a> .
            </small>
            <ul className="policies">
              <li><a href="#">{t("privacy")}</a></li>
              <li><a href="#">{t("refundP")}</a></li>
              <li><a href="#">{t("shippingP")}</a></li>
              <li><a href="#">{t("contactInfo")}</a></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

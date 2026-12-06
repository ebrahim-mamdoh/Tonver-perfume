import { useState } from "react";
import { useLang } from "./LangContext";
import { Link } from "react-router-dom";
import { useReveal } from "../lib/hooks";
import { useStore } from "./StoreContext";
import { STORE } from "../config";
import { Caret, IconArrow, IconInstagram, IconTikTok } from "./Icons";

export default function Footer() {
  const { t, lang, setLang } = useLang();
  const reveal = useReveal();
  const { content } = useStore();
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
      <div className="footer__logo">
        <Link to="/" aria-label={STORE.name}>
          <img src="/assets/logo-240.webp" alt={STORE.name} width="240" height="183" loading="lazy" decoding="async" />
        </Link>
      </div>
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
            {content.social.instagram && (
              <li><a href={content.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><IconInstagram /></a></li>
            )}
            {content.social.tiktok && (
              <li><a href={content.social.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><IconTikTok /></a></li>
            )}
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
              © {new Date().getFullYear()}, <Link to="/">{STORE.name}</Link> .
            </small>
            <ul className="policies">
              <li><Link to="/pages/refund">{t("refundP")}</Link></li>
              <li><Link to="/pages/shipping">{t("shippingP")}</Link></li>
              <li><Link to="/pages/contact">{t("contactInfo")}</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

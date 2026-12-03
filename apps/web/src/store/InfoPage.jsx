import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { STORE } from "../config";
import { IconInstagram, IconTikTok } from "./Icons";

/* About / Contact / Shipping / Refund — text editable from the admin */
export default function InfoPage() {
  const { handle } = useParams();
  const { lang } = useLang();
  const { content } = useStore();
  const page = content.pages[handle];
  const pick = (v) => (v && (v[lang] || v.en)) || "";

  useEffect(() => {
    if (page) document.title = `${pick(page.title)} – ${STORE.name}`;
  });

  if (!page) return <Navigate to="/" replace />;

  return (
    <div className="page-width page-width--narrow info-page">
      <h1 className="info-page__title">{pick(page.title)}</h1>
      <div className="info-page__body rte">
        {pick(page.body)
          .split(/\n{2,}/)
          .map((para, i) => (
            <p key={i}>
              {para.split("\n").map((line, j, arr) => (
                <span key={j}>
                  {line}
                  {j < arr.length - 1 && <br />}
                </span>
              ))}
            </p>
          ))}
      </div>
      {handle === "contact" && (
        <ul className="list-social info-page__social">
          {content.social.instagram && (
            <li><a href={content.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><IconInstagram /></a></li>
          )}
          {content.social.tiktok && (
            <li><a href={content.social.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><IconTikTok /></a></li>
          )}
        </ul>
      )}
    </div>
  );
}

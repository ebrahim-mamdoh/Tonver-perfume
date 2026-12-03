/* =========================================================
   SITE CONTENT — home page banners, announcement, social
   links and info pages. Editable from /admin → "محتوى الموقع".
   These are the defaults used until the admin saves changes.
   ========================================================= */

export const BANNER_KEYS = ["hero", "men", "drop", "women"];

export const DEFAULT_CONTENT = {
  announcement: { en: "FREE DELIVERY ON ALL ORDERS OF 3+ ITEMS", ar: "توصيل مجاني لكل الطلبات من 3 منتجات أو أكثر" },
  social: {
    instagram: "https://www.instagram.com/_tonver_",
    tiktok: "https://www.tiktok.com/@_tonver_",
  },
  banners: {
    hero: {
      image: "/assets/home/hero.webp",
      title: { en: "LUXURY INSPIRED. BOLD. TIMELESS", ar: "فخامة ملهمة. جريئة. خالدة" },
      subtitle: { en: "LUXURY SCENTS • CRAFTED TO IMPRESS", ar: "عطور فاخرة • صُنعت لتُبهر" },
      button: { en: "SHOP ALL", ar: "تسوق الكل" },
      link: "/collections/all",
      layout: "bottom-center",
    },
    men: {
      image: "/assets/home/men.webp",
      title: { en: "MEN", ar: "رجالي" },
      subtitle: { en: "", ar: "" },
      button: { en: "SHOP FOR HIM", ar: "تسوق للرجال" },
      link: "/collections/for-him",
      layout: "bottom-left",
    },
    drop: {
      image: "/assets/home/drop.webp",
      title: { en: "LATEST DROP", ar: "أحدث الإصدارات" },
      subtitle: { en: "LIMITED EDITION", ar: "إصدار محدود" },
      button: { en: "SHOP NOW", ar: "تسوق الآن" },
      link: "/collections/all",
      layout: "center",
    },
    women: {
      image: "/assets/home/women.webp",
      title: { en: "Women", ar: "حريمي" },
      subtitle: { en: "", ar: "" },
      button: { en: "SHOP FOR HER", ar: "تسوق للنساء" },
      link: "/collections/for-her",
      layout: "bottom-left",
    },
  },
  featured: {
    title: { en: "PRECIOUS, POTENT, PERSONAL", ar: "ثمين، قوي، شخصي" },
    count: 14,
  },
  pages: {
    about: {
      title: { en: "About us", ar: "من نحن" },
      body: {
        en: "Tonver is an Egyptian fragrance house creating long-lasting, luxury-inspired perfumes at an honest price.\n\nEvery Tonver scent is an extrait-strength blend, aged and bottled in our signature round glass with a natural wooden cap — made to be worn every day and remembered long after you leave the room.",
        ar: "تونفر علامة عطور مصرية بتقدّم عطور فاخرة وثابتة بسعر عادل.\n\nكل عطر من تونفر بتركيز عالي، بيتعتّق ويتعبّى في زجاجتنا المميزة المدوّرة بغطاء الخشب الطبيعي — معمول عشان تلبسه كل يوم ويفضل في ذاكرة اللي حواليك.",
      },
    },
    contact: {
      title: { en: "Contact us", ar: "تواصل معنا" },
      body: {
        en: "We'd love to hear from you.\n\nMessage us on Instagram or TikTok @_tonver_ and our team will reply as soon as possible, every day from 12 PM to 12 AM.",
        ar: "يسعدنا تواصلك معانا.\n\nابعتلنا على إنستجرام أو تيك توك ‎@_tonver_‎ وفريقنا هيرد عليك في أسرع وقت، يوميًا من 12 الظهر لـ 12 بالليل.",
      },
    },
    shipping: {
      title: { en: "Shipping policy", ar: "سياسة الشحن" },
      body: {
        en: "We deliver to all governorates in Egypt.\n\n• Cairo & Giza: 1–3 working days\n• Other governorates: 3–5 working days\n• Free delivery on all orders of 3+ items\n\nPayment is cash on delivery or by card.",
        ar: "بنوصّل لكل محافظات مصر.\n\n• القاهرة والجيزة: من 1 لـ 3 أيام عمل\n• باقي المحافظات: من 3 لـ 5 أيام عمل\n• توصيل مجاني لأي طلب فيه 3 منتجات أو أكثر\n\nالدفع كاش عند الاستلام أو بالكارت.",
      },
    },
    refund: {
      title: { en: "Refund policy", ar: "سياسة الاسترجاع" },
      body: {
        en: "Your satisfaction matters to us.\n\nYou can return or exchange any unopened item within 14 days of delivery. If your order arrives damaged or incorrect, contact us within 48 hours and we will replace it free of charge.\n\nOpened or used perfumes cannot be returned for hygiene reasons.",
        ar: "رضاك يهمنا.\n\nتقدر ترجّع أو تبدّل أي منتج مقفول خلال 14 يوم من الاستلام. لو الطلب وصلك مكسور أو غلط، كلمنا خلال 48 ساعة وهنبدّله مجانًا.\n\nالعطور المفتوحة أو المستخدمة مينفعش ترجع لأسباب صحية.",
      },
    },
  },
};

/* Deep-merge saved content over defaults so new fields always exist */
export function mergeContent(saved) {
  const merge = (base, over) => {
    if (Array.isArray(base) || typeof base !== "object" || base === null) return over ?? base;
    const out = { ...base };
    if (over && typeof over === "object") {
      for (const k of Object.keys(over)) out[k] = k in base ? merge(base[k], over[k]) : over[k];
    }
    return out;
  };
  return merge(DEFAULT_CONTENT, saved || {});
}

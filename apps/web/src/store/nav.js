/* Main menu — edit links here (used by desktop header and mobile drawer) */
export const NAV = [
  { key: "home", to: "/" },
  { key: "perfumes", to: "/collections/all" },
  {
    key: "collections",
    children: [
      { key: "forHim", to: "/collections/for-him" },
      { key: "forHer", to: "/collections/for-her" },
      { key: "bundles", to: "/collections/bundles" },
    ],
  },
  { key: "about", href: "#" },
  { key: "contact", href: "#" },
  { key: "shipping", href: "#" },
  { key: "refund", href: "#" },
];

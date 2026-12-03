// Facts about the business that are fixed in code, not editable (see the scope
// table in docs/plan.md).

export const BUSINESS = {
  name: "Redtail Golf Center",
  legalName: "RYG Golf, LLC",
  street: "8200 SW Scholls Ferry Road",
  locality: "Beaverton, OR 97008",
  phone: "503-646-5166",
  phoneHref: "tel:5036465166",
  email: "customers@ryggolf.com",
  directionsHref: "https://maps.google.com/?q=8200+SW+Scholls+Ferry+Road+Beaverton+OR+97008",
  reviewsHref: "#",
  accountHref: "https://app-myredtail-test.azurewebsites.net/account/schedule",
} as const;

export const MAIN_MENU: Array<{ label: string; href: string; children?: Array<{ label: string; href: string }> }> = [
  { label: "FITTING", href: "#" },
  { label: "LESSONS", href: "#" },
  { label: "JUNIORS", href: "#" },
  {
    label: "PLAY",
    href: "#",
    children: [
      { label: "Golf course", href: "#" },
      { label: "Practice range", href: "#" },
      { label: "Men's club", href: "#" },
      { label: "Women's clubs", href: "#" },
      { label: "Tournaments & events", href: "#" },
    ],
  },
  { label: "SHOP", href: "#" },
  { label: "GIFT CARDS", href: "#" },
  { label: "CONTACT", href: "#" },
];

export const FOOTER_LINKS = [
  { label: "Contact us", href: "#" },
  { label: "Management", href: "#" },
  { label: "Employment", href: "#" },
  { label: "Directions", href: BUSINESS.directionsHref },
  { label: "Log In", href: BUSINESS.accountHref, newTab: true },
  { label: "Instagram", href: "#" },
];

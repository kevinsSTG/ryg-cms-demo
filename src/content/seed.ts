import type { ContentDocument, ImageUse, Link } from "./schema";
import type { Media } from "./store";

// Seed content: reproduces the "Option 1" artboard of the design. Copy is the
// desktop artboard's where desktop and mobile differ, except four alt texts
// that described photos the design does not have: they describe the photos
// shown (docs/plan.md, step 6). Media ids are the
// design's blob ids; the files live in seed/media/.

const SCHEDULE_URL = "https://app-myredtail-test.azurewebsites.net/account/schedule";

const NO_SCHEDULE = { startsAt: null, endsAt: null };

const link = (label: string, href = "#", newTab = false): Link => ({ label, href, newTab });

const image = (mediaId: string, alt: string, focalPoint = { x: 50, y: 50 }): ImageUse => ({
  mediaId,
  alt,
  decorative: false,
  focalPoint,
});

const MEDIA = {
  heroVideo: "08594054a000285ee872570bb4de645a",
  heroPoster: "37150fd5b13bfced69a66d0f101de481",
  clinics: "5701122dac5afad9402730a2efdba29a",
  juniors: "93cdb344c7a8e03edb7fc909b7670642",
  proShop: "8c33b8652a2e551c960a2de47cc03bca",
  instructors: "877e2b5abfb6e4e3963bfe2bb09b383d",
  fitting: "532d77abb6b4126e50a38ce23a3778e3",
  lessons: "3524381fec9586f000f1b8801a5d7707",
  teeTimes: "338efdcccdbd8eb450bb11d2e37dc827",
} as const;

/** The media table's rows for the files in seed/media/. */
export const seedMedia: Array<Omit<Media, "createdAt">> = [
  { id: MEDIA.heroVideo, name: "Hero video", contentType: "video/mp4", width: 1280, height: 720, byteSize: 10630383 },
  { id: MEDIA.heroPoster, name: "Hero video poster", contentType: "image/jpeg", width: 1280, height: 720, byteSize: 142203 },
  { id: MEDIA.clinics, name: "Intro to golf clinics", contentType: "image/jpeg", width: 1400, height: 990, byteSize: 37535 },
  { id: MEDIA.juniors, name: "Junior golfers", contentType: "image/jpeg", width: 1200, height: 800, byteSize: 1162394 },
  { id: MEDIA.proShop, name: "Pro shop", contentType: "image/jpeg", width: 1600, height: 1043, byteSize: 340873 },
  { id: MEDIA.instructors, name: "Our instructors", contentType: "image/jpeg", width: 1600, height: 1066, byteSize: 255972 },
  { id: MEDIA.fitting, name: "Custom fitting", contentType: "image/jpeg", width: 900, height: 1350, byteSize: 85349 },
  { id: MEDIA.lessons, name: "Lessons", contentType: "image/jpeg", width: 1000, height: 750, byteSize: 274550 },
  { id: MEDIA.teeTimes, name: "Tee times", contentType: "image/jpeg", width: 2576, height: 1717, byteSize: 884379 },
];

// The design crops standard-slide photos by hand to roughly this position.
const SLIDE_FOCAL_POINT = { x: 58, y: 0 };

export const seedContent: ContentDocument = {
  schemaVersion: 1,

  seasonalStrip: {
    id: "seasonal-strip",
    enabled: true,
    schedule: NO_SCHEDULE,
    pillLabel: "Holiday sale",
    message: "Save on clubs, apparel and gift cards in the pro shop · [Sale dates]",
    link: link("See the sale"),
  },

  hero: {
    headline: "Raise Your Game™",
    background: { kind: "video", mediaId: MEDIA.heroVideo, posterMediaId: MEDIA.heroPoster },
    buttons: [
      { id: "book-tee-time", enabled: true, link: link("BOOK A TEE TIME", SCHEDULE_URL, true) },
      { id: "purchase-gift-card", enabled: true, link: link("PURCHASE GIFT CARD", SCHEDULE_URL, true) },
      { id: "book-lesson", enabled: true, link: link("BOOK A LESSON", SCHEDULE_URL, true) },
    ],
  },

  promoCarousel: {
    slides: [
      {
        id: "holiday-sale",
        type: "sale",
        enabled: false,
        schedule: NO_SCHEDULE,
        image: image(MEDIA.proShop, "The red-roofed Redtail pro shop seen from the lawn"),
        badge: "THROUGH DEC. 24",
        tag: "HOLIDAY SALE",
        title: "REDTAIL'S ANNUAL STOREWIDE HOLIDAY SALE",
        offerHeadline: "UP TO 50% OFF",
        offerSubline: "Clubs, bags, shoes and apparel",
        primary: link("Shop the sale"),
        detailsButtonLabel: "See sale details",
        offers: [
          {
            figure: "50%",
            title: "TRADE-IN BONUS",
            summary: "Trade in your clubs and get a 50% bonus above the normal trade-in value.",
            detail:
              "Trade in your old clubs and get 50% above the normal trade-in value, to spend like cash on anything at Redtail, or as a gift card.",
            link: null,
          },
          {
            figure: "10%",
            title: "HOLIDAY SHOPPER BONUS",
            summary: "Spend $200 or more in retail and get a $10 bonus coupon for every $100.",
            detail:
              "Spend $200 or more on retail merchandise and get a $10 bonus coupon for every $100. Use them yourself or include them with the gift.",
            link: null,
          },
          {
            figure: "10%",
            title: "GIFT CARD BONUS",
            summary: "Get a $10 bonus coupon for every $100 in gift cards.",
            detail:
              "Get a $10 bonus coupon for every $100 in gift cards. Keep the coupons or add them to the gift. We can deliver the card straight to your golfer.",
            link: link("Purchase gift card", SCHEDULE_URL, true),
          },
        ],
        finePrint:
          "Select items only. Special order and custom clubs excluded. See the pro shop for details and limitations.",
        details: {
          dateLine: "Now through December 24, 2026",
          intro:
            "Your holiday golf destination: great deals and our lowest prices through December 24. We'll gift wrap your presents for free.",
          sections: [
            {
              heading: "UP TO 50% OFF DRIVERS, FAIRWAYS, HYBRIDS, WEDGES, PUTTERS & IRONS",
              bullets: [
                "30% off Callaway Quantum drivers, fairways, hybrids and iron sets",
                "30–50% off Cobra OPTM and DS-Adapt drivers, fairways and hybrids",
                "30% off Callaway Elyte and Ai Smoke drivers, fairways, hybrids and iron sets",
                "30% off TaylorMade Qi35 drivers, fairways and hybrids",
                "50% off Callaway Paradym and Rogue ST drivers, fairways and hybrids",
                "50% off Cobra Darkspeed and LTDx drivers, fairways and hybrids",
                "30–50% off Callaway Ai Smoke, Rogue ST and Mavrik iron sets",
                "30% off Cobra TEC, TEC-X and Tour Black iron sets",
                "30% off Ping G430 fairways and hybrids",
                "30–50% off men's and women's iron sets from TaylorMade, Srixon, Cobra, Callaway and more",
                "30–50% off putters, including Odyssey, Cleveland, Wilson and Ray Cook",
                "30–50% off wedges from Cleveland, TaylorMade, Callaway, Mizuno and more",
              ],
              footnote:
                "Plus thousands more drivers, fairways, hybrids, irons and wedges marked down 30–50%, many under $150 after discount.",
            },
            {
              heading: "UP TO 50% OFF FOOTWEAR, APPAREL & OUTERWEAR",
              bullets: [
                "30–50% off 2,000+ pairs of golf shoes from Nike, Adidas, Ecco, Skechers, PUMA, FootJoy and more",
                "1,000+ pairs of shoes under $100 after discount",
                "30–50% off golf apparel from Nike, Adidas, PUMA, Original Penguin, Greg Norman and more",
                "30–50% off outerwear, including Gore-Tex rain gear from Zero Restriction, FootJoy, Sun Mountain and more",
              ],
              footnote: "",
            },
          ],
          coupons: [
            {
              tag: "FREE",
              title: "FREE 1-HOUR PRIVATE LESSON",
              body: "For first-time lesson students. Includes TrackMan, video analysis and MyRYG locker set-up. Coupon required; no cash value.",
            },
            {
              tag: "COUPON · NOV 23 – DEC 25, 2026",
              title: "50% TRADE-IN BONUS",
              body: "Trade in your old clubs and get 50% above the normal trade-in value. Expires December 25, 2026.",
            },
          ],
          finePrint: [
            "Offers can't be combined. The trade-in bonus can't be used with the gift card bonus, holiday shopper bonus or vendor promotions. Ping products are excluded from the gift card and holiday shopper bonuses.",
            "Bonus coupons can be used after December 25, 2026. Sale discounts are off marked retail prices on clubs.",
          ],
        },
      },
      {
        id: "intro-clinics",
        type: "standard",
        enabled: true,
        schedule: NO_SCHEDULE,
        image: image(
          MEDIA.clinics,
          "Golfer silhouetted mid-swing against the sunset, a flag on the green behind",
          SLIDE_FOCAL_POINT,
        ),
        tag: "CLASSES FORMING NOW",
        title: "INTRO TO GOLF CLINICS",
        subtitle: "6-class series",
        price: "$179",
        bullets: ["Classes 7 days a week", "Full-swing & short game", "Women's-only clinics", "LPGA & PGA instructors"],
        note: "Have a group? Form your own clinic any time — ask in the clubhouse.",
        primary: link("Sign up today"),
        secondary: link("View schedule"),
      },
      {
        id: "junior-camps",
        type: "standard",
        enabled: true,
        schedule: NO_SCHEDULE,
        image: image(MEDIA.juniors, "Junior golfers huddled with their coach on the range", SLIDE_FOCAL_POINT),
        tag: "REGISTRATION OPEN",
        title: "JUNIOR SUMMER CAMPS",
        subtitle: "Ages 4 to 17",
        price: "[PRICE]",
        bullets: [
          "Half-day & full-day camps",
          "June through August",
          "Save $30 on each extra camp",
          "U.S. Kids Golf certified coaches",
        ],
        note: "Register and manage every camper from one MyRedTail account.",
        primary: link("Register now"),
        secondary: link("See camp dates"),
      },
      {
        id: "gift-card",
        type: "giftCard",
        enabled: true,
        schedule: NO_SCHEDULE,
        tag: "GIFT CARDS",
        title: "GIVE THE GIFT OF GOLF",
        subtitle: "Any amount",
        bullets: ["Lessons & clinics", "Custom fitting", "The range & the course", "The pro shop"],
        note: "Good for everything at Redtail. Buy online or in the pro shop.",
        primary: link("Purchase gift card"),
        secondary: link("Visit the pro shop"),
      },
    ],
  },

  tileRow: {
    heading: "AT REDTAIL",
    tiles: [
      {
        id: "instructors",
        enabled: true,
        image: image(MEDIA.instructors, "Golfer finishing a drive on the tee at sunset"),
        title: "OUR INSTRUCTORS",
        body: "PGA, LPGA and RYG-certified pros who teach every level.",
        href: "#",
      },
      {
        id: "custom-fitting",
        enabled: true,
        image: image(MEDIA.fitting, "Club head lined up behind a ball on the fairway"),
        title: "CUSTOM FITTING",
        body: "Golf Digest Best Clubfitters in America, with TrackMan™ 4 ball-flight analysis.",
        href: "#",
      },
      {
        id: "lessons",
        enabled: true,
        image: image(MEDIA.lessons, "A row of irons and golf balls on the grass"),
        title: "LESSONS",
        body: "Private lessons and clinics with PGA, LPGA and RYG-certified pros.",
        href: "#",
      },
      {
        id: "junior-programs",
        enabled: true,
        image: image(MEDIA.juniors, "Junior golfers huddled with their coach on the range"),
        title: "JUNIOR PROGRAMS",
        body: "Junior club, academy, clinics and summer camps for ages 4 to 17.",
        href: "#",
      },
      {
        id: "tee-times",
        enabled: true,
        image: image(MEDIA.teeTimes, "Golfers on the 11th tee with their bags beside the hole marker"),
        title: "TEE TIMES",
        body: "Play the course and practice range, open dawn until 10pm daily.",
        href: "#",
      },
    ],
  },
};

// Published details from www.profilesdowntown.com/contact and the salon's
// booking page. Appointment requests go to our shared salon calendar.
const e164 = "+12394666245";
const street = "2282 First St, Suite 101";
const city = "Fort Myers";
const state = "FL";
const zip = "33901";
const locality = `${city}, ${state} ${zip}`;
const address = `${street}, ${locality}`;
const destination = encodeURIComponent(address);

function hours(day, closingHour) {
  return {
    day,
    opens: closingHour ? "10:00" : null,
    closes: closingHour ? `${closingHour}:00` : null,
    label: closingHour ? `10 AM – ${closingHour - 12} PM` : "Closed",
  };
}

export const contact = {
  name: "Profiles Downtown",
  phone: "(239) 466-6245",
  e164,
  tel: `tel:${e164}`,
  street,
  city,
  state,
  zip,
  locality,
  address,
  timeZone: "America/New_York",
  hours: [
    hours("Monday"),
    hours("Tuesday", 18),
    hours("Wednesday", 20),
    hours("Thursday", 18),
    hours("Friday", 20),
    hours("Saturday", 18),
    hours("Sunday"),
  ],
  directions: `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
  mapEmbed: `https://www.google.com/maps?q=${destination}&output=embed`,
  instagram:"https://www.instagram.com/profilesdowntown/",
  facebook: "https://www.facebook.com/share/19xfkGTTem/?mibextid=wwXlfr",
};

// Service names and groupings follow the salon's four public service pages.
export const services = [
  {
    id: "nails",
    name: "Nails + Pedicures",
    shortName: "Nails",
    path: "/services/nails",
    description:
      "Choose a gel manicure, a pedicure or acrylic extensions. Bring a photo for custom nail art.",
    items: [
      {
        name: "Manicures",
        description: "Pick a nail shape and finish with classic polish or gel.",
      },
      {
        name: "Pedicures",
        description:
          "Refresh your toes with a tidy shape and a new polish color.",
      },
      {
        name: "Acrylic & Gel Extensions",
        description:
          "Add length with acrylic or gel. Bring a photo of the shape you have in mind.",
      },
      {
        name: "Custom Nail Art",
        description:
          "Try chrome, glitter or hand-painted details. Tell us how many nails you’d like decorated so we can plan the time.",
      },
      {
        name: "Fills & Repairs",
        description:
          "Fill in new growth or fix a damaged nail. Let us know which product is on your nails now.",
      },
    ],
  },
  {
    id: "hair",
    name: "Hair",
    shortName: "Hair",
    path: "/services/hair",
    description:
      "Explore haircuts, highlights, gray coverage and blowouts for a night downtown.",
    items: [
      {
        name: "Color & Highlights",
        description:
          "Change your overall shade or add lighter pieces around your face and through the lengths.",
      },
      {
        name: "Gray Coverage",
        description:
          "Talk through how much gray you’d like to cover and how often you want to touch up your roots.",
      },
      {
        name: "Cuts & Styling",
        description:
          "Bring a reference photo and tell your stylist how you wear your hair most days.",
      },
      {
        name: "Blowouts",
        description:
          "Choose the finish you want, from sleek and smooth to soft volume and movement.",
      },
    ],
  },
  {
    id: "skin",
    name: "Skin, Facials + Body",
    shortName: "Skin",
    path: "/services/skin",
    description:
      "Explore Circadia facials, dermaplaning and body treatments with our esthetician.",
    items: [
      {
        name: "Circadia Signature Facials",
        description:
          "Your esthetician helps you choose a Circadia facial based on your skin and your goals.",
      },
      {
        name: "Dermaplaning",
        description:
          "A surface exfoliation treatment that removes fine facial hair and dead skin cells.",
      },
      {
        name: "Body Treatments",
        description:
          "For skin care beyond the face, call to discuss the area you’d like to focus on and the treatments available.",
      },
    ],
  },
  {
    id: "lashes",
    name: "Lashes, Brows + Waxing",
    shortName: "Lashes",
    path: "/services/lashes",
    description:
      "Choose lash extensions to suit your eye shape, define your brows or book facial and body waxing.",
    items: [
      {
        name: "Lash Extensions & Fills",
        description:
          "Plan a full set with your lash artist or book a fill to refresh existing extensions.",
      },
      {
        name: "Brow Shaping",
        description:
          "Talk through the thickness and arch you’d like before your artist shapes your brows.",
      },
      {
        name: "Facial Waxing",
        description:
          "Choose the facial areas you’d like waxed and mention any skin sensitivities when you book.",
      },
      {
        name: "Body Waxing",
        description:
          "Tell us which areas you’d like waxed so we can help you reserve enough time.",
      },
    ],
  },
];

// Specialist categories come from the salon’s published team bios.
const specialists = [
  {
    id: "lily",
    name: "Lily",
    role: "Nail Technician",
    photo: "lily",
    services: ["nails"],
    experience: "16 years",
    bio: "Lily keeps an eye on the latest nail trends and helps guests choose a look. A mother of four, she loves shopping and the finer things in life.",
  },
  {
    id: "taylor",
    name: "Taylor",
    role: "Nail Technician",
    photo: "taylor",
    services: ["nails"],
    bio: "Taylor pairs clean, precise work with creative nail art. She pays particular attention to the small details in a design.",
  },
  {
    id: "sarah",
    name: "Sarah",
    role: "Esthetician & Lash Artist",
    photo: "sarah",
    services: ["skin", "lashes"],
    experience: "12 years",
    bio: "Sarah specializes in lashes, facials, dermaplaning and waxing, including body waxing. She focuses on making guests feel comfortable and cared for.",
  },
  {
    id: "alisa",
    name: "Alisa",
    role: "Nail Technician",
    photo: "alisa",
    services: ["nails"],
    experience: "9 years",
    bio: "A Southwest Florida native and animal lover, Alisa brings a quiet, thoughtful approach to her work. She especially enjoys glitter and intricate nail details.",
  },
  {
    id: "jesse",
    name: "Jesse",
    role: "Cosmetologist",
    photo: "jesse",
    services: ["nails"],
    experience: "2 years",
    bio: "Jesse enjoys manicures and pedicures. She continues to develop her nail design techniques and loves helping guests feel refreshed.",
  },
  {
    id: "rachael",
    name: "Rachael",
    role: "Nail Artist",
    photo: "rachael",
    services: ["nails"],
    bio: "Rachael is a mother of one who brings a creative eye to detailed nail art. She also offers evening appointments.",
  },
  {
    id: "nana",
    name: "Nana",
    role: "Nail Technician",
    photo: "nana",
    services: ["nails"],
    experience: "Since 2017",
    bio: "Nana enjoys bringing clients’ ideas to life, from a simple, clean set to playful, creative nail art.",
  },
  {
    id: "tori",
    name: "Tori",
    role: "Nail Technician",
    photo: "tori",
    services: ["nails"],
    bio: "Tori has spent two years refining her technique and following new styles. She loves creative projects outside the salon and sets with room for art on every nail.",
  },
];

export const owner = {
  id: "randi-jo",
  name: "Randi-Jo",
  role: "Owner & Licensed Cosmetologist",
  photo: "owner",
  // The salon confirmed the full menu. Her shifts still require confirmation.
  services: ["nails", "hair", "skin", "lashes"],
  requestOnly: true,
  bio: "Randi-Jo is our ace of all trades. This licensed cosmetologist and salon owner offers every service on the menu, from nail art and pedicures to cuts and color, facials, lashes, brows and waxing.",
  story:
    "When Randi-Jo took over the salon on First Street, it already had a loyal following. She wanted to keep that sense of community while giving every guest the freedom to try something new. Her goal is for first-time visitors to feel as welcome as longtime regulars.",
};

export const shop = {
  name: "Grit and Glossy",
  description:
    "Shop beauty products in person at Profiles Downtown on First Street. Our online shop is coming soon.",
};

export const officialBooking = "/book/";
export const team = [...specialists, owner];
export const profiles = [owner, ...specialists];
export const ownerBooking = "/book/?artist=" + owner.id + "&start=1";
export const ownerNotice =
  "Choose any service and your preferred time. The salon will confirm Randi-Jo’s availability.";
export function profileBooking(person, group) {
  const service = person.services.includes(group) ? group : "";
  if (person.requestOnly && !service) return ownerBooking;
  return (
    "/book/?artist=" +
    person.id +
    "&service=" +
    (service || person.services[0]) +
    (person.requestOnly ? "&start=1" : "")
  );
}

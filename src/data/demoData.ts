import { ItemCategory, ItemReport, MatchRecord, NotificationItem } from '../types';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Phone',
  'Wallet',
  'Backpack',
  'Keys',
  'Laptop',
  'Umbrella',
  'Earbuds',
  'Accessories',
  'Other',
];

export const SAFE_PICKUP_ZONES = [
  'Central Station — Transit Security Desk (Main Concourse)',
  'Civic Library — Ground Floor Information Desk',
  'Northside Park — Ranger & Visitor Pavilion',
  'TechHub Coworking — Front Reception Lobby',
  'Downtown Police Precinct — Safe Exchange Zone',
  'Riverfront Ferry Terminal — Lost Property Counter',
];

const IMG_WALLET = '/src/assets/images/item_leather_wallet_1796799229124.jpg';
const IMG_BACKPACK = '/src/assets/images/item_canvas_backpack_1796799229310.jpg';
const IMG_EARBUDS = '/src/assets/images/item_wireless_earbuds_1796799229127.jpg';
const IMG_LAPTOP = '/src/assets/images/item_silver_laptop_1796799229814.jpg';
const IMG_KEYS = '/src/assets/images/item_car_keys_1796799230306.jpg';
const IMG_PHONE = '/src/assets/images/item_smartphone_case_1796799230638.jpg';

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

export function createInitialDemoData(): {
  reports: ItemReport[];
  matches: MatchRecord[];
  notifications: NotificationItem[];
} {
  const reports: ItemReport[] = [
    // PAIR 1: Matched (Wallet) — ready to launch live AI Verification
    {
      id: 'LOST-104',
      type: 'lost',
      title: 'Dark Brown Leather Bifold Wallet',
      category: 'Wallet',
      description:
        'Left my worn dark espresso brown leather bifold wallet near a window table at Alder Roasters after grabbing morning coffee. Has sentimental keepsake cards inside.',
      color: 'Dark Espresso Brown',
      brandOrMarks: 'Full-grain stitched edges, worn patina on corners',
      location: 'Alder Roasters Cafe, Market St',
      timestamp: hoursAgo(5.5),
      reportedAt: hoursAgo(4.2),
      reporterName: 'Maya Chen',
      reporterContact: 'maya.chen@example.com',
      status: 'Matched',
      extractedAttributes: {
        conciseTitle: 'Dark Brown Leather Bifold Wallet',
        category: 'Wallet',
        color: 'Dark espresso brown',
        material: 'Full-grain leather',
        brand: 'Unbranded artisan craft',
        distinguishingFeatures: [
          'Bifold construction with perimeter contrast stitching',
          'Noticeable corner wear and aged leather patina',
          'Lost at a cafe window table',
        ],
        summary: 'Worn espresso leather bifold wallet lost during morning coffee at Alder Roasters Cafe.',
      },
      timeline: [
        {
          id: 'tl-104-1',
          stage: 'Reported',
          title: 'Lost report filed',
          detail: 'Submitted by Maya Chen for Alder Roasters Cafe.',
          timestamp: hoursAgo(4.2),
        },
        {
          id: 'tl-104-2',
          stage: 'Matched',
          title: 'High-confidence match detected (94%)',
          detail: 'Matched with FND-208 found on a walnut table at Alder Roasters Cafe 45 minutes later.',
          timestamp: hoursAgo(4.0),
        },
      ],
    },
    {
      id: 'FND-208',
      type: 'found',
      title: 'Espresso Leather Bifold Wallet on Cafe Table',
      category: 'Wallet',
      description:
        'Found a dark brown weathered leather bifold wallet sitting on the wooden table by the front window at Alder Roasters. Turned over to the cafe manager for safekeeping.',
      color: 'Espresso Brown',
      brandOrMarks: 'Aged full-grain leather with neat stitched border',
      privateDetails:
        'Inside left flap has gold-stamped initials "M.C.". Contains a faded Kyoto ICOCA transit card, an Alder Roasters punch card with 6 stamps, and a folded polaroid of a calico cat.',
      location: 'Alder Roasters Cafe, Market St',
      timestamp: hoursAgo(4.8),
      reportedAt: hoursAgo(4.5),
      reporterName: 'Liam Novak',
      reporterContact: 'liam.novak@example.com',
      photoUrl: IMG_WALLET,
      status: 'Matched',
      extractedAttributes: {
        conciseTitle: 'Espresso Leather Bifold Wallet',
        category: 'Wallet',
        color: 'Dark brown / espresso',
        material: 'Full-grain leather',
        brand: 'Unmarked exterior',
        distinguishingFeatures: [
          'Classic horizontal bifold profile',
          'Heavy natural scuffing and patina across outer fold',
          'Fine dark perimeter stitching',
        ],
        summary: 'Weathered dark brown leather bifold wallet recovered from a wooden cafe table at Alder Roasters.',
      },
      timeline: [
        {
          id: 'tl-208-1',
          stage: 'Reported',
          title: 'Found item logged with photo',
          detail: 'Uploaded by Liam Novak with visual attributes extracted by Gemini.',
          timestamp: hoursAgo(4.5),
        },
        {
          id: 'tl-208-2',
          stage: 'Matched',
          title: 'Matched with LOST-104 (94%)',
          detail: 'Exact location overlap, tight time window, and visual leather match.',
          timestamp: hoursAgo(4.0),
        },
      ],
    },

    // PAIR 2: Verification Pending (Backpack) — questions ready for claimant to test evaluation
    {
      id: 'LOST-102',
      type: 'lost',
      title: 'Olive Waxed Canvas Commuter Backpack',
      category: 'Backpack',
      description:
        'Set my olive green waxed canvas backpack down on the bench while checking arrival times on the downtown platform at Central Station and boarded without it.',
      color: 'Olive Green',
      brandOrMarks: 'Brass zippers, yellow geometric enamel pin on front pocket',
      location: 'Central Station — Platform 2',
      timestamp: hoursAgo(11),
      reportedAt: hoursAgo(9.5),
      reporterName: 'Jordan Patel',
      reporterContact: 'jordan.patel@example.com',
      status: 'Verification Pending',
      extractedAttributes: {
        conciseTitle: 'Olive Waxed Canvas Backpack',
        category: 'Backpack',
        color: 'Olive drab green',
        material: 'Waxed canvas with leather handle trim',
        brand: 'Millican-style commuter pack',
        distinguishingFeatures: [
          'Yellow geometric hexagon enamel pin on front zipper pocket',
          'Antique brass zipper pulls',
          'Leather top carry handle',
        ],
        summary: 'Olive waxed canvas backpack with yellow pin left on a Central Station subway platform bench.',
      },
      timeline: [
        {
          id: 'tl-102-1',
          stage: 'Reported',
          title: 'Lost report filed',
          detail: 'Logged by Jordan Patel after morning commute on Platform 2.',
          timestamp: hoursAgo(9.5),
        },
        {
          id: 'tl-102-2',
          stage: 'Matched',
          title: 'Matched with FND-205 (92%)',
          detail: 'Strong visual and location correlation at Central Station.',
          timestamp: hoursAgo(9.2),
        },
        {
          id: 'tl-102-3',
          stage: 'Verification Pending',
          title: 'Ownership verification initiated',
          detail: '4 tailored owner-only questions sent to claimant.',
          timestamp: hoursAgo(8.8),
        },
      ],
    },
    {
      id: 'FND-205',
      type: 'found',
      title: 'Olive Canvas Backpack with Yellow Hexagon Pin',
      category: 'Backpack',
      description:
        'Picked up an unattended olive green waxed canvas backpack left on the dark stone bench at Central Station platform. Handed to station supervisor.',
      color: 'Olive Green',
      brandOrMarks: 'Small dark leather brand patch, yellow hexagon pin, brass zippers',
      privateDetails:
        'Main compartment holds a dog-eared paperback copy of "Dune" with a blue boarding pass bookmark, a brushed silver Lamy fountain pen, and a mint-green USB-C hub inside the top zippered pocket.',
      location: 'Central Station — Southbound Bench',
      timestamp: hoursAgo(10.5),
      reportedAt: hoursAgo(10.1),
      reporterName: 'Priya Nair',
      reporterContact: 'priya.nair@example.com',
      photoUrl: IMG_BACKPACK,
      status: 'Verification Pending',
      extractedAttributes: {
        conciseTitle: 'Olive Waxed Canvas Commuter Pack',
        category: 'Backpack',
        color: 'Olive green',
        material: 'Waxed cotton canvas and leather accents',
        brand: 'Embossed leather patch (Millican)',
        distinguishingFeatures: [
          'Bright yellow geometric hexagon enamel pin pinned to front pocket',
          'Matte antique brass zippers',
          'Curved dark brown leather top grab handle',
        ],
        summary: 'Olive waxed canvas backpack with distinctive yellow hexagon pin found at Central Station.',
      },
      timeline: [
        {
          id: 'tl-205-1',
          stage: 'Reported',
          title: 'Found item logged with photo',
          detail: 'Submitted by Priya Nair from Central Station.',
          timestamp: hoursAgo(10.1),
        },
        {
          id: 'tl-205-2',
          stage: 'Matched',
          title: 'Matched with LOST-102 (92%)',
          detail: 'Visual pin marker and station location matched.',
          timestamp: hoursAgo(9.2),
        },
        {
          id: 'tl-205-3',
          stage: 'Verification Pending',
          title: 'Awaiting claimant answers',
          detail: 'Custody details sealed until ownership is confirmed.',
          timestamp: hoursAgo(8.8),
        },
      ],
    },

    // PAIR 3: Verified (Earbuds) — ready to schedule handover & mark recovered
    {
      id: 'LOST-101',
      type: 'lost',
      title: 'Wireless Earbuds in Matte Navy Silicone Case',
      category: 'Earbuds',
      description:
        'Left my AirPods Pro charging case inside a speckled matte navy silicone cover with a matte black carabiner clipped to the side at Civic Library 3rd floor reading room.',
      color: 'Navy Blue',
      brandOrMarks: 'Speckled navy silicone sleeve, matte black D-ring carabiner',
      location: 'Civic Library — 3rd Floor Reading Room',
      timestamp: hoursAgo(18),
      reportedAt: hoursAgo(16.5),
      reporterName: 'Elena Rostova',
      reporterContact: 'elena.rostova@example.com',
      status: 'Verified',
      extractedAttributes: {
        conciseTitle: 'Navy Silicone Wireless Earbuds Case',
        category: 'Earbuds',
        color: 'Matte navy blue',
        material: 'Speckled silicone case over glossy plastic',
        brand: 'Apple AirPods Pro (2nd Gen)',
        distinguishingFeatures: [
          'Matte navy blue speckled protective sleeve',
          'Matte black metal carabiner clip attached to right loop',
          'USB-C port cutout at base',
        ],
        summary: 'Wireless earbuds in a navy speckled silicone case with black carabiner lost at Civic Library.',
      },
      timeline: [
        {
          id: 'tl-101-1',
          stage: 'Reported',
          title: 'Lost report filed',
          detail: 'Submitted by Elena Rostova for Civic Library.',
          timestamp: hoursAgo(16.5),
        },
        {
          id: 'tl-101-2',
          stage: 'Matched',
          title: 'Matched with FND-201 (96%)',
          detail: 'Exact venue and visual case match.',
          timestamp: hoursAgo(16.2),
        },
        {
          id: 'tl-101-3',
          stage: 'Verification Pending',
          title: 'Verification questions dispatched',
          detail: 'Claimant answered 4 ownership prompts.',
          timestamp: hoursAgo(15.5),
        },
        {
          id: 'tl-101-4',
          stage: 'Verified',
          title: 'Ownership verified (97% confidence)',
          detail: 'Claimant accurately identified Bluetooth pairing name, ear tip size mismatch, and engraving.',
          timestamp: hoursAgo(14.8),
        },
      ],
    },
    {
      id: 'FND-201',
      type: 'found',
      title: 'Navy Silicone Earbuds Case with Black Carabiner',
      category: 'Earbuds',
      description:
        'Found wireless earbuds in a dark navy textured silicone sleeve with a black carabiner on the long oak study desk on the 3rd floor of Civic Library.',
      color: 'Navy Blue',
      brandOrMarks: 'Speckled matte navy sleeve, black metal carabiner clip',
      privateDetails:
        'Inside case lid has laser engraving "E.R. - Cello". Left earbud has a medium tip and right earbud has a small tip. Bluetooth name shows "Elena Studio Pods".',
      location: 'Civic Library — 3rd Floor Oak Desk',
      timestamp: hoursAgo(17.4),
      reportedAt: hoursAgo(17.0),
      reporterName: 'Devon Brooks',
      reporterContact: 'devon.brooks@example.com',
      photoUrl: IMG_EARBUDS,
      status: 'Verified',
      extractedAttributes: {
        conciseTitle: 'Navy Silicone Wireless Earbuds',
        category: 'Earbuds',
        color: 'Matte navy blue with light speckles',
        material: 'Silicone protective sleeve and anodized metal clip',
        brand: 'AirPods Pro style USB-C case',
        distinguishingFeatures: [
          'Matte navy blue sleeve with fine white/blue speckle pattern',
          'Black carabiner clip attached to right eyelet',
          'USB-C bottom charging cutout',
        ],
        summary: 'Wireless earbuds in a speckled navy silicone sleeve recovered from Civic Library 3rd floor.',
      },
      timeline: [
        {
          id: 'tl-201-1',
          stage: 'Reported',
          title: 'Found item logged with photo',
          detail: 'Uploaded by Devon Brooks at Civic Library.',
          timestamp: hoursAgo(17.0),
        },
        {
          id: 'tl-201-2',
          stage: 'Matched',
          title: 'Matched with LOST-101 (96%)',
          detail: 'Matched within 30 minutes of loss report.',
          timestamp: hoursAgo(16.2),
        },
        {
          id: 'tl-201-3',
          stage: 'Verified',
          title: 'Claimant verified — ready for handover',
          detail: 'Awaiting pickup slot confirmation.',
          timestamp: hoursAgo(14.8),
        },
      ],
    },

    // PAIR 4: Recovered (Laptop) — closed case with full timeline & handover proof
    {
      id: 'LOST-098',
      type: 'lost',
      title: '14-inch Space Gray Aluminum Laptop with Mountain Sticker',
      category: 'Laptop',
      description:
        'Accidentally left my 14-inch aluminum MacBook Pro on a dark felt desk mat in the quiet room at TechHub Coworking after an evening sprint review.',
      color: 'Space Gray / Silver',
      brandOrMarks: 'Minimalist white geometric mountain line-art sticker on corner of lid',
      location: 'TechHub Coworking — 2nd Floor Quiet Room',
      timestamp: hoursAgo(38),
      reportedAt: hoursAgo(36),
      reporterName: 'Marcus Vance',
      reporterContact: 'marcus.vance@example.com',
      photoUrl: IMG_LAPTOP,
      status: 'Recovered',
      extractedAttributes: {
        conciseTitle: '14-inch Space Gray Laptop with Mountain Decal',
        category: 'Laptop',
        color: 'Space gray / dark silver',
        material: 'Anodized aluminum',
        brand: 'Apple MacBook Pro 14"',
        distinguishingFeatures: [
          'White geometric line-art mountain peak & sun sticker on outer lid edge',
          'Anodized dark silver chassis',
          'Minimal surface wear',
        ],
        summary: '14-inch space gray MacBook Pro featuring a minimalist white mountain sticker, recovered via TechHub.',
      },
      timeline: [
        {
          id: 'tl-098-1',
          stage: 'Reported',
          title: 'Lost report filed',
          detail: 'Submitted by Marcus Vance.',
          timestamp: hoursAgo(36),
        },
        {
          id: 'tl-098-2',
          stage: 'Matched',
          title: 'Matched with FND-199 (98%)',
          detail: 'Exact sticker match and TechHub floor alignment.',
          timestamp: hoursAgo(35.6),
        },
        {
          id: 'tl-098-3',
          stage: 'Verified',
          title: 'Ownership verified',
          detail: 'Serial suffix and login account hint confirmed.',
          timestamp: hoursAgo(34.5),
        },
        {
          id: 'tl-098-4',
          stage: 'Recovered',
          title: 'Item safely returned & case closed',
          detail: 'Handed over at TechHub Coworking Front Reception Lobby.',
          timestamp: hoursAgo(31.0),
        },
      ],
    },
    {
      id: 'FND-199',
      type: 'found',
      title: 'Aluminum 14-inch Laptop Left on Desk Mat',
      category: 'Laptop',
      description:
        'Secured an unattended 14-inch MacBook Pro with a white mountain outline sticker on the lid from Desk 14 in TechHub 2nd Floor Lounge.',
      color: 'Space Gray',
      brandOrMarks: 'White mountain peak line-art decal on lid corner',
      privateDetails: 'Login screen shows user "mvance" with dark topographic wallpaper; serial ends in 7K9Q.',
      location: 'TechHub Coworking — 2nd Floor Lounge',
      timestamp: hoursAgo(37.5),
      reportedAt: hoursAgo(37.1),
      reporterName: 'Sora Takahashi',
      reporterContact: 'sora.takahashi@example.com',
      photoUrl: IMG_LAPTOP,
      status: 'Recovered',
      extractedAttributes: {
        conciseTitle: '14-inch MacBook Pro with Mountain Sticker',
        category: 'Laptop',
        color: 'Space gray',
        material: 'Aluminum unibody',
        brand: 'Apple',
        distinguishingFeatures: [
          'White geometric mountain outline sticker on corner of lid',
          '14-inch slim aluminum enclosure',
        ],
        summary: 'Space gray 14-inch laptop with white mountain sticker turned in at TechHub Coworking.',
      },
      timeline: [
        {
          id: 'tl-199-1',
          stage: 'Reported',
          title: 'Found laptop secured',
          detail: 'Logged by Sora Takahashi.',
          timestamp: hoursAgo(37.1),
        },
        {
          id: 'tl-199-2',
          stage: 'Matched',
          title: 'Matched with LOST-098 (98%)',
          detail: 'Immediate match on decal and venue.',
          timestamp: hoursAgo(35.6),
        },
        {
          id: 'tl-199-3',
          stage: 'Recovered',
          title: 'Returned to owner Marcus Vance',
          detail: 'Case closed after ID check at TechHub Lobby.',
          timestamp: hoursAgo(31.0),
        },
      ],
    },

    // OPEN / UNMATCHED ITEMS (Ready for live demo matching!)
    {
      id: 'FND-211',
      type: 'found',
      title: 'Car Key Fob & Brass Keys on Braided Leather Strap',
      category: 'Keys',
      description:
        'Found a matte black 3-button car key fob and three keys (two brass, one silver) attached to a braided tan leather keychain strap with a brass clasp resting on a granite bench in Northside Park.',
      color: 'Tan & Matte Black',
      brandOrMarks: 'Braided tan leather strap with riveted stud, brass swivel clip, 3-button black fob',
      privateDetails:
        'The matte black fob is for a Subaru (emblem slightly faded on back). Tucked on the split ring is a tiny weathered brass tag engraved "Biscuit" and a 4-digit gym locker tag "#412".',
      location: 'Northside Park — South Granite Bench',
      timestamp: hoursAgo(2.2),
      reportedAt: hoursAgo(1.9),
      reporterName: 'Hannah Alvarez',
      reporterContact: 'hannah.alvarez@example.com',
      photoUrl: IMG_KEYS,
      status: 'Reported',
      extractedAttributes: {
        conciseTitle: 'Car Key Fob with Braided Leather Strap',
        category: 'Keys',
        color: 'Tan leather, matte black fob, brass keys',
        material: 'Braided leather, matte polymer, brass',
        brand: 'Unmarked 3-button remote fob',
        distinguishingFeatures: [
          'Thick braided tan leather lanyard with oxidized metal snap rivet',
          'Brass trigger clasp holding 2 brass keys and 1 silver key',
          'Matte black side-button car key fob',
        ],
        summary: 'Set of car and house keys on a braided tan leather strap found on a granite bench in Northside Park.',
      },
      timeline: [
        {
          id: 'tl-211-1',
          stage: 'Reported',
          title: 'Found keys logged with photo',
          detail: 'Submitted by Hannah Alvarez at Northside Park. Ready for matching.',
          timestamp: hoursAgo(1.9),
        },
      ],
    },
    {
      id: 'FND-212',
      type: 'found',
      title: 'Titanium Smartphone in Sage Green MagSafe Case',
      category: 'Phone',
      description:
        'Picked up a dark titanium smartphone face-down on the terrazzo coffee counter at Bistro Terrazzo. It is in a muted sage green matte silicone case with a dark gray MagSafe ring on the back.',
      color: 'Sage Green / Dark Titanium',
      brandOrMarks: 'Matte sage silicone MagSafe case, dark titanium frame',
      privateDetails:
        'Lockscreen photo shows a golden retriever sitting in the front of a red kayak on a mountain lake. Screen protector has a tiny chip on the bottom-left corner. Two missed calls from "Mom".',
      location: 'Bistro Terrazzo, Civic Plaza',
      timestamp: hoursAgo(3.1),
      reportedAt: hoursAgo(2.7),
      reporterName: 'Omar Haddad',
      reporterContact: 'omar.haddad@example.com',
      photoUrl: IMG_PHONE,
      status: 'Reported',
      extractedAttributes: {
        conciseTitle: 'Smartphone in Sage Green Silicone Case',
        category: 'Phone',
        color: 'Muted sage green case, dark titanium body',
        material: 'Matte silicone and brushed titanium',
        brand: 'iPhone Pro (MagSafe compatible)',
        distinguishingFeatures: [
          'Muted sage green matte silicone case',
          'Visible dark gray circular magnetic ring on back',
          'Dark titanium side rails',
        ],
        summary: 'Dark titanium smartphone in a sage green MagSafe case found on the counter at Bistro Terrazzo.',
      },
      timeline: [
        {
          id: 'tl-212-1',
          stage: 'Reported',
          title: 'Found phone logged with photo',
          detail: 'Submitted by Omar Haddad at Bistro Terrazzo. Ready for matching.',
          timestamp: hoursAgo(2.7),
        },
      ],
    },
    {
      id: 'LOST-107',
      type: 'lost',
      title: 'Compact Matte Black Umbrella with Cedar Crook Handle',
      category: 'Umbrella',
      description:
        'Left my compact matte black automatic folding umbrella with a curved light-cedar wooden crook handle and brass collar ring on the waiting bench at Riverfront Ferry Pier 3 during the afternoon drizzle.',
      color: 'Matte Black & Natural Cedar',
      brandOrMarks: 'Curved wooden crook handle, small brass collar ring, woven wrist cord',
      location: 'Riverfront Ferry Terminal — Pier 3',
      timestamp: hoursAgo(6.5),
      reportedAt: hoursAgo(5.8),
      reporterName: 'Clara Lindqvist',
      reporterContact: 'clara.lindqvist@example.com',
      status: 'Reported',
      extractedAttributes: {
        conciseTitle: 'Black Folding Umbrella with Cedar Handle',
        category: 'Umbrella',
        color: 'Matte black canopy, natural cedar wood handle',
        material: 'Waterproof pongee fabric, cedar wood, brass',
        brand: 'Davek / Fulton-style compact',
        distinguishingFeatures: [
          'Curved light-cedar wooden crook handle',
          'Small brass ring collar below shaft',
          'Black woven wrist loop',
        ],
        summary: 'Matte black compact umbrella with a curved cedar wood handle lost at Riverfront Ferry Pier 3.',
      },
      timeline: [
        {
          id: 'tl-107-1',
          stage: 'Reported',
          title: 'Lost report filed',
          detail: 'Submitted by Clara Lindqvist for Riverfront Ferry Terminal.',
          timestamp: hoursAgo(5.8),
        },
      ],
    },
  ];

  const matches: MatchRecord[] = [
    {
      id: 'MCH-401',
      lostItemId: 'LOST-104',
      foundItemId: 'FND-208',
      overallConfidence: 94,
      visualAttributeScore: 95,
      descriptionScore: 93,
      timeProximityScore: 91,
      locationProximityScore: 98,
      explanation:
        'Both reports describe a heavily worn dark espresso leather bifold wallet with contrast edge stitching at the exact same window seating area inside Alder Roasters Cafe within a 45-minute window.',
      sharedClues: [
        'Exact venue match: Alder Roasters Cafe, Market St',
        'Espresso brown full-grain leather bifold style',
        'Weathered corner patina and stitched border',
        'Found 42 minutes after estimated loss time',
      ],
      discrepancies: [],
      createdAt: hoursAgo(4.0),
      matchTimeMinutes: 14,
    },
    {
      id: 'MCH-402',
      lostItemId: 'LOST-102',
      foundItemId: 'FND-205',
      overallConfidence: 92,
      visualAttributeScore: 96,
      descriptionScore: 90,
      timeProximityScore: 94,
      locationProximityScore: 89,
      explanation:
        'Distinctive yellow geometric enamel pin on the front pocket of an olive waxed canvas backpack with brass zippers strongly links the Central Station lost report to the recovered pack.',
      sharedClues: [
        'Olive green waxed canvas commuter silhouette',
        'Yellow geometric hexagon enamel pin on front pocket',
        'Matte brass zippers & Central Station platform bench',
      ],
      discrepancies: ['Lost report cites Platform 2; found report cites Southbound Bench (same concourse)'],
      createdAt: hoursAgo(9.2),
      matchTimeMinutes: 18,
      verification: {
        createdAt: hoursAgo(8.8),
        evaluatorRubric:
          'True owner should know items inside the main compartment and top pocket: a paperback copy of "Dune" (with a blue boarding pass bookmark), a silver Lamy fountain pen, and a mint-green USB-C hub.',
        questions: [
          {
            id: 'q-bp-1',
            prompt: 'Which book (title and format) is stored inside the main compartment, and what is being used as a bookmark inside it?',
            focusArea: 'Interior contents',
          },
          {
            id: 'q-bp-2',
            prompt: 'Describe any writing instrument currently kept in the backpack (type, brand if known, and color).',
            focusArea: 'Personal accessories',
          },
          {
            id: 'q-bp-3',
            prompt: 'What small electronic adapter or accessory is stored in the top zippered pocket, and what color is it?',
            focusArea: 'Hidden compartment item',
          },
          {
            id: 'q-bp-4',
            prompt: 'Approximately what time did you set the backpack down at Central Station, and which line were you boarding?',
            focusArea: 'Loss timeline context',
          },
        ],
        answers: {},
      },
    },
    {
      id: 'MCH-403',
      lostItemId: 'LOST-101',
      foundItemId: 'FND-201',
      overallConfidence: 96,
      visualAttributeScore: 97,
      descriptionScore: 95,
      timeProximityScore: 94,
      locationProximityScore: 99,
      explanation:
        'Speckled matte navy silicone sleeve with matte black carabiner found on the 3rd floor reading desk of Civic Library within 36 minutes of Elena Rostova reporting them missing.',
      sharedClues: [
        'Civic Library 3rd Floor exact room match',
        'Speckled matte navy silicone protective case',
        'Matte black carabiner attached to side loop',
      ],
      discrepancies: [],
      createdAt: hoursAgo(16.2),
      matchTimeMinutes: 19,
      verification: {
        createdAt: hoursAgo(15.5),
        evaluatorRubric:
          'Laser engraving "E.R. - Cello" inside lid; mismatched ear tips (medium left, small right); Bluetooth name "Elena Studio Pods".',
        questions: [
          {
            id: 'q-eb-1',
            prompt: 'Is there any custom engraving or text inside the charging case lid? If so, what does it say?',
            focusArea: 'Hidden engraving',
          },
          {
            id: 'q-eb-2',
            prompt: 'What custom Bluetooth device name appears when these earbuds connect to a phone?',
            focusArea: 'Digital identifier',
          },
          {
            id: 'q-eb-3',
            prompt: 'Are both silicone ear tips the same size, or is there a specific difference between the left and right tips?',
            focusArea: 'Physical wear/customization',
          },
        ],
        answers: {
          'q-eb-1': 'Yes, it is laser engraved "E.R. - Cello" on the inside lid.',
          'q-eb-2': 'Elena Studio Pods',
          'q-eb-3': 'They are mismatched — medium tip on the left bud and small tip on the right.',
        },
        evaluation: {
          verdict: 'verified',
          confidenceScore: 97,
          reasoning:
            'All three private identifiers align cleanly with the custody record, including the interior customization, digital pairing name, and specific physical tip configuration.',
          evaluatedAt: hoursAgo(14.8),
        },
      },
    },
    {
      id: 'MCH-404',
      lostItemId: 'LOST-098',
      foundItemId: 'FND-199',
      overallConfidence: 98,
      visualAttributeScore: 99,
      descriptionScore: 97,
      timeProximityScore: 96,
      locationProximityScore: 99,
      explanation:
        'Space gray 14-inch MacBook Pro featuring an identical white geometric mountain decal recovered from the 2nd floor of TechHub Coworking.',
      sharedClues: [
        'White minimalist mountain line-art sticker on top corner',
        'TechHub Coworking 2nd floor location',
        '14-inch space gray aluminum chassis',
      ],
      discrepancies: [],
      createdAt: hoursAgo(35.6),
      matchTimeMinutes: 24,
      verification: {
        createdAt: hoursAgo(35.0),
        evaluatorRubric: 'Username "mvance", serial suffix 7K9Q, dark topographic wallpaper.',
        questions: [
          {
            id: 'q-lp-1',
            prompt: 'What is the short username displayed on the login screen?',
            focusArea: 'System login',
          },
          {
            id: 'q-lp-2',
            prompt: 'Provide the last four characters of the device serial number.',
            focusArea: 'Hardware identifier',
          },
        ],
        answers: {
          'q-lp-1': 'mvance',
          'q-lp-2': '7K9Q',
        },
        evaluation: {
          verdict: 'verified',
          confidenceScore: 99,
          reasoning: 'Hardware identifier and login profile details match the secured unit with high certainty.',
          evaluatedAt: hoursAgo(34.5),
        },
      },
      handover: {
        pickupLocation: 'TechHub Coworking — Front Reception Lobby',
        pickupTime: hoursAgo(31.5),
        notes: 'Verified photo ID at front desk; signed custody release.',
        scheduledAt: hoursAgo(33.5),
        completedAt: hoursAgo(31.0),
      },
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'ntf-1',
      kind: 'match',
      title: 'High-Confidence Match Found (94%)',
      message: 'LOST-104 (Dark Brown Leather Wallet) matched with FND-208 at Alder Roasters Cafe. Ready to initiate ownership verification.',
      timestamp: hoursAgo(4.0),
      read: false,
      relatedItemId: 'LOST-104',
      relatedMatchId: 'MCH-401',
    },
    {
      id: 'ntf-2',
      kind: 'verification',
      title: 'Ownership Verification Requested',
      message: '4 owner-only verification questions were generated for Match MCH-402 (Olive Waxed Canvas Backpack). Awaiting claimant response.',
      timestamp: hoursAgo(8.8),
      read: false,
      relatedItemId: 'LOST-102',
      relatedMatchId: 'MCH-402',
    },
    {
      id: 'ntf-3',
      kind: 'approval',
      title: 'Claim Approved — Ready for Handover',
      message: 'Elena Rostova passed ownership verification (97% confidence) for FND-201 (Navy Silicone Earbuds). Schedule a safe pickup zone.',
      timestamp: hoursAgo(14.8),
      read: false,
      relatedItemId: 'LOST-101',
      relatedMatchId: 'MCH-403',
    },
    {
      id: 'ntf-4',
      kind: 'recovery',
      title: 'Case Closed — Item Recovered',
      message: 'LOST-098 / FND-199 (14-inch Laptop) successfully returned to Marcus Vance at TechHub Coworking Front Reception Lobby.',
      timestamp: hoursAgo(31.0),
      read: true,
      relatedItemId: 'LOST-098',
      relatedMatchId: 'MCH-404',
    },
  ];

  return { reports, matches, notifications };
}

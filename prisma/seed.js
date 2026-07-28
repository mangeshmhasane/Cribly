const { PrismaClient } = require("@prisma/client");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const prisma = new PrismaClient();

const PASSWORD_SALT = "pg-finder-dev-salt";
const OWNER_COUNT = 50;
const PROPERTIES_PER_DESTINATION = 10;
const LEADS_PER_PROPERTY = 25;

function hashPassword(password) {
  return crypto.createHash("sha256").update(`${PASSWORD_SALT}:${password}`).digest("hex");
}

function pad(value, size = 3) {
  return String(value).padStart(size, "0");
}

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toPhone(prefix, index) {
  return `${prefix}${String(index).padStart(8, "0")}`.slice(0, 10);
}

const adminUsers = [
  {
    id: "seed_admin_1",
    name: "Asha Admin",
    email: "admin@cribly.in",
    passwordHash: hashPassword("empire@123"),
    role: "SUPER_ADMIN",
    status: "ACTIVE",
  },
  {
    id: "seed_admin_2",
    name: "Neha Verma",
    email: "operations@cribly.in",
    passwordHash: hashPassword("empire@123"),
    role: "OPERATIONS",
    status: "ACTIVE",
  },
  {
    id: "seed_admin_3",
    name: "Arjun Mehta",
    email: "support@cribly.in",
    passwordHash: hashPassword("empire@123"),
    role: "SUPPORT",
    status: "ACTIVE",
  },
];

const destinations = [
  {
    city: "Mumbai",
    localities: [
      "Andheri West",
      "Powai",
      "Bandra East",
      "Goregaon",
      "Thane West",
      "Vikhroli",
      "Malad",
      "Lower Parel",
      "Navi Mumbai",
      "Chembur",
    ],
    landmarks: ["Infiniti Mall", "Hiranandani Gardens", "BKC", "NESCO", "Viviana Mall"],
    pincodeBase: 400050,
  },
  {
    city: "Bengaluru",
    localities: [
      "Whitefield",
      "Koramangala",
      "Electronic City",
      "Marathahalli",
      "Indiranagar",
      "HSR Layout",
      "Manyata Tech Park",
      "Bellandur",
      "BTM Layout",
      "Hebbal",
    ],
    landmarks: ["ITPL", "Forum Mall", "Infosys Gate", "Outer Ring Road", "Embassy Tech Village"],
    pincodeBase: 560030,
  },
  {
    city: "Pune",
    localities: [
      "Hinjewadi",
      "Baner",
      "Kharadi",
      "Wakad",
      "Viman Nagar",
      "Kothrud",
      "Magarpatta",
      "Aundh",
      "Hadapsar",
      "Shivaji Nagar",
    ],
    landmarks: ["Rajiv Gandhi Infotech Park", "Balewadi High Street", "EON IT Park", "Phoenix Marketcity", "Amanora Mall"],
    pincodeBase: 411001,
  },
  {
    city: "Hyderabad",
    localities: [
      "Gachibowli",
      "Hitech City",
      "Madhapur",
      "Kondapur",
      "Financial District",
      "Kukatpally",
      "Ameerpet",
      "Begumpet",
      "Manikonda",
      "Nanakramguda",
    ],
    landmarks: ["DLF Cyber City", "Mindspace IT Park", "Image Gardens", "Botanical Garden", "Q City"],
    pincodeBase: 500030,
  },
  {
    city: "Delhi NCR",
    localities: [
      "Gurugram Sector 44",
      "Noida Sector 62",
      "Saket",
      "Laxmi Nagar",
      "Karol Bagh",
      "Dwarka",
      "Greater Noida",
      "Rohini",
      "Rajouri Garden",
      "Faridabad",
    ],
    landmarks: ["Cyber Hub", "Noida Electronic City", "Select Citywalk", "Connaught Place", "Worldmark"],
    pincodeBase: 110030,
  },
];

const firstNames = [
  "Amit",
  "Rahul",
  "Priya",
  "Neha",
  "Suresh",
  "Pooja",
  "Rohit",
  "Ananya",
  "Imran",
  "Karan",
  "Divya",
  "Vikram",
  "Manisha",
  "Nikhil",
  "Sneha",
  "Arjun",
  "Ritika",
  "Meera",
  "Aditya",
  "Varun",
];

const lastNames = [
  "Patel",
  "Sharma",
  "Reddy",
  "Verma",
  "Yadav",
  "Singh",
  "Mehta",
  "Rao",
  "Shaikh",
  "Malhotra",
  "Kapoor",
  "Joshi",
  "Iyer",
  "Jain",
  "Nair",
  "Pawar",
  "Das",
  "Kulkarni",
  "Gupta",
  "Bose",
];

const businessPrefixes = [
  "Sai",
  "Urban",
  "Green",
  "Prime",
  "Comfort",
  "Elite",
  "Metro",
  "Skyline",
  "Lotus",
  "Casa",
];

const businessSuffixes = [
  "Residency",
  "Living",
  "Stays",
  "Co-Living",
  "Hostels",
  "Nest",
  "Homes",
  "Comfort",
  "House",
  "PG",
];

const amenities = [
  ["attached-washroom", "Attached washroom", "Room"],
  ["bed-mattress", "Bed + Mattress", "Room"],
  ["cupboard", "Cupboard", "Room"],
  ["tv", "TV", "Room"],
  ["fridge-in-room", "Fridge in the room", "Room"],
  ["common-fridge", "Fridge common", "Appliances"],
  ["dustbin", "Dustbin", "Room"],
  ["laundry-bag", "Laundry bag", "Room"],
  ["shoe-rack", "Shoe rack", "Room"],
  ["water-dispenser", "Water dispenser", "Utilities"],
  ["washing-machine", "Washing machine", "Laundry"],
  ["study-table", "Study table", "Room"],
  ["wifi", "WiFi", "Connectivity"],
  ["hot-water", "Hot water", "Utilities"],
  ["power-backup", "Power backup", "Utilities"],
  ["housekeeping", "Housekeeping", "Services"],
  ["laundry", "Laundry", "Services"],
  ["food", "Food", "Services"],
  ["security", "24/7 Security", "Safety"],
  ["cctv", "CCTV", "Safety"],
  ["gym", "Gym", "Lifestyle"],
  ["workspace", "Work space", "Services"],
  ["terrace", "Terrace", "Lifestyle"],
  ["games", "Games", "Lifestyle"],
  ["cafeteria", "Cafeteria", "Food"],
  ["parking", "Parking", "Transport"],
  ["bike-parking", "Bike parking", "Transport"],
  ["lift", "Lift", "Building"],
];

const roomTypes = ["SINGLE", "DOUBLE", "TRIPLE", "FOUR_SHARING", "FOUR_PLUS"];
const genders = ["MALE", "FEMALE", "UNISEX", "UNISEX"];
const propertyTypes = ["PG", "HOSTEL", "CO_LIVING", "PG"];
const propertyStatuses = ["APPROVED", "APPROVED", "APPROVED", "APPROVED", "PENDING_REVIEW", "DRAFT", "REJECTED"];
const ownerStatuses = ["VERIFIED", "VERIFIED", "UNDER_REVIEW", "PENDING", "VERIFIED", "REJECTED"];
const ownerPlans = ["FREE", "STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"];
const billingCycles = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"];
const planPrices = {
  FREE: { MONTHLY: 0, QUARTERLY: 0, HALF_YEARLY: 0, YEARLY: 0 },
  STARTER: { MONTHLY: 999, QUARTERLY: 2999, HALF_YEARLY: 5999, YEARLY: 11999 },
  GROWTH: { MONTHLY: 1999, QUARTERLY: 5999, HALF_YEARLY: 11999, YEARLY: 23999 },
  PREMIUM: { MONTHLY: 3499, QUARTERLY: 10499, HALF_YEARLY: 20999, YEARLY: 41999 },
  ENTERPRISE: { MONTHLY: 9999, QUARTERLY: 29999, HALF_YEARLY: 59999, YEARLY: 119999 },
};
const planPropertyLimits = {
  FREE: 1,
  STARTER: 1,
  GROWTH: 1,
  PREMIUM: 2,
  ENTERPRISE: 5,
};
const billingCycleMonths = {
  MONTHLY: 1,
  QUARTERLY: 3,
  HALF_YEARLY: 6,
  YEARLY: 12,
};
const leadStatuses = ["NEW", "CONTACTED", "VISIT_SCHEDULED", "BOOKED", "CONVERTED", "LOST", "ASSIGNED", "CLOSED", "SPAM"];
const leadTypes = ["PROPERTY_INQUIRY", "CALLBACK_REQUEST", "VISIT_REQUEST", "PROPERTY_INQUIRY", "REQUEST_PG"];
const seekerOccupations = ["Student", "Software Engineer", "Analyst", "Designer", "Intern", "Sales Executive"];

function getPlanDiscount(serial, baseAmount) {
  if (serial % 10 === 0) {
    return { discountType: "PERCENT", discountValue: 10, discountAmount: Math.round(baseAmount * 0.1) };
  }

  if (serial % 7 === 0) {
    return { discountType: "FIXED", discountValue: Math.min(baseAmount, 500), discountAmount: Math.min(baseAmount, 500) };
  }

  return { discountType: "NONE", discountValue: 0, discountAmount: 0 };
}

function addMonths(date, months) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function buildOwners() {
  return Array.from({ length: OWNER_COUNT }, (_, index) => {
    const serial = index + 1;
    const firstName = firstNames[index % firstNames.length];
    const lastName = lastNames[(index * 3) % lastNames.length];
    const name = `${firstName} ${lastName}`;
    const businessName = `${businessPrefixes[index % businessPrefixes.length]} ${businessSuffixes[(index * 2) % businessSuffixes.length]} ${pad(serial, 2)}`;
    const plan = ownerPlans[index % ownerPlans.length];
    const billingCycle = billingCycles[index % billingCycles.length];
    const baseAmount = planPrices[plan][billingCycle];
    const discount = getPlanDiscount(serial, baseAmount);

    return {
      serial,
      userId: `seed_owner_user_${pad(serial)}`,
      ownerId: `seed_owner_profile_${pad(serial)}`,
      name,
      email: serial === 1 ? "owner1@cribly.in" : `owner${pad(serial)}@cribly.in`,
      phone: toPhone("98", serial),
      password: serial === 1 ? "owner1@123" : `owner${pad(serial)}@123`,
      businessName,
      displayName: businessName,
      contactName: name,
      contactPhone: toPhone("98", serial),
      verificationStatus: ownerStatuses[index % ownerStatuses.length],
      plan,
      billingCycle,
      propertyLimit: planPropertyLimits[plan],
      whatsappLeadAccess: plan === "GROWTH" || plan === "PREMIUM" || plan === "ENTERPRISE",
      leadExportAccess: plan === "GROWTH" || plan === "PREMIUM" || plan === "ENTERPRISE",
      planBaseAmount: baseAmount,
      planDiscountAmount: discount.discountAmount,
      planFinalAmount: Math.max(baseAmount - discount.discountAmount, 0),
      discountType: discount.discountType,
      discountValue: discount.discountValue,
    };
  });
}

const ownerSeeds = buildOwners();

function buildReceiptNumber(prefix, serial) {
  return `CRB-${prefix}-${pad(serial, 4)}`;
}

function buildFoodMenu(index) {
  const breakfast = [
    ["Poha", "Tea", "Banana"],
    ["Idli", "Sambar", "Coconut chutney"],
    ["Upma", "Coffee", "Boiled egg"],
    ["Aloo paratha", "Curd", "Pickle"],
  ];
  const lunch = [
    ["Dal tadka", "Rice", "Chapati", "Seasonal sabzi"],
    ["Rajma", "Rice", "Curd", "Salad"],
    ["Veg pulao", "Raita", "Papad"],
    ["Chole", "Jeera rice", "Chapati"],
  ];
  const dinner = [
    ["Paneer masala", "Chapati", "Jeera rice"],
    ["Egg curry", "Rice", "Green salad"],
    ["Aloo gobi", "Dal fry", "Chapati"],
    ["Veg noodles", "Manchurian", "Soup"],
  ];
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

  return Object.fromEntries(
    days.map((day, dayIndex) => [
      day,
      {
        breakfast: {
          time: "07:30 - 10:00",
          items: breakfast[(index + dayIndex) % breakfast.length],
        },
        lunch: {
          time: "12:30 - 15:00",
          items: lunch[(index + dayIndex) % lunch.length],
        },
        dinner: {
          time: "19:30 - 22:00",
          items: dinner[(index + dayIndex) % dinner.length],
        },
      },
    ]),
  );
}

function getAmenitySlugs(index) {
  const common = [
    "wifi",
    "bed-mattress",
    "cupboard",
    "washing-machine",
    "water-dispenser",
    "housekeeping",
    "food",
    "security",
    "cctv",
    "power-backup",
  ];
  const optionalSets = [
    ["attached-washroom", "tv", "fridge-in-room", "study-table", "gym", "parking"],
    ["common-fridge", "hot-water", "laundry", "workspace", "terrace", "lift"],
    ["dustbin", "laundry-bag", "shoe-rack", "cafeteria", "games", "bike-parking"],
  ];

  return [...new Set([...common, ...optionalSets[index % optionalSets.length]])];
}

function getRoomTypes(index, baseRent) {
  return roomTypes.slice(0, 3 + (index % 3)).map((sharingType, roomIndex) => ({
    sharingType,
    displayName: sharingType
      .replace("FOUR_PLUS", "4+")
      .replace("FOUR_SHARING", "4")
      .replace("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    monthlyRent: baseRent + (roomTypes.length - roomIndex) * 1400,
    depositAmount: baseRent + (roomTypes.length - roomIndex) * 1000,
    totalBeds: 4 + roomIndex * 4 + (index % 4),
    availableBeds: 1 + ((index + roomIndex) % 4),
    hasAttachedBath: roomIndex < 2,
    hasAc: index % 2 === 0 || roomIndex === 0,
    foodIncluded: true,
  }));
}

function getRules(index) {
  const allowCouple = index % 5 === 0;

  return [
    { title: "Curfew time", description: index % 2 === 0 ? "11:00 PM" : "No strict curfew" },
    { title: "Unmarried couple allowed", description: allowCouple ? "Allowed" : "Not allowed" },
    { title: "Visitors allowed", description: index % 3 === 0 ? "Not allowed" : "Allowed" },
    { title: "Guests allowed", description: index % 4 === 0 ? "Not allowed" : "Allowed" },
    { title: "Smoking allowed", description: index % 7 === 0 ? "Allowed" : "Not allowed" },
    { title: "Alcohol allowed", description: index % 8 === 0 ? "Allowed" : "Not allowed" },
    { title: "Pets allowed", description: index % 6 === 0 ? "Allowed" : "Not allowed" },
    { title: "Outsiders allowed", description: index % 2 === 0 ? "Allowed" : "Not allowed" },
    {
      title: "Additional rules",
      description: "Maintain quiet hours after 10 PM and keep common areas clean.",
    },
  ];
}

const propertyPhotoUrls = [
  "https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/7167067/pexels-photo-7167067.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/7214167/pexels-photo-7214167.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/4907188/pexels-photo-4907188.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/6580227/pexels-photo-6580227.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/7535031/pexels-photo-7535031.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/6585762/pexels-photo-6585762.jpeg?auto=compress&cs=tinysrgb&w=1200",
  "https://images.pexels.com/photos/7061662/pexels-photo-7061662.jpeg?auto=compress&cs=tinysrgb&w=1200",
];

function propertyPhotoUrl(index, photoIndex) {
  return propertyPhotoUrls[(index * 3 + photoIndex) % propertyPhotoUrls.length];
}

function buildProperties() {
  const properties = [];

  destinations.forEach((destination, destinationIndex) => {
    destination.localities.slice(0, PROPERTIES_PER_DESTINATION).forEach((locality, localityIndex) => {
      const globalIndex = destinationIndex * PROPERTIES_PER_DESTINATION + localityIndex;
      const owner = ownerSeeds[globalIndex];
      const status = propertyStatuses[globalIndex % propertyStatuses.length];
      const baseRent = 7200 + destinationIndex * 900 + localityIndex * 450;
      const title = `${businessPrefixes[globalIndex % businessPrefixes.length]} ${locality} ${businessSuffixes[(globalIndex + 2) % businessSuffixes.length]}`;
      const selectedRoomTypes = getRoomTypes(globalIndex, baseRent);
      const rents = selectedRoomTypes.map((roomType) => roomType.monthlyRent);
      const totalBeds = selectedRoomTypes.reduce((sum, roomType) => sum + roomType.totalBeds, 0);
      const availableBeds = selectedRoomTypes.reduce((sum, roomType) => sum + roomType.availableBeds, 0);
      const landmark = destination.landmarks[localityIndex % destination.landmarks.length];

      properties.push({
        id: `seed_property_${pad(globalIndex + 1)}`,
        ownerId: owner.ownerId,
        owner,
        title,
        slug: slugify(`${title}-${destination.city}`),
        description: `${title} is a CRIBLY demo listing in ${locality}, ${destination.city}. It includes verified room inventory, owner KYC, food menu, services, photos, and seeded leads for dashboard testing.`,
        propertyType: propertyTypes[globalIndex % propertyTypes.length],
        genderAllowed: genders[globalIndex % genders.length],
        status,
        city: destination.city,
        locality,
        address: `${100 + localityIndex}, ${locality} Main Road, near ${landmark}`,
        landmark,
        nearbyLocationNote: `${1 + (localityIndex % 4)}.${globalIndex % 9} km drive to ${landmark}`,
        pincode: String(destination.pincodeBase + localityIndex),
        latitude: 12.9 + destinationIndex * 0.12 + localityIndex * 0.002,
        longitude: 77.5 + destinationIndex * 0.09 + localityIndex * 0.002,
        minPrice: Math.min(...rents),
        maxPrice: Math.max(...rents),
        depositAmount: Math.min(...rents),
        maintenanceAmount: localityIndex % 3 === 0 ? 1500 : 800,
        electricityChargeType: localityIndex % 2 === 0 ? "EXTRA_ACTUAL" : "INCLUDED",
        foodChargeType: localityIndex % 4 === 0 ? "EXTRA_FIXED" : "INCLUDED",
        foodChargeAmount: localityIndex % 4 === 0 ? 3500 : null,
        foodMenu: buildFoodMenu(globalIndex),
        noticePeriodDays: [10, 15, 20, 30][globalIndex % 4],
        lockInPeriodDays: globalIndex % 3 === 0 ? 90 : null,
        totalBeds,
        availableBeds,
        contactName: owner.contactName,
        contactPhone: owner.contactPhone,
        whatsappPhone: owner.contactPhone,
        isVerified: status === "APPROVED",
        isFeatured: status === "APPROVED" && globalIndex % 5 === 0,
        approvedAt: status === "APPROVED" ? new Date(Date.now() - (globalIndex + 1) * 86400000) : null,
        rejectedReason:
          status === "REJECTED"
            ? "Please upload clearer bedroom photos and confirm food/service details."
            : null,
        amenitySlugs: getAmenitySlugs(globalIndex),
        roomTypes: selectedRoomTypes,
        rules: getRules(globalIndex),
        images: Array.from({ length: 10 }, (_, photoIndex) => ({
          url: propertyPhotoUrl(globalIndex, photoIndex),
          altText: `${title} photo ${photoIndex + 1}`,
          sortOrder: photoIndex,
          isPrimary: photoIndex === 0,
        })),
      });
    });
  });

  return properties;
}

function buildSeeker(propertyIndex, leadIndex, property) {
  const serial = propertyIndex * LEADS_PER_PROPERTY + leadIndex + 1;
  const firstName = firstNames[(serial + 5) % firstNames.length];
  const lastName = lastNames[(serial + 7) % lastNames.length];

  return {
    id: `seed_seeker_user_${pad(serial, 4)}`,
    name: `${firstName} ${lastName}`,
    email: `seeker${pad(serial, 4)}@cribly.in`,
    phone: toPhone("87", serial),
    role: "SEEKER",
    status: "ACTIVE",
    gender: ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"][serial % 4],
    state: property.city === "Delhi NCR" ? "Delhi" : property.city,
    city: property.city,
    occupation: seekerOccupations[serial % seekerOccupations.length],
    preferredSharingType: roomTypes[serial % roomTypes.length],
  };
}

function buildCredentialsCsv() {
  const header = [
    "owner_serial",
    "owner_user_id",
    "owner_profile_id",
    "name",
    "email",
    "phone",
    "password",
    "assigned_property_id",
    "assigned_city",
    "assigned_locality",
  ];
  const rows = ownerSeeds.map((owner, index) => {
    const property = buildProperties()[index];

    return [
      owner.serial,
      owner.userId,
      owner.ownerId,
      owner.name,
      owner.email,
      owner.phone,
      owner.password,
      property.id,
      property.city,
      property.locality,
    ];
  });

  return [header, ...rows]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

async function resetDatabase() {
  await prisma.auditLog.deleteMany();
  await prisma.review.deleteMany();
  await prisma.savedProperty.deleteMany();
  await prisma.visitBooking.deleteMany();
  await prisma.leadNote.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.ownerDocument.deleteMany();
  await prisma.ownerPackageRequest.deleteMany();
  await prisma.propertyAmenity.deleteMany();
  await prisma.propertyRule.deleteMany();
  await prisma.propertyRoomType.deleteMany();
  await prisma.propertyVideo.deleteMany();
  await prisma.propertyImage.deleteMany();
  await prisma.property.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.ownerProfile.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.user.deleteMany();
}

async function seedAdminUsers() {
  await prisma.adminUser.createMany({ data: adminUsers });
}

async function seedOwners() {
  for (const owner of ownerSeeds) {
    await prisma.user.create({
      data: {
        id: owner.userId,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        passwordHash: hashPassword(owner.password),
        role: "OWNER",
        status: "ACTIVE",
        ownerProfile: {
          create: {
            id: owner.ownerId,
            displayName: owner.displayName,
            businessName: owner.businessName,
            contactName: owner.contactName,
            contactPhone: owner.contactPhone,
            contactEmail: owner.email,
            verificationStatus: owner.verificationStatus,
            plan: owner.plan,
            propertyLimit: owner.propertyLimit,
            whatsappLeadAccess: owner.whatsappLeadAccess,
            leadExportAccess: owner.leadExportAccess,
            billingCycle: owner.billingCycle,
            planBaseAmount: owner.planBaseAmount,
            planDiscountAmount: owner.planDiscountAmount,
            planFinalAmount: owner.planFinalAmount,
            discountType: owner.discountType,
            discountValue: owner.discountValue,
            discountNote: owner.planDiscountAmount > 0 ? "Seed discount for demo revenue workflow." : null,
            planStartedAt: owner.plan === "FREE" ? null : new Date(Date.now() - 20 * 86400000),
            planExpiresAt:
              owner.plan === "FREE"
                ? null
                : owner.serial % 13 === 0
                  ? new Date(Date.now() - 2 * 86400000)
                  : owner.serial % 8 === 0
                    ? new Date(Date.now() + 7 * 86400000)
                    : addMonths(
                        new Date(Date.now() - 20 * 86400000),
                        billingCycleMonths[owner.billingCycle],
                      ),
            verifiedAt: owner.verificationStatus === "VERIFIED" ? new Date(Date.now() - 10 * 86400000) : null,
          },
        },
      },
    });
  }
}

async function seedAmenities() {
  await prisma.amenity.createMany({
    data: amenities.map(([slug, name, category]) => ({
      slug,
      name,
      category,
    })),
  });

  const createdAmenities = await prisma.amenity.findMany();
  return new Map(createdAmenities.map((amenity) => [amenity.slug, amenity.id]));
}

async function seedOwnerDocumentsAndPackages() {
  const documentTypes = ["ID_PROOF", "ADDRESS_PROOF", "BUSINESS_PROOF", "PROPERTY_PROOF"];

  for (const [ownerIndex, owner] of ownerSeeds.entries()) {
    for (const [documentIndex, documentType] of documentTypes.entries()) {
      const needsReview = ["PENDING", "UNDER_REVIEW"].includes(owner.verificationStatus);
      const isRejected = owner.verificationStatus === "REJECTED";
      const status = isRejected
        ? "REJECTED"
        : needsReview && documentIndex > 1
          ? "PENDING"
          : "APPROVED";

      await prisma.ownerDocument.create({
        data: {
          ownerId: owner.ownerId,
          documentType,
          status,
          fileUrl: `/uploads/demo-documents/${owner.ownerId}/${documentType.toLowerCase()}.pdf`,
          fileName: `${owner.businessName.replaceAll(" ", "-").toLowerCase()}-${documentType.toLowerCase()}.pdf`,
          rejectionReason: status === "REJECTED" ? "Document is blurred. Please upload a clearer copy." : null,
          createdAt: new Date(Date.now() - (ownerIndex + documentIndex + 1) * 86400000),
        },
      });
    }
  }

  for (const owner of ownerSeeds.filter((entry) => entry.plan !== "FREE")) {
    const paidAt = new Date(Date.now() - owner.serial * 7200000);
    await prisma.ownerPlanPayment.create({
      data: {
        ownerId: owner.ownerId,
        plan: owner.plan,
        billingCycle: owner.billingCycle,
        baseAmount: owner.planBaseAmount,
        discountType: owner.discountType,
        discountValue: owner.discountValue,
        discountAmount: owner.planDiscountAmount,
        finalAmount: owner.planFinalAmount,
        status: owner.serial % 13 === 0 ? "EXPIRED" : "PAID",
        provider: owner.serial % 5 === 0 ? "RAZORPAY" : "MANUAL",
        receiptNumber: buildReceiptNumber("SUB", owner.serial),
        providerOrderId: owner.serial % 5 === 0 ? `order_seed_${owner.serial}` : null,
        providerPaymentId: owner.serial % 5 === 0 ? `pay_seed_${owner.serial}` : null,
        adminNote: owner.planDiscountAmount > 0 ? "Seed discount for demo revenue workflow." : "Seed subscription payment.",
        paidAt,
        expiresAt:
          owner.serial % 13 === 0
            ? new Date(Date.now() - 2 * 86400000)
            : owner.serial % 8 === 0
              ? new Date(Date.now() + 7 * 86400000)
              : addMonths(new Date(Date.now() - 20 * 86400000), billingCycleMonths[owner.billingCycle]),
        markedById: "seed_admin_1",
      },
    });
  }

  for (const owner of ownerSeeds.filter((entry, index) => index % 6 === 0)) {
    const requestedPlan = owner.plan === "ENTERPRISE" ? "PREMIUM" : owner.plan === "PREMIUM" ? "GROWTH" : "PREMIUM";
    const billingCycle = billingCycles[owner.serial % billingCycles.length];
    const baseAmount = planPrices[requestedPlan][billingCycle];
    const discount = getPlanDiscount(owner.serial + 3, baseAmount);
    const status = owner.serial % 12 === 0 ? "APPROVED" : owner.serial % 18 === 0 ? "REJECTED" : "PENDING";
    const reviewedAt = status === "APPROVED" ? new Date(Date.now() - owner.serial * 3600000) : null;
    const request = await prisma.ownerPackageRequest.create({
      data: {
        ownerId: owner.ownerId,
        currentPlan: owner.plan,
        requestedPlan,
        status,
        billingCycle,
        baseAmount,
        discountType: discount.discountType,
        discountValue: discount.discountValue,
        discountAmount: discount.discountAmount,
        finalAmount: Math.max(baseAmount - discount.discountAmount, 0),
        discountNote: discount.discountAmount > 0 ? "Introductory discount approved by admin." : null,
        startsAt: reviewedAt,
        expiresAt: reviewedAt ? addMonths(reviewedAt, billingCycleMonths[billingCycle]) : null,
        message: "Seed request for package and payment workflow testing.",
        adminNote: status === "APPROVED" ? "Approved in seed data." : null,
        reviewedById: status === "APPROVED" ? "seed_admin_1" : null,
        reviewedAt,
      },
    });

    await prisma.ownerPlanPayment.create({
      data: {
        ownerId: owner.ownerId,
        packageRequestId: request.id,
        plan: requestedPlan,
        billingCycle,
        baseAmount,
        discountType: discount.discountType,
        discountValue: discount.discountValue,
        discountAmount: discount.discountAmount,
        finalAmount: Math.max(baseAmount - discount.discountAmount, 0),
        status: status === "APPROVED" ? "PAID" : status === "REJECTED" ? "CANCELLED" : "PENDING",
        provider: "MANUAL",
        receiptNumber: buildReceiptNumber("REQ", owner.serial),
        adminNote: status === "APPROVED" ? "Approved seed request payment." : "Seed request payment.",
        paidAt: reviewedAt,
        expiresAt: reviewedAt ? addMonths(reviewedAt, billingCycleMonths[billingCycle]) : null,
        markedById: status === "APPROVED" ? "seed_admin_1" : null,
      },
    });
  }
}

async function seedProperties(amenityIdBySlug) {
  const properties = buildProperties();

  for (const property of properties) {
    await prisma.property.create({
      data: {
        id: property.id,
        ownerId: property.ownerId,
        title: property.title,
        slug: property.slug,
        description: property.description,
        propertyType: property.propertyType,
        genderAllowed: property.genderAllowed,
        status: property.status,
        city: property.city,
        locality: property.locality,
        address: property.address,
        landmark: property.landmark,
        nearbyLocationNote: property.nearbyLocationNote,
        pincode: property.pincode,
        latitude: property.latitude,
        longitude: property.longitude,
        minPrice: property.minPrice,
        maxPrice: property.maxPrice,
        depositAmount: property.depositAmount,
        maintenanceAmount: property.maintenanceAmount,
        electricityChargeType: property.electricityChargeType,
        foodChargeType: property.foodChargeType,
        foodChargeAmount: property.foodChargeAmount,
        foodMenu: property.foodMenu,
        noticePeriodDays: property.noticePeriodDays,
        lockInPeriodDays: property.lockInPeriodDays,
        totalBeds: property.totalBeds,
        availableBeds: property.availableBeds,
        contactName: property.contactName,
        contactPhone: property.contactPhone,
        whatsappPhone: property.whatsappPhone,
        isVerified: property.isVerified,
        isFeatured: property.isFeatured,
        approvedAt: property.approvedAt,
        rejectedReason: property.rejectedReason,
        images: { create: property.images },
        roomTypes: { create: property.roomTypes },
        rules: { create: property.rules },
      },
    });

    await prisma.propertyAmenity.createMany({
      data: property.amenitySlugs
        .map((slug) => amenityIdBySlug.get(slug))
        .filter(Boolean)
        .map((amenityId) => ({
          propertyId: property.id,
          amenityId,
        })),
    });
  }

  return properties;
}

async function seedLeads(properties) {
  let seekerSerial = 0;

  for (const [propertyIndex, property] of properties.entries()) {
    for (let leadIndex = 0; leadIndex < LEADS_PER_PROPERTY; leadIndex += 1) {
      seekerSerial += 1;
      const seeker = buildSeeker(propertyIndex, leadIndex, property);
      const status = leadStatuses[(propertyIndex + leadIndex) % leadStatuses.length];
      const type = leadTypes[(propertyIndex + leadIndex) % leadTypes.length];
      const assignedAdminId = leadIndex % 3 === 0 ? "seed_admin_2" : leadIndex % 5 === 0 ? "seed_admin_3" : null;

      await prisma.user.create({
        data: {
          ...seeker,
          passwordHash: null,
          dateOfBirth: new Date(1994 + (seekerSerial % 9), seekerSerial % 12, 10 + (seekerSerial % 15)),
          lastLoginAt: new Date(Date.now() - (seekerSerial % 20) * 3600000),
        },
      });

      const lead = await prisma.lead.create({
        data: {
          id: `seed_lead_${pad(seekerSerial, 4)}`,
          ownerId: property.ownerId,
          propertyId: property.id,
          seekerId: seeker.id,
          assignedAdminId,
          type,
          status,
          sourcePage: type === "REQUEST_PG" ? "REQUEST_PG" : leadIndex % 2 === 0 ? "PG_DETAIL" : "PG_LISTING",
          sourcePath: type === "REQUEST_PG" ? "/request-pg" : `/pgs/${property.slug}`,
          name: seeker.name,
          phone: seeker.phone,
          email: seeker.email,
          preferredLocality: property.locality,
          budgetMin: Math.max(5000, property.minPrice - 1500),
          budgetMax: property.maxPrice + 2500,
          gender: property.genderAllowed,
          sharingType: roomTypes[(leadIndex + propertyIndex) % roomTypes.length],
          moveInDate: new Date(Date.now() + (leadIndex + 3) * 86400000),
          message: `Interested in ${property.title}. Need food, WiFi, and quick visit support.`,
          inquiryDetails: {
            city: property.city,
            targetArea: property.locality,
            officeOrCollegeLocation: property.landmark,
            foodPreference: "FOOD_REQUIRED",
            source: "seed",
          },
          createdAt: new Date(Date.now() - (leadIndex + propertyIndex) * 3600000),
        },
      });

      if (leadIndex % 2 === 0) {
        await prisma.leadNote.create({
          data: {
            leadId: lead.id,
            ownerId: property.ownerId,
            authorType: "OWNER",
            note: "Owner follow-up pending. Share room photos and visit slot.",
            createdAt: new Date(Date.now() - leadIndex * 1800000),
          },
        });
      }

      if (assignedAdminId) {
        await prisma.leadNote.create({
          data: {
            leadId: lead.id,
            adminUserId: assignedAdminId,
            authorType: "ADMIN",
            note: "Admin reviewed lead quality and assignment.",
            createdAt: new Date(Date.now() - leadIndex * 1200000),
          },
        });
      }

      if (["VISIT_SCHEDULED", "BOOKED", "CONVERTED"].includes(status)) {
        await prisma.visitBooking.create({
          data: {
            leadId: lead.id,
            propertyId: property.id,
            ownerId: property.ownerId,
            seekerId: seeker.id,
            name: seeker.name,
            phone: seeker.phone,
            preferredAt: new Date(Date.now() + (leadIndex + 2) * 86400000),
            status: status === "CONVERTED" ? "COMPLETED" : status === "BOOKED" ? "CONFIRMED" : "REQUESTED",
            notes: "Seeded visit generated from lead status.",
          },
        });
      }

      if (leadIndex % 8 === 0 && property.status === "APPROVED") {
        await prisma.savedProperty.create({
          data: {
            userId: seeker.id,
            propertyId: property.id,
          },
        });
      }

      if (leadIndex % 10 === 0 && property.status === "APPROVED") {
        await prisma.review.create({
          data: {
            propertyId: property.id,
            userId: seeker.id,
            rating: 4 + (leadIndex % 2),
            title: leadIndex % 2 === 0 ? "Good location" : "Clean rooms",
            comment: "Seed review for owner/admin review and rating screens.",
            status: leadIndex % 20 === 0 ? "PENDING" : "APPROVED",
          },
        });
      }
    }
  }
}

async function seedAuditLogs(properties) {
  const entries = [
    ["ADMIN", "seed_admin_1", "PROPERTY_APPROVED", "Property", properties[0].id, { note: "Approved demo property." }],
    ["ADMIN", "seed_admin_2", "OWNER_KYC_REVIEWED", "OwnerProfile", ownerSeeds[2].ownerId, { checklist: "Business proof pending." }],
    ["ADMIN", "seed_admin_1", "PACKAGE_REQUEST_CREATED", "OwnerProfile", ownerSeeds[6].ownerId, { plan: "PREMIUM" }],
    ["SYSTEM", null, "BULK_SEED_CREATED", "Property", null, { owners: OWNER_COUNT, properties: properties.length }],
  ];

  for (const [index, entry] of entries.entries()) {
    const [actorType, actorId, action, entityType, entityId, metadata] = entry;

    await prisma.auditLog.create({
      data: {
        actorType,
        actorId,
        adminUserId: actorType === "ADMIN" ? actorId : null,
        action,
        entityType,
        entityId,
        metadata,
        createdAt: new Date(Date.now() - (index + 1) * 3600000),
      },
    });
  }
}

function writeCredentialsSheet() {
  const docsDir = path.join(process.cwd(), "docs");
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, "seed-owner-credentials.csv"), buildCredentialsCsv());
}

async function main() {
  console.log("Resetting development database...");
  await resetDatabase();

  console.log("Seeding admin users...");
  await seedAdminUsers();

  console.log("Seeding 50 owners with KYC/package data...");
  await seedOwners();
  await seedOwnerDocumentsAndPackages();

  console.log("Seeding amenities...");
  const amenityIdBySlug = await seedAmenities();

  console.log("Seeding 50 properties: 5 popular destinations x 10 sub-locations...");
  const properties = await seedProperties(amenityIdBySlug);

  console.log("Seeding 1,250 seeker accounts and leads...");
  await seedLeads(properties);

  console.log("Seeding audit logs...");
  await seedAuditLogs(properties);

  writeCredentialsSheet();

  console.log("Seed complete.");
  console.log("Admin login: admin@cribly.in / empire@123");
  console.log("Owner sample: owner1@cribly.in / owner1@123");
  console.log("Owner credentials sheet: docs/seed-owner-credentials.csv");
  console.log(`Owners: ${OWNER_COUNT}`);
  console.log(`Properties: ${properties.length}`);
  console.log(`Leads: ${properties.length * LEADS_PER_PROPERTY}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

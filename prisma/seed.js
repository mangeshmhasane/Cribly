const { PrismaClient } = require("@prisma/client");
const crypto = require("node:crypto");

const prisma = new PrismaClient();

const PASSWORD_SALT = "pg-finder-dev-salt";

function hashPassword(password) {
  return crypto.createHash("sha256").update(`${PASSWORD_SALT}:${password}`).digest("hex");
}

const adminPasswordHash = hashPassword("empire@123");
const ownerPasswordHash = hashPassword("owner1@123");
const seekerPasswordHash = hashPassword("password123");

const adminUsers = [
  {
    id: "seed_admin_1",
    name: "Asha Admin",
    email: "admin@cribly.in",
    passwordHash: adminPasswordHash,
    role: "SUPER_ADMIN",
    status: "ACTIVE",
  },
  {
    id: "seed_admin_2",
    name: "Neha Verma",
    email: "operations@cribly.in",
    passwordHash: adminPasswordHash,
    role: "ADMIN",
    status: "ACTIVE",
  },
  {
    id: "seed_admin_3",
    name: "Arjun Mehta",
    email: "support@cribly.in",
    passwordHash: adminPasswordHash,
    role: "ADMIN",
    status: "ACTIVE",
  },
];

const adminUser = adminUsers[0];

const ownerSeeds = [
  {
    userId: "seed_owner_user_1",
    ownerId: "seed_owner_profile_1",
    name: "Ravi Kumar",
    email: "owner1@cribly.in",
    phone: "9000001001",
    businessName: "Sri Sai Living Spaces",
    displayName: "Sri Sai PGs",
    contactName: "Ravi Kumar",
    contactPhone: "9000001001",
    verificationStatus: "VERIFIED",
    plan: "GROWTH",
    propertyLimit: 15,
    whatsappLeadAccess: true,
    leadExportAccess: true,
  },
  {
    userId: "seed_owner_user_2",
    ownerId: "seed_owner_profile_2",
    name: "Neha Reddy",
    email: "neha.owner@pgfinder.local",
    phone: "9000001002",
    businessName: "UrbanNest Co-Living",
    displayName: "UrbanNest Hyderabad",
    contactName: "Neha Reddy",
    contactPhone: "9000001002",
    verificationStatus: "UNDER_REVIEW",
    plan: "STARTER",
    propertyLimit: 5,
    whatsappLeadAccess: false,
    leadExportAccess: true,
  },
  {
    userId: "seed_owner_user_3",
    ownerId: "seed_owner_profile_3",
    name: "Imran Shaik",
    email: "imran.owner@pgfinder.local",
    phone: "9000001003",
    businessName: "Comfort Stay Hostels",
    displayName: "Comfort Stay",
    contactName: "Imran Shaik",
    contactPhone: "9000001003",
    verificationStatus: "PENDING",
    plan: "FREE",
    propertyLimit: 1,
    whatsappLeadAccess: false,
    leadExportAccess: false,
  },
  {
    userId: "seed_owner_user_4",
    ownerId: "seed_owner_profile_4",
    name: "Ananya Rao",
    email: "ananya.owner@pgfinder.local",
    phone: "9000001004",
    businessName: "LiveWell Coliving",
    displayName: "LiveWell Stays",
    contactName: "Ananya Rao",
    contactPhone: "9000001004",
    verificationStatus: "VERIFIED",
    plan: "PREMIUM",
    propertyLimit: 50,
    whatsappLeadAccess: true,
    leadExportAccess: true,
  },
  {
    userId: "seed_owner_user_5",
    ownerId: "seed_owner_profile_5",
    name: "Vikram Joshi",
    email: "vikram.owner@pgfinder.local",
    phone: "9000001005",
    businessName: "Sunshine Residences",
    displayName: "Sunshine PG Network",
    contactName: "Vikram Joshi",
    contactPhone: "9000001005",
    verificationStatus: "SUSPENDED",
    plan: "FREE",
    propertyLimit: 0,
    whatsappLeadAccess: false,
    leadExportAccess: false,
  },
];

const amenities = [
  ["wifi", "WiFi", "Connectivity"],
  ["power-backup", "Power backup", "Utilities"],
  ["washing-machine", "Washing machine", "Laundry"],
  ["housekeeping", "Housekeeping", "Services"],
  ["meals", "Meals", "Food"],
  ["parking", "Parking", "Transport"],
  ["security", "Security", "Safety"],
  ["cctv", "CCTV", "Safety"],
  ["lift", "Lift", "Building"],
  ["gym", "Gym", "Lifestyle"],
  ["fridge", "Fridge", "Appliances"],
  ["common-fridge", "Fridge common", "Appliances"],
  ["fridge-in-room", "Fridge in the room", "Room"],
  ["common-tv", "Common TV", "Lifestyle"],
  ["tv", "TV", "Room"],
  ["study-table", "Study table", "Room"],
  ["bed-mattress", "Bed + Mattress", "Room"],
  ["cupboard", "Cupboard", "Room"],
  ["dustbin", "Dustbin", "Room"],
  ["laundry-bag", "Laundry bag", "Room"],
  ["shoe-rack", "Shoe rack", "Room"],
  ["water-dispenser", "Water dispenser", "Utilities"],
  ["laundry", "Laundry", "Services"],
  ["breakfast", "Breakfast", "Food"],
  ["lunch", "Lunch", "Food"],
  ["dinner", "Dinner", "Food"],
  ["workspace", "Work space", "Services"],
  ["terrace", "Terrace", "Lifestyle"],
  ["games", "Games", "Lifestyle"],
  ["cafeteria", "Cafeteria", "Food"],
  ["hot-water", "Hot water", "Utilities"],
  ["bike-parking", "Bike parking", "Transport"],
];

const localities = {
  Gachibowli: [
    "DLF Road",
    "Indira Nagar",
    "Nanakramguda Road",
    "Wipro Circle Approach",
  ],
  "Hitech City": [
    "Cyber Towers Road",
    "Patrika Nagar",
    "Whitefields Road",
    "Mindspace Junction",
  ],
  Madhapur: [
    "Ayyappa Society",
    "Kavuri Hills",
    "Image Gardens Road",
    "100 Feet Road",
  ],
  Kondapur: [
    "Masjid Banda",
    "Botanical Garden Road",
    "Raghavendra Colony",
    "Kothaguda Junction",
  ],
  "Financial District": [
    "Nanakramguda",
    "ISB Road",
    "Q City Road",
    "My Home Vihanga Road",
  ],
};

const propertyNames = [
  "Green Leaf PG",
  "Metro Nest Co-Living",
  "Silver Oak Residency",
  "Bluebell Executive PG",
  "Comfort Hub Hostel",
  "Urban Hive Living",
  "Lakeview PG Home",
  "Prime Stay Residency",
  "Lotus House PG",
  "Skyline Co-Living",
  "WorkNest PG",
  "Pearl Comfort Living",
  "Horizon Hostel",
  "Sapphire PG House",
  "Casa Nova Co-Living",
  "Elite Stay PG",
  "Serene Nest Hostel",
  "Oakwood PG",
  "Cityline Living",
  "Sunrise Comfort PG",
];

const statusCycle = [
  "APPROVED",
  "APPROVED",
  "APPROVED",
  "APPROVED",
  "PENDING_REVIEW",
  "DRAFT",
  "REJECTED",
];

const genderCycle = ["MALE", "FEMALE", "UNISEX", "UNISEX"];
const propertyTypeCycle = ["PG", "PG", "CO_LIVING", "HOSTEL"];

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function numberFromDecimal(value) {
  if (value === null || value === undefined) {
    return 0;
  }

  return Number(value.toString());
}

function imageUrl(index, label) {
  return `https://placehold.co/1200x800/e5e7eb/111827?text=${encodeURIComponent(label + " " + index)}`;
}

function getAmenitySlugs(index) {
  const common = ["wifi", "power-backup", "housekeeping", "security", "hot-water"];
  const extras = [
    ["meals", "breakfast", "dinner", "washing-machine", "laundry", "cctv", "cafeteria"],
    ["parking", "fridge", "common-fridge", "common-tv", "water-dispenser", "terrace"],
    ["gym", "lift", "study-table", "bed-mattress", "cupboard", "workspace"],
    ["bike-parking", "fridge-in-room", "meals", "shoe-rack", "dustbin", "laundry-bag", "games"],
  ];

  return [...new Set([...common, ...extras[index % extras.length]])];
}

function getRoomTypes(index, baseRent) {
  return [
    {
      sharingType: "SINGLE",
      displayName: "Single room",
      monthlyRent: baseRent + 5500,
      depositAmount: baseRent + 5500,
      totalBeds: 4 + (index % 3),
      availableBeds: 1 + (index % 2),
      hasAttachedBath: true,
      hasAc: index % 2 === 0,
      foodIncluded: index % 3 !== 0,
    },
    {
      sharingType: "DOUBLE",
      displayName: "Double sharing",
      monthlyRent: baseRent + 2500,
      depositAmount: baseRent + 2500,
      totalBeds: 10 + (index % 5),
      availableBeds: 2 + (index % 4),
      hasAttachedBath: index % 2 === 0,
      hasAc: index % 3 === 0,
      foodIncluded: true,
    },
    {
      sharingType: "TRIPLE",
      displayName: "Triple sharing",
      monthlyRent: baseRent,
      depositAmount: baseRent,
      totalBeds: 12 + (index % 6),
      availableBeds: 3 + (index % 3),
      hasAttachedBath: false,
      hasAc: index % 4 === 0,
      foodIncluded: true,
    },
  ];
}

function getRules(index) {
  return [
    {
      title: "Curfew time",
      description: index % 2 === 0 ? "11:00 PM" : "No strict curfew",
    },
    {
      title: "Unmarried couple allowed",
      description: index % 3 === 0 ? "Allowed" : "Not allowed",
    },
    {
      title: "Visitors allowed",
      description: index % 3 === 0 ? "Not allowed" : "Allowed",
    },
    {
      title: "Guests allowed",
      description: index % 4 === 0 ? "Not allowed" : "Allowed",
    },
    {
      title: "Smoking allowed",
      description: "Not allowed",
    },
    {
      title: "Alcohol allowed",
      description: index % 5 === 0 ? "Allowed" : "Not allowed",
    },
    {
      title: "Pets allowed",
      description: index % 6 === 0 ? "Allowed" : "Not allowed",
    },
    {
      title: "Outsiders allowed",
      description: index % 2 === 0 ? "Allowed" : "Not allowed",
    },
    {
      title: "Additional rules",
      description: "Maintain quiet hours after 10 PM and keep common areas clean.",
    },
  ];
}

function buildFoodMenu(index) {
  const breakfast = [
    ["Poha", "Tea", "Banana"],
    ["Idli", "Sambar", "Coconut chutney"],
    ["Upma", "Coffee", "Boiled egg"],
  ];
  const lunch = [
    ["Dal tadka", "Rice", "Chapati", "Seasonal sabzi"],
    ["Rajma", "Rice", "Curd", "Salad"],
    ["Veg pulao", "Raita", "Papad"],
  ];
  const dinner = [
    ["Paneer masala", "Chapati", "Jeera rice"],
    ["Egg curry", "Rice", "Green salad"],
    ["Aloo gobi", "Dal fry", "Chapati"],
  ];
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

  return Object.fromEntries(
    days.map((day, dayIndex) => [
      day,
      {
        breakfast: {
          time: "07:30 - 09:00",
          items: breakfast[(index + dayIndex) % breakfast.length],
        },
        lunch: {
          time: "12:30 - 14:30",
          items: lunch[(index + dayIndex) % lunch.length],
        },
        dinner: {
          time: "19:30 - 21:00",
          items: dinner[(index + dayIndex) % dinner.length],
        },
      },
    ]),
  );
}

function buildProperties() {
  const localityNames = Object.keys(localities);

  return propertyNames.map((name, index) => {
    const locality = localityNames[index % localityNames.length];
    const roads = localities[locality];
    const address = `${roads[index % roads.length]}, ${locality}`;
    const baseRent = 8000 + (index % 5) * 1200 + Math.floor(index / 5) * 500;
    const roomTypes = getRoomTypes(index, baseRent);
    const rents = roomTypes.map((roomType) => roomType.monthlyRent);
    const availableBeds = roomTypes.reduce(
      (total, roomType) => total + roomType.availableBeds,
      0,
    );
    const totalBeds = roomTypes.reduce((total, roomType) => total + roomType.totalBeds, 0);
    const status = statusCycle[index % statusCycle.length];

    return {
      title: `${name} ${locality}`,
      slug: slugify(`${name}-${locality}-${index + 1}`),
      description: `A practical ${propertyTypeCycle[index % propertyTypeCycle.length].toLowerCase().replace("_", " ")} option in ${locality} for students and working professionals. Includes clean common areas, regular housekeeping, and easy access to major office corridors.`,
      propertyType: propertyTypeCycle[index % propertyTypeCycle.length],
      genderAllowed: genderCycle[index % genderCycle.length],
      status,
      city: "Hyderabad",
      locality,
      address,
      landmark: roads[(index + 1) % roads.length],
      nearbyLocationNote: `${1 + (index % 4)}.${index % 9} km drive to ${roads[(index + 2) % roads.length]}`,
      pincode: `5000${String(30 + (index % 50)).padStart(2, "0")}`,
      minPrice: Math.min(...rents),
      maxPrice: Math.max(...rents),
      depositAmount: Math.min(...rents),
      maintenanceAmount: index % 3 === 0 ? 1000 : 500,
      electricityChargeType: index % 2 === 0 ? "EXTRA_ACTUAL" : "INCLUDED",
      foodChargeType: index % 4 === 0 ? "EXTRA_FIXED" : "INCLUDED",
      foodChargeAmount: index % 4 === 0 ? 3500 : null,
      foodMenu: buildFoodMenu(index),
      noticePeriodDays: index % 2 === 0 ? 30 : 15,
      lockInPeriodDays: index % 3 === 0 ? 90 : null,
      totalBeds,
      availableBeds,
      contactName: ownerSeeds[index % ownerSeeds.length].contactName,
      contactPhone: ownerSeeds[index % ownerSeeds.length].contactPhone,
      whatsappPhone: ownerSeeds[index % ownerSeeds.length].contactPhone,
      isVerified: status === "APPROVED" && index % 3 !== 0,
      isFeatured: status === "APPROVED" && index < 6,
      approvedAt: status === "APPROVED" ? new Date(Date.now() - index * 86400000) : null,
      rejectedReason:
        status === "REJECTED"
          ? "Please upload clearer room photos and confirm food charges."
          : null,
      ownerId: ownerSeeds[index % ownerSeeds.length].ownerId,
      amenitySlugs: getAmenitySlugs(index),
      roomTypes,
      rules: getRules(index),
      images: [
        {
          url: imageUrl(index + 1, name),
          altText: `${name} building view`,
          sortOrder: 0,
          isPrimary: true,
        },
        {
          url: imageUrl(index + 21, "Room"),
          altText: `${name} room`,
          sortOrder: 1,
          isPrimary: false,
        },
        {
          url: imageUrl(index + 41, "Common area"),
          altText: `${name} common area`,
          sortOrder: 2,
          isPrimary: false,
        },
        {
          url: imageUrl(index + 61, "Dining"),
          altText: `${name} dining area`,
          sortOrder: 3,
          isPrimary: false,
        },
        {
          url: imageUrl(index + 81, "Workspace"),
          altText: `${name} work space`,
          sortOrder: 4,
          isPrimary: false,
        },
        {
          url: imageUrl(index + 101, "Exterior"),
          altText: `${name} exterior view`,
          sortOrder: 5,
          isPrimary: false,
        },
      ],
    };
  });
}

const seekerUsers = [
  {
    id: "seed_seeker_user_1",
    name: "Ananya Sharma",
    email: "ananya.seeker@pgfinder.local",
    phone: "9111100001",
  },
  {
    id: "seed_seeker_user_2",
    name: "Karthik Menon",
    email: "karthik.seeker@pgfinder.local",
    phone: "9111100002",
  },
  {
    id: "seed_seeker_user_3",
    name: "Priya Nair",
    email: "priya.seeker@pgfinder.local",
    phone: "9111100003",
  },
];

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

async function seedUsers() {
  await prisma.adminUser.createMany({ data: adminUsers });

  for (const owner of ownerSeeds) {
    await prisma.user.create({
      data: {
        id: owner.userId,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        passwordHash: ownerPasswordHash,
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
            planStartedAt: new Date(Date.now() - 15 * 86400000),
            planExpiresAt: owner.plan === "FREE" ? null : new Date(Date.now() + 30 * 86400000),
            verifiedAt: owner.verificationStatus === "VERIFIED" ? new Date() : null,
          },
        },
      },
    });
  }

  for (const seeker of seekerUsers) {
    await prisma.user.create({
      data: {
        ...seeker,
        passwordHash: seekerPasswordHash,
        role: "SEEKER",
        status: "ACTIVE",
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
      const isRejectedOwner = owner.verificationStatus === "SUSPENDED";
      const needsReview = owner.verificationStatus === "PENDING" || owner.verificationStatus === "UNDER_REVIEW";
      const status = isRejectedOwner
        ? "REJECTED"
        : needsReview && documentIndex > 1
          ? "PENDING"
          : "APPROVED";

      await prisma.ownerDocument.create({
        data: {
          ownerId: owner.ownerId,
          documentType,
          status,
          fileUrl: `https://example.com/demo-documents/${owner.ownerId}/${documentType.toLowerCase()}.pdf`,
          fileName: `${owner.businessName.replaceAll(" ", "-").toLowerCase()}-${documentType.toLowerCase()}.pdf`,
          rejectionReason:
            status === "REJECTED" ? "Document is blurred. Please upload a clearer copy." : null,
          createdAt: new Date(Date.now() - (ownerIndex + documentIndex + 2) * 86400000),
        },
      });
    }
  }

  const packageRequests = [
    {
      ownerId: "seed_owner_profile_2",
      currentPlan: "STARTER",
      requestedPlan: "GROWTH",
      status: "PENDING",
      message: "Need WhatsApp lead access and more property slots for upcoming listings.",
    },
    {
      ownerId: "seed_owner_profile_3",
      currentPlan: "FREE",
      requestedPlan: "STARTER",
      status: "PENDING",
      message: "Planning to add two more hostel properties this month.",
    },
    {
      ownerId: "seed_owner_profile_1",
      currentPlan: "STARTER",
      requestedPlan: "GROWTH",
      status: "APPROVED",
      message: "Upgrade approved for additional property limit and lead export access.",
      adminNote: "Good response rate and verified inventory.",
      reviewedById: "seed_admin_1",
      reviewedAt: new Date(Date.now() - 4 * 86400000),
    },
    {
      ownerId: "seed_owner_profile_5",
      currentPlan: "FREE",
      requestedPlan: "PREMIUM",
      status: "REJECTED",
      message: "Requested premium before completing pending corrections.",
      adminNote: "Resolve suspended account status before package upgrade.",
      reviewedById: "seed_admin_2",
      reviewedAt: new Date(Date.now() - 2 * 86400000),
    },
  ];

  for (const request of packageRequests) {
    await prisma.ownerPackageRequest.create({
      data: request,
    });
  }
}

async function seedProperties(amenityIdBySlug) {
  const createdProperties = [];
  const properties = buildProperties();

  for (const property of properties) {
    const created = await prisma.property.create({
      data: {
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
        ownerId: property.ownerId,
        images: {
          create: property.images,
        },
        roomTypes: {
          create: property.roomTypes,
        },
        rules: {
          create: property.rules,
        },
      },
    });

    await prisma.propertyAmenity.createMany({
      data: property.amenitySlugs.map((slug) => ({
        propertyId: created.id,
        amenityId: amenityIdBySlug.get(slug),
      })),
    });

    createdProperties.push(created);
  }

  return createdProperties;
}

async function seedLeadsAndVisits(properties) {
  const approvedProperties = properties.filter((property) => property.status === "APPROVED");
  const leadStatuses = [
    "NEW",
    "CONTACTED",
    "VISIT_SCHEDULED",
    "BOOKED",
    "LOST",
    "SPAM",
    "ASSIGNED",
    "CLOSED",
  ];
  const leadTypes = ["PROPERTY_INQUIRY", "CALLBACK_REQUEST", "VISIT_REQUEST"];
  const leads = [];

  for (let index = 0; index < 28; index += 1) {
    const property = approvedProperties[index % approvedProperties.length];
    const seeker = seekerUsers[index % seekerUsers.length];
    const status = leadStatuses[index % leadStatuses.length];
    const assignedAdminId = index % 4 === 0 ? null : adminUsers[(index % 2) + 1].id;

    const lead = await prisma.lead.create({
      data: {
        ownerId: property.ownerId,
        propertyId: property.id,
        seekerId: seeker.id,
        assignedAdminId,
        type: leadTypes[index % leadTypes.length],
        status,
        sourcePage: index % 2 === 0 ? "PG_DETAIL" : "PG_LISTING",
        sourcePath: `/pgs/${property.slug}`,
        name: seeker.name,
        phone: seeker.phone,
        email: seeker.email,
        preferredLocality: property.locality,
        budgetMin: numberFromDecimal(property.minPrice) - 1000,
        budgetMax: numberFromDecimal(property.maxPrice) + 1500,
        gender: property.genderAllowed,
        sharingType: index % 2 === 0 ? "DOUBLE" : "TRIPLE",
        moveInDate: new Date(Date.now() + (index + 5) * 86400000),
        message: `Interested in ${property.title}. Please call after 6 PM.`,
        inquiryDetails: {
          commutePreference: "Within 20 minutes from office",
        },
      },
    });

    if (index % 3 === 0) {
      await prisma.leadNote.create({
        data: {
          leadId: lead.id,
          ownerId: property.ownerId,
          authorType: "OWNER",
          note: "Called once. Seeker asked for room photos and food details.",
        },
      });
    }

    if (assignedAdminId && index % 4 === 1) {
      await prisma.leadNote.create({
        data: {
          leadId: lead.id,
          adminUserId: assignedAdminId,
          authorType: "ADMIN",
          note: "Assigned for follow-up. Check move-in date and preferred sharing before owner handoff.",
        },
      });
    }

    leads.push({ ...lead, property });
  }

  const conciergeRequests = [
    {
      name: "Rohan Verma",
      phone: "9222200001",
      targetArea: "Financial District",
      officeOrCollegeLocation: "Q City",
      gender: "MALE",
      sharingType: "DOUBLE",
      budgetMin: 10000,
      budgetMax: 18000,
    },
    {
      name: "Meera Iyer",
      phone: "9222200002",
      targetArea: "Gachibowli",
      officeOrCollegeLocation: "DLF Cyber City",
      gender: "FEMALE",
      sharingType: "SINGLE",
      budgetMin: 15000,
      budgetMax: 26000,
    },
    {
      name: "Nikhil Jain",
      phone: "9222200003",
      targetArea: "Kondapur",
      officeOrCollegeLocation: "Botanical Garden Road",
      gender: "UNISEX",
      sharingType: "TRIPLE",
      budgetMin: 8000,
      budgetMax: 14000,
    },
  ];

  for (const request of conciergeRequests) {
    await prisma.lead.create({
      data: {
        type: "REQUEST_PG",
        status: "NEW",
        sourcePage: "REQUEST_PG",
        sourcePath: "/request-pg",
        name: request.name,
        phone: request.phone,
        preferredLocality: request.targetArea,
        budgetMin: request.budgetMin,
        budgetMax: request.budgetMax,
        gender: request.gender,
        sharingType: request.sharingType,
        moveInDate: new Date(Date.now() + 10 * 86400000),
        message: "Please help shortlist PGs with food and WiFi.",
        inquiryDetails: {
          city: "Hyderabad",
          targetArea: request.targetArea,
          officeOrCollegeLocation: request.officeOrCollegeLocation,
          foodPreference: "FOOD_REQUIRED",
        },
      },
    });
  }

  const visitLeads = leads.filter((lead) =>
    ["VISIT_SCHEDULED", "BOOKED", "CONTACTED"].includes(lead.status),
  );

  for (const [index, lead] of visitLeads.slice(0, 6).entries()) {
    await prisma.visitBooking.create({
      data: {
        leadId: lead.id,
        propertyId: lead.propertyId,
        ownerId: lead.ownerId,
        seekerId: lead.seekerId,
        name: lead.name,
        phone: lead.phone,
        preferredAt: new Date(Date.now() + (index + 2) * 86400000),
        status: index % 3 === 0 ? "CONFIRMED" : index % 3 === 1 ? "REQUESTED" : "COMPLETED",
        notes: "Seeded visit for local testing.",
      },
    });
  }
}

async function seedReviewsAndSavedProperties(properties) {
  const approvedProperties = properties.filter((property) => property.status === "APPROVED");

  for (let index = 0; index < 6; index += 1) {
    const property = approvedProperties[index % approvedProperties.length];
    const seeker = seekerUsers[index % seekerUsers.length];

    await prisma.savedProperty.create({
      data: {
        userId: seeker.id,
        propertyId: property.id,
      },
    });

    await prisma.review.create({
      data: {
        propertyId: property.id,
        userId: seeker.id,
        rating: 4 + (index % 2),
        title: index % 2 === 0 ? "Good location" : "Clean rooms",
        comment: "Useful option for testing review display and moderation later.",
        status: index % 3 === 0 ? "PENDING" : "APPROVED",
      },
    });
  }
}

async function seedAuditLogs(properties) {
  const auditEntries = [
    {
      actorType: "ADMIN",
      actorId: "seed_admin_1",
      adminUserId: "seed_admin_1",
      action: "PROPERTY_APPROVED",
      entityType: "Property",
      entityId: properties.find((property) => property.status === "APPROVED")?.id,
      metadata: { source: "seed", note: "Approved after photo and room review." },
    },
    {
      actorType: "ADMIN",
      actorId: "seed_admin_2",
      adminUserId: "seed_admin_2",
      action: "OWNER_KYC_UNDER_REVIEW",
      entityType: "OwnerProfile",
      entityId: "seed_owner_profile_2",
      metadata: { source: "seed", checklist: "Business documents pending." },
    },
    {
      actorType: "ADMIN",
      actorId: "seed_admin_1",
      adminUserId: "seed_admin_1",
      action: "PACKAGE_APPROVED",
      entityType: "OwnerPackageRequest",
      entityId: "seed_owner_profile_1",
      metadata: { source: "seed", plan: "GROWTH" },
    },
    {
      actorType: "OWNER",
      actorId: "seed_owner_profile_4",
      action: "PROPERTY_SUBMITTED",
      entityType: "Property",
      entityId: properties.find((property) => property.status === "PENDING_REVIEW")?.id,
      metadata: { source: "seed", note: "Owner submitted listing for review." },
    },
    {
      actorType: "SYSTEM",
      action: "RISK_SIGNAL_CREATED",
      entityType: "OwnerProfile",
      entityId: "seed_owner_profile_5",
      metadata: { source: "seed", risk: "Suspended owner with rejected documents." },
    },
  ];

  for (const [index, entry] of auditEntries.entries()) {
    await prisma.auditLog.create({
      data: {
        ...entry,
        createdAt: new Date(Date.now() - (index + 1) * 3600000),
      },
    });
  }
}

async function main() {
  console.log("Resetting development database...");
  await resetDatabase();

  console.log("Seeding users and owner profiles...");
  await seedUsers();

  console.log("Seeding amenities...");
  const amenityIdBySlug = await seedAmenities();

  console.log("Seeding owner KYC documents and package requests...");
  await seedOwnerDocumentsAndPackages();

  console.log("Seeding Hyderabad PG properties...");
  const properties = await seedProperties(amenityIdBySlug);

  console.log("Seeding leads and visits...");
  await seedLeadsAndVisits(properties);

  console.log("Seeding saved properties and reviews...");
  await seedReviewsAndSavedProperties(properties);

  console.log("Seeding admin audit history...");
  await seedAuditLogs(properties);

  console.log("Seed complete.");
  console.log(`Admin: ${adminUser.email}`);
  console.log(`Owner profiles: ${ownerSeeds.map((owner) => owner.ownerId).join(", ")}`);
  console.log(`Properties: ${properties.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

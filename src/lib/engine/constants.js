/**
 * ABES Cloud Fictional Rate Card & Core Constants
 * Billing period: 30 days = 720 hours.
 * All monetary values are strictly in Indian Rupees (INR / ₹).
 */

export const HOURS_PER_MONTH = 720; // 30 days × 24 hours
export const DAYS_PER_MONTH = 30;
export const TARGET_UTILIZATION = 0.70; // 70% target instance utilization
export const MIN_INSTANCES = 1;
export const SCALE_UP_DELAY_HOURS = 1; // Requested instances arrive next hour (t + 1)
export const ON_PREMISE_AMORTIZATION_MONTHS = 36;

/**
 * Official ABES Cloud pricing rate card (INR).
 * Never silently invent missing prices; every rate used by the engine lives here.
 */
export const ABES_RATE_CARD = {
  currency: "INR",
  hoursPerMonth: HOURS_PER_MONTH,
  iaas: {
    small: {
      id: "small",
      name: "IaaS Small VM",
      hourlyPrice: 4, // ₹4/hour
      capacityRps: 100, // 100 requests/second
    },
    medium: {
      id: "medium",
      name: "IaaS Medium VM",
      hourlyPrice: 8, // ₹8/hour
      capacityRps: 200, // 200 requests/second
    },
    large: {
      id: "large",
      name: "IaaS Large VM",
      hourlyPrice: 16, // ₹16/hour
      capacityRps: 400, // 400 requests/second
    },
  },
  reservedDiscountRate: 0.40, // 40% discount -> pay 0.60× of on-demand
  reservedMultiplier: 0.60,
  paas: {
    id: "paas",
    name: "PaaS Instance",
    hourlyPrice: 6, // ₹6/hour
    capacityRps: 150, // 150 requests/second
  },
  saas: {
    id: "saas",
    name: "SaaS Subscription",
    pricePerUserMonth: 150, // ₹150/user/month (unlimited capacity)
    capacityRps: Infinity,
  },
  onPremise: {
    id: "on-premise",
    name: "On-Premise Server",
    hardwareCost: 240000, // ₹2,40,000 one-time hardware purchase per server
    amortizationMonths: ON_PREMISE_AMORTIZATION_MONTHS, // 36 months
    monthlyAmortization: 240000 / ON_PREMISE_AMORTIZATION_MONTHS, // ₹6,666.67/month
    monthlyUpkeep: 3000, // ₹3,000/month upkeep per server
    capacityRps: 400, // 400 requests/second
  },
  storagePerGbMonth: 2, // ₹2/GB/month
  dataTransferPerGb: 5, // ₹5/GB egress
};

export const DEFAULT_PRICING_CONFIG = {
  currency: "INR",
  exchangeRate: 1,
  // Flat mirror fields for Settings editor overrides
  iaasSmallHourly: ABES_RATE_CARD.iaas.small.hourlyPrice,
  iaasMediumHourly: ABES_RATE_CARD.iaas.medium.hourlyPrice,
  iaasLargeHourly: ABES_RATE_CARD.iaas.large.hourlyPrice,
  reservedMultiplier: ABES_RATE_CARD.reservedMultiplier,
  paasHourly: ABES_RATE_CARD.paas.hourlyPrice,
  saasPerUserMonth: ABES_RATE_CARD.saas.pricePerUserMonth,
  onPremHardwareCost: ABES_RATE_CARD.onPremise.hardwareCost,
  onPremUpkeepMonthly: ABES_RATE_CARD.onPremise.monthlyUpkeep,
  onPremAmortizationMonths: ABES_RATE_CARD.onPremise.amortizationMonths,
  storagePerGbMonth: ABES_RATE_CARD.storagePerGbMonth,
  dataTransferPerGb: ABES_RATE_CARD.dataTransferPerGb,
  targetUtilization: TARGET_UTILIZATION,
  scaleUpDelayHours: SCALE_UP_DELAY_HOURS,
};

export const CURRENCY_META = {
  INR: { symbol: "₹", label: "Indian Rupee (INR)", rate: 1 },
  USD: { symbol: "$", label: "US Dollar (USD)", rate: 1 / 84 },
  EUR: { symbol: "€", label: "Euro (EUR)", rate: 1 / 91 },
  GBP: { symbol: "£", label: "British Pound (GBP)", rate: 1 / 106 },
};

export const REGIONS = [
  { id: "ap-south", name: "ABES India (Primary)", multiplier: 1.0, latency: "Ultra-Low (India)" },
  { id: "ap-south-2", name: "ABES West (Mumbai)", multiplier: 1.0, latency: "Low (West)" },
  { id: "us-east", name: "Global East (Virginia)", multiplier: 1.0, latency: "Low (US)" },
  { id: "eu-west", name: "Global Europe (Ireland)", multiplier: 1.0, latency: "Low (EU)" },
];

export const REGION_MAP = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

export const VM_TIER_OPTIONS = [
  { id: "auto", label: "Auto-Select Best Fit" },
  { id: "small", label: "Small VM — ₹4/hr (100 RPS)" },
  { id: "medium", label: "Medium VM — ₹8/hr (200 RPS)" },
  { id: "large", label: "Large VM — ₹16/hr (400 RPS)" },
];

export const TRAFFIC_PATTERNS = [
  {
    id: "business-hours",
    name: "Business Hours (9–5)",
    description: "Predictable daytime surge with quiet nights and minimal off-peak load.",
    multipliers: [
      0.18, 0.15, 0.12, 0.12, 0.15, 0.24, 0.42, 0.62,
      0.85, 0.96, 1.0, 0.92, 0.72, 0.88, 0.98, 0.94,
      0.82, 0.65, 0.48, 0.36, 0.28, 0.24, 0.2, 0.18,
    ],
  },
  {
    id: "ecommerce-peak",
    name: "E-Commerce Evening Peak",
    description: "Moderate morning traffic climbing sharply into evening shopping hours.",
    multipliers: [
      0.22, 0.16, 0.14, 0.12, 0.14, 0.2, 0.32, 0.46,
      0.6, 0.66, 0.72, 0.76, 0.8, 0.76, 0.74, 0.82,
      0.88, 0.94, 1.0, 0.97, 0.92, 0.74, 0.5, 0.3,
    ],
  },
  {
    id: "spiky-viral",
    name: "Sudden Spike / Flash Sale",
    description: "Low baseline interrupted by sharp sudden bursts testing 1-hour scale-up delay.",
    multipliers: [
      0.18, 0.16, 0.15, 0.14, 0.16, 0.18, 0.22, 0.28,
      0.32, 0.88, 1.0, 0.55, 0.3, 0.26, 0.28, 0.92,
      0.7, 0.34, 0.86, 0.96, 0.48, 0.3, 0.22, 0.18,
    ],
  },
  {
    id: "global-flat",
    name: "Steady 24/7 Load",
    description: "Consistent usage across all 24 hours with minimal peak-to-trough variation.",
    multipliers: [
      0.78, 0.76, 0.75, 0.74, 0.76, 0.8, 0.84, 0.88,
      0.92, 0.95, 0.98, 1.0, 0.99, 0.97, 0.95, 0.93,
      0.91, 0.9, 0.88, 0.86, 0.85, 0.84, 0.82, 0.8,
    ],
  },
];

export const PATTERN_MAP = Object.fromEntries(TRAFFIC_PATTERNS.map((p) => [p.id, p]));

// 24 hourly request rates in requests per second (RPS)
export const DEFAULT_HOURLY_TRAFFIC = [
  55, 42, 36, 32, 38, 52, 84, 128,
  175, 210, 235, 250, 265, 248, 240, 268,
  295, 330, 360, 345, 310, 245, 165, 95,
];

export const DEFAULT_WORKLOAD = {
  name: "E-commerce",
  industry: "retail",
  workloadType: "web-app",
  users: 250,
  concurrentPeakUsers: 360,
  computeVcpu: 8,
  memoryGb: 32,
  storageGb: 500,
  bandwidthGb: 300,
  monthlyBudget: 40000,
  teamSize: 5,
  controlNeed: 3, // 1 low - 5 high
  customizationNeed: 3, // 1 low - 5 high
  timeToMarket: 4, // 1 relaxed - 5 urgent
  trafficVariability: 4, // 1 steady - 5 extreme spikes
  complianceLevel: "medium", // low | medium | high | strict
  osControlRequired: false,
  dataOnCampus: false,
  managedPreferred: true,
  readyToUsePreferred: false,
  hasLegacySystems: false,
  sharedConsortium: false,
  region: "ap-south",
  vmTier: "auto", // auto | small | medium | large
  trafficPattern: "ecommerce-peak",
  hourlyTraffic: DEFAULT_HOURLY_TRAFFIC,
  scaleUpThreshold: 70, // 70% target utilization
  scaleDownThreshold: 35,
  minInstances: 1,
  maxInstances: 40,
  fixedHeadroomPct: 0,
  availabilityTarget: "99.9",
};

export const WORKLOAD_PRESETS = [
  {
    id: "college-erp",
    label: "College ERP",
    tag: "On-Campus",
    description: "Student records, attendance, exams, and fee portal requiring OS control and campus residency.",
    values: {
      name: "College ERP",
      industry: "research",
      workloadType: "enterprise-erp",
      users: 1200,
      concurrentPeakUsers: 320,
      computeVcpu: 8,
      memoryGb: 32,
      storageGb: 800,
      bandwidthGb: 250,
      monthlyBudget: 35000,
      teamSize: 4,
      controlNeed: 4,
      customizationNeed: 4,
      timeToMarket: 2,
      trafficVariability: 3,
      complianceLevel: "high",
      osControlRequired: true,
      dataOnCampus: true,
      managedPreferred: false,
      readyToUsePreferred: false,
      hasLegacySystems: true,
      sharedConsortium: false,
      region: "ap-south",
      vmTier: "medium",
      trafficPattern: "business-hours",
      hourlyTraffic: [
        20, 15, 12, 10, 14, 28, 65, 140,
        240, 300, 320, 290, 180, 260, 310, 275,
        210, 130, 75, 50, 40, 32, 26, 22,
      ],
      minInstances: 1,
      maxInstances: 20,
    },
  },
  {
    id: "food-delivery",
    label: "Food Delivery",
    tag: "Meal Spikes",
    description: "Order dispatch and live tracking surging abruptly at lunch and dinner hours.",
    values: {
      name: "Food Delivery",
      industry: "retail",
      workloadType: "web-app",
      users: 900,
      concurrentPeakUsers: 560,
      computeVcpu: 12,
      memoryGb: 48,
      storageGb: 600,
      bandwidthGb: 480,
      monthlyBudget: 50000,
      teamSize: 6,
      controlNeed: 2,
      customizationNeed: 4,
      timeToMarket: 5,
      trafficVariability: 5,
      complianceLevel: "medium",
      osControlRequired: false,
      dataOnCampus: false,
      managedPreferred: true,
      readyToUsePreferred: false,
      hasLegacySystems: false,
      sharedConsortium: false,
      region: "ap-south",
      vmTier: "medium",
      trafficPattern: "spiky-viral",
      hourlyTraffic: [
        65, 42, 30, 24, 22, 32, 58, 95,
        140, 175, 220, 420, 540, 430, 210, 145,
        195, 340, 510, 560, 490, 320, 180, 95,
      ],
      minInstances: 1,
      maxInstances: 25,
    },
  },
  {
    id: "ecommerce",
    label: "E-commerce",
    tag: "Elastic Peak",
    description: "Storefront, catalog search, checkout, and evening flash-sale traffic surges.",
    values: {
      name: "E-commerce",
      industry: "retail",
      workloadType: "web-app",
      users: 250,
      concurrentPeakUsers: 360,
      computeVcpu: 8,
      memoryGb: 32,
      storageGb: 500,
      bandwidthGb: 300,
      monthlyBudget: 40000,
      teamSize: 5,
      controlNeed: 3,
      customizationNeed: 3,
      timeToMarket: 4,
      trafficVariability: 4,
      complianceLevel: "medium",
      osControlRequired: false,
      dataOnCampus: false,
      managedPreferred: true,
      readyToUsePreferred: false,
      hasLegacySystems: false,
      sharedConsortium: false,
      region: "ap-south",
      vmTier: "auto",
      trafficPattern: "ecommerce-peak",
      hourlyTraffic: DEFAULT_HOURLY_TRAFFIC,
      minInstances: 1,
      maxInstances: 20,
    },
  },
  {
    id: "educational-platform",
    label: "Educational Platform",
    tag: "LMS + Sharing",
    description: "Online courses, quizzes, and shared university content delivery platform.",
    values: {
      name: "Educational Platform",
      industry: "research",
      workloadType: "saas-product",
      users: 180,
      concurrentPeakUsers: 210,
      computeVcpu: 6,
      memoryGb: 24,
      storageGb: 1200,
      bandwidthGb: 650,
      monthlyBudget: 32000,
      teamSize: 3,
      controlNeed: 2,
      customizationNeed: 2,
      timeToMarket: 5,
      trafficVariability: 3,
      complianceLevel: "medium",
      osControlRequired: false,
      dataOnCampus: false,
      managedPreferred: false,
      readyToUsePreferred: true,
      hasLegacySystems: false,
      sharedConsortium: true,
      region: "ap-south",
      vmTier: "small",
      trafficPattern: "business-hours",
      hourlyTraffic: [
        24, 18, 14, 12, 16, 30, 56, 98,
        142, 175, 192, 184, 148, 165, 188, 200,
        210, 198, 185, 168, 140, 102, 62, 36,
      ],
      minInstances: 1,
      maxInstances: 15,
    },
  },
  {
    id: "custom-workload",
    label: "Custom Workload",
    tag: "Editable",
    description: "Balanced starter profile where every RPS value, resource, and flag is editable.",
    values: {
      name: "Custom Workload",
      industry: "technology",
      workloadType: "internal-tool",
      users: 80,
      concurrentPeakUsers: 120,
      computeVcpu: 4,
      memoryGb: 16,
      storageGb: 200,
      bandwidthGb: 100,
      monthlyBudget: 20000,
      teamSize: 2,
      controlNeed: 2,
      customizationNeed: 2,
      timeToMarket: 4,
      trafficVariability: 3,
      complianceLevel: "low",
      osControlRequired: false,
      dataOnCampus: false,
      managedPreferred: false,
      readyToUsePreferred: true,
      hasLegacySystems: false,
      sharedConsortium: false,
      region: "ap-south",
      vmTier: "small",
      trafficPattern: "business-hours",
      hourlyTraffic: [
        18, 16, 15, 15, 18, 26, 44, 70,
        94, 110, 120, 114, 96, 104, 112, 108,
        92, 74, 56, 42, 34, 28, 24, 20,
      ],
      minInstances: 1,
      maxInstances: 12,
    },
  },
];

export const COMPLIANCE_LEVELS = [
  { id: "low", label: "Low (Standard Web)", description: "General data, basic TLS & backups." },
  { id: "medium", label: "Medium (SOC 2 / GDPR)", description: "Customer PII requiring audit trails." },
  { id: "high", label: "High (HIPAA / ISO 27001)", description: "Sensitive health or regulated records." },
  { id: "strict", label: "Strict (PCI-DSS / Sovereignty)", description: "Strict local residency or financial mandates." },
];

export const WORKLOAD_TYPES = [
  { id: "web-app", label: "Custom Web / API Application" },
  { id: "saas-product", label: "Multi-Tenant SaaS / LMS" },
  { id: "internal-tool", label: "Standard Internal Tool / CRM" },
  { id: "data-analytics", label: "Data Analytics / AI Pipeline" },
  { id: "enterprise-erp", label: "Enterprise Core / College ERP" },
];

export const INDUSTRIES = [
  { id: "technology", label: "Technology & Software" },
  { id: "retail", label: "Retail & E-Commerce" },
  { id: "finance", label: "Banking & FinTech" },
  { id: "healthcare", label: "Healthcare & Life Sciences" },
  { id: "research", label: "Education & Research" },
  { id: "government", label: "Government & Public Sector" },
  { id: "enterprise", label: "General Enterprise" },
];

export const SERVICE_MODEL_INFO = {
  IaaS: {
    key: "IaaS",
    name: "Infrastructure as a Service",
    shortName: "IaaS",
    examples: "ABES Cloud Small/Medium/Large VMs, AWS EC2, Azure VMs",
    bestFor: "Custom architectures, OS-level control, kernel tuning, and legacy lift-and-shift.",
    pros: [
      "Full control over OS, runtime, firewall, and custom binaries",
      "Reserved pricing unlocks a 40% discount on steady 720h workloads",
      "Supports Small (100 RPS), Medium (200 RPS), and Large (400 RPS) VM tiers",
    ],
    cons: [
      "Requires engineering effort for OS patching and cluster operations",
      "Slower setup and deployment compared to managed PaaS or SaaS",
      "Over-provisioning idle VMs increases monthly spend quickly",
    ],
  },
  PaaS: {
    key: "PaaS",
    name: "Platform as a Service",
    shortName: "PaaS",
    examples: "ABES PaaS (₹6/hr · 150 RPS), Vercel, Cloud Run, App Service",
    bestFor: "Modern web apps, APIs, microservices, and agile teams prioritizing delivery speed.",
    pros: [
      "Flat ₹6/hour managed instance rate handling 150 RPS each",
      "Managed OS patching, load balancing, and zero server administration",
      "Balanced price-per-capacity (₹0.04/RPS-hr) matching IaaS compute rates",
    ],
    cons: [
      "No root/kernel OS access for custom system daemons",
      "Slightly less networking flexibility than dedicated IaaS VMs",
      "May introduce mild platform lock-in for provider-specific services",
    ],
  },
  SaaS: {
    key: "SaaS",
    name: "Software as a Service",
    shortName: "SaaS",
    examples: "ABES SaaS (₹150/user/mo), Google Workspace, Salesforce, Moodle Cloud",
    bestFor: "Ready-to-use workflows like CRM, collaboration, helpdesk, and standard LMS portals.",
    pros: [
      "Simple ₹150/user/month subscription with unlimited capacity",
      "Zero infrastructure provisioning, scaling delay, or SLA tuning required",
      "Fastest time-to-value for small-to-medium user populations",
    ],
    cons: [
      "Per-user billing scales linearly and can get costly at thousands of users",
      "Limited customization beyond vendor configuration and APIs",
      "Not suited for strict on-campus residency or custom OS workloads",
    ],
  },
};

export const DEPLOYMENT_MODEL_INFO = {
  Public: {
    key: "Public",
    name: "Public Cloud",
    examples: "ABES Public Cloud, AWS, Google Cloud, Azure",
    bestFor: "Elastic web/mobile workloads, startups, and spiky consumer traffic.",
    pros: [
      "Instant access to elastic scaling pools with zero upfront CapEx",
      "Pay strictly for active compute hours, storage, and transfer",
      "Ideal when data does not require on-campus physical isolation",
    ],
    cons: [
      "Multi-tenant infrastructure may violate strict residency rules",
      "Data transfer egress (₹5/GB) grows with heavy outbound traffic",
      "Requires active monitoring to avoid over-provisioning waste",
    ],
  },
  Private: {
    key: "Private",
    name: "Private Cloud",
    examples: "On-Premise Server (₹2,40,000 / 36mo + ₹3,000/mo upkeep)",
    bestFor: "Strict campus data residency, regulated workloads, and steady predictable demand.",
    pros: [
      "Full physical isolation and strict on-campus data sovereignty",
      "Predictable monthly cost after 36-month hardware amortisation",
      "Eliminates multi-tenant security and external egress concerns",
    ],
    cons: [
      "Requires ₹2,40,000 one-time hardware purchase per 400 RPS server",
      "Fixed capacity struggles during sudden traffic surges",
      "Ongoing ₹3,000/month upkeep and local IT administration",
    ],
  },
  Hybrid: {
    key: "Hybrid",
    name: "Hybrid Cloud",
    examples: "On-Campus Core + ABES Public Cloud Burst",
    bestFor: "Campuses and enterprises keeping core data local while bursting web traffic elastically.",
    pros: [
      "Satisfies on-campus residency for sensitive databases",
      "Handles seasonal spikes via public cloud elastic scaling",
      "Smooth phased migration path for legacy ERP systems",
    ],
    cons: [
      "Higher integration complexity across local and cloud networks",
      "Requires managing both private hardware and public cloud policies",
      "Cross-environment traffic adds network planning overhead",
    ],
  },
  Community: {
    key: "Community",
    name: "Community Cloud",
    examples: "University Consortium Clouds, Research Grids, GovCloud",
    bestFor: "Institutions sharing compliance standards, datasets, or academic missions.",
    pros: [
      "Shared governance tailored to peer sector regulations",
      "Facilitates controlled collaboration across universities/partners",
      "Balances isolation with shared operational expertise",
    ],
    cons: [
      "Smaller ecosystem and fewer regions than commercial public cloud",
      "Governance changes require consortium alignment",
      "Not suited for standalone commercial consumer apps",
    ],
  },
};

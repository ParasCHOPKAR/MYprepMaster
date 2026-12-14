export type EnvironmentSectionId =
  | "ecology"
  | "biodiversity"
  | "natural_resources"
  | "pollution"
  | "climate_change"
  | "laws_policies"
  | "mains_special"
  | "maharashtra_env";

export interface EnvironmentChapter {
  chapterNo: number;
  title: string;
  examStage: "PRELIMS_AND_MAINS" | "MAINS_GROUP_B" | "MAHARASHTRA_FOCUS";
  syllabusVersion: string;
  isOfficialTopic: boolean;
  topics: string[];
}

export interface EnvironmentSection {
  id: EnvironmentSectionId;
  title: string;
  marathiTitle: string;
  chapterCount: number;
  chapters: EnvironmentChapter[];
}

export interface EnvironmentMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const OFFICIAL_ENVIRONMENT_SCOPE = {
  stages: [
    {
      examStage: "Group B Prelims",
      coverage:
        "Prepare relevant environmental basics through Geography, General Science and current affairs; do not label it a separate official paper heading",
    },
    {
      examStage: "Group C Prelims",
      coverage:
        "Same approach: integrate relevant concepts with Geography, General Science and current affairs",
    },
    {
      examStage: "Group B Mains",
      coverage:
        "Environment, human development, sustainable development, natural-resource conservation (especially forests), pollution, environmental disasters and institutions",
    },
    {
      examStage: "Group C Mains",
      coverage:
        "Environment under Geography; environmental concepts also connect with General Science and Technology",
    },
  ],
  curriculumNote:
    "Environment is not a separate subject heading in the common Group C Prelims syllabus. Each topic below carries examStage, syllabusVersion and isOfficialTopic metadata so you can distinguish explicit Mains headings from integrated Geography/Science study modules.",
  officialReferences: [
    { label: "Ministry of Environment, Forest and Climate Change (MoEFCC)", url: "https://moef.gov.in" },
    { label: "Maharashtra Pollution Control Board (MPCB)", url: "https://www.mpcb.gov.in" },
    { label: "Maharashtra Forest Department", url: "https://mahaforest.gov.in" },
    { label: "National Biodiversity Authority", url: "https://nbaindia.org" },
    { label: "IUCN Red List", url: "https://www.iucnredlist.org" },
    { label: "Ramsar Convention", url: "https://www.ramsar.org" },
    { label: "NCERT Textbooks", url: "https://ncert.nic.in/textbook.php" },
  ],
};

export const ENVIRONMENT_SECTIONS: EnvironmentSection[] = [
  {
    id: "ecology",
    title: "Ecology – Basic Concepts & Ecosystems",
    marathiTitle: "परिसंस्था आणि पर्यावरणीय मूलतत्त्वे",
    chapterCount: 7,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Introduction to Environment",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Meaning, definition & components of environment (biotic, abiotic, natural & human-made)",
          "Lithosphere, hydrosphere, atmosphere and biosphere; human-environment relationship & awareness",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Ecology – Basic Concepts",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Organism, population, community and ecosystem; habitat & ecological niche",
          "Ecological tolerance, adaptation & balance",
          "Ecological interactions: competition, predation, parasitism and mutualism",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Ecosystem",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Definition, structure & functions; producers, consumers and decomposers",
          "Terrestrial ecosystems (forest, grassland, desert) & Aquatic ecosystems (freshwater, marine)",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Food Chain and Food Web",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Grazing food chain, detritus food chain, food web & trophic levels",
          "Ecological pyramids (numbers, biomass & upright pyramid of energy) & energy flow",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Ecological Cycles",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Water, Carbon, Nitrogen, Oxygen, Phosphorus & Sulphur biogeochemical cycles",
          "Human impact on biogeochemical cycles",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Ecological Succession",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Primary & secondary succession; Hydrarch & Xerarch succession",
          "Pioneer species, climax community & ecological restoration",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Population and Community Ecology",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Population characteristics, density, birth rate, death rate, growth & carrying capacity",
          "Population interactions, community structure & ecological stability",
        ],
      },
    ],
  },
  {
    id: "biodiversity",
    title: "Biodiversity and Conservation",
    marathiTitle: "जैवविविधता आणि संवर्धन",
    chapterCount: 7,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Biodiversity",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Genetic, species and ecosystem diversity; meaning & importance",
          "Biodiversity hotspots, endemic, native, exotic & threatened species",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Biodiversity in India",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Himalayan, Western Ghats, Eastern Ghats, Coastal, Marine & Island biodiversity",
          "Forest and wetland biodiversity across India",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Biodiversity in Maharashtra",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mh-geo-2026",
        isOfficialTopic: true,
        topics: [
          "Western Ghats/Sahyadri, Konkan coastal mangroves & Vidarbha forests",
          "Melghat, Tadoba, Sanjay Gandhi National Park & Bhimashankar flora and fauna",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Threats to Biodiversity",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Habitat destruction & fragmentation, deforestation, poaching & illegal wildlife trade",
          "Invasive alien species, climate change, human-wildlife conflict & overexploitation",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Wildlife Conservation",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "In-situ: National parks, wildlife sanctuaries, biosphere, conservation & community reserves",
          "Ex-situ: Botanical gardens, zoological parks, seed banks and gene banks",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Important Indian Species",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Bengal tiger, Asiatic lion, Asian elephant, Snow leopard & One-horned rhinoceros",
          "Great Indian bustard, Gharial, Gangetic dolphin, Olive ridley turtle & endangered plants",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Species Categories and Conservation Status",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Extinct, Extinct in the wild, Critically endangered, Endangered, Vulnerable, Near threatened & Least concern",
          "IUCN Red List, CITES & Convention on Migratory Species (CMS)",
        ],
      },
    ],
  },
  {
    id: "natural_resources",
    title: "Natural Resources",
    marathiTitle: "नैसर्गिक साधनसंपत्ती",
    chapterCount: 5,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Forest Resources",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Forest types in India: Tropical evergreen, deciduous, thorn, montane & mangrove",
          "Forest products, deforestation, afforestation, reforestation & social forestry",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Water Resources",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Surface water, groundwater, rivers, lakes, wetlands & water scarcity",
          "Rainwater harvesting, watershed management, conservation & river pollution",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Soil Resources",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Soil formation, profile & types; erosion, degradation, desertification & salinity",
          "Soil conservation, organic farming & sustainable land management",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Mineral and Energy Resources",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Metallic & non-metallic minerals; coal, petroleum & natural gas",
          "Renewable energy: solar, wind, hydroelectric, biomass & nuclear energy",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Sustainable Resource Management",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Renewable vs non-renewable resources, resource conservation & sustainable consumption",
          "Circular economy, Reduce-Reuse-Recycle, efficiency & community-based conservation",
        ],
      },
    ],
  },
  {
    id: "pollution",
    title: "Environmental Pollution",
    marathiTitle: "पर्यावरण प्रदूषण",
    chapterCount: 6,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Air Pollution",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Primary vs secondary pollutants: PM10, PM2.5, SO₂, NOx, CO & ground-level ozone",
          "Indoor air pollution, Air Quality Index (AQI) & control measures",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Water Pollution",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Domestic sewage, industrial wastewater & agricultural runoff; eutrophication",
          "Dissolved Oxygen (DO), BOD, COD & water treatment methods",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Soil Pollution",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Chemical fertilisers, pesticides, industrial waste, heavy metals & plastics",
          "Soil remediation and bioremediation",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Noise Pollution",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Sources & decibel measurement of noise; effects on human health and wildlife",
          "Noise-control measures and standards",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Marine Pollution",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Oil spills, plastic pollution, microplastics, marine chemicals & coastal pollution",
          "Marine ecosystem degradation & control measures",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Solid Waste Management",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Municipal solid, industrial, biomedical, hazardous, electronic (e-waste) & plastic waste",
          "Waste segregation, composting, recycling & scientific landfill management",
        ],
      },
    ],
  },
  {
    id: "climate_change",
    title: "Climate Change and Global Environmental Issues",
    marathiTitle: "हवामान बदल व जागतिक पर्यावरणीय समस्या",
    chapterCount: 5,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Climate and Climate Change",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Weather vs climate, climate variability, global warming & climate change",
          "Greenhouse effect, greenhouse gases, carbon emissions, carbon footprint & feedback mechanisms",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Ozone Layer",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Atmosphere structure, ozone layer, depletion & ozone-depleting substances (ODS)",
          "Effects of depletion, Montreal Protocol & ozone protection measures",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Global Environmental Problems",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Acid rain, sea-level rise, glacier melting, ocean acidification & coral bleaching",
          "Desertification, biodiversity loss, deforestation & land degradation",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Climate Change Impacts",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Impacts on agriculture, water resources, forests, biodiversity, coasts & human health",
          "Extreme weather events & climate-related migration",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Climate Change Mitigation and Adaptation",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Mitigation vs adaptation, carbon sequestration, renewable energy & efficiency",
          "Climate-resilient agriculture, sustainable transport, disaster preparedness & community adaptation",
        ],
      },
    ],
  },
  {
    id: "laws_policies",
    title: "Environmental Laws, Policies and Institutions",
    marathiTitle: "पर्यावरण कायदे, धोरणे आणि संस्था",
    chapterCount: 5,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Important Environmental Laws in India",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Wildlife (Protection) Act 1972, Water Act 1974, Forest (Conservation) Act 1980 (amended) & Air Act 1981",
          "Environment (Protection) Act 1986, Biological Diversity Act 2002, NGT Act 2010 & CAF Act 2016",
          "Plastic waste & Solid waste management rules",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Environmental Governance",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "MoEFCC, Central Pollution Control Board (CPCB), State Pollution Control Boards (SPCBs) & NGT",
          "SEIAA, National Biodiversity Authority (NBA), Forest Survey of India (FSI) & NTCA",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Environmental Impact Assessment",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Meaning & purpose of EIA: screening, scoping, public consultation & impact prediction",
          "Mitigation measures, environmental clearance & monitoring",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Important International Conventions",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-integrated-2026",
        isOfficialTopic: false,
        topics: [
          "Ramsar Convention 1971, Stockholm 1972, CITES 1973, Vienna 1985 & Montreal Protocol 1987",
          "CBD 1992, UNFCCC 1992, Kyoto Protocol 1997, Paris Agreement 2015 & UNCCD",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: International Environmental Institutions",
        examStage: "PRELIMS_AND_MAINS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "UNEP, IPCC, IUCN & IUCN Red List, WWF, Global Environment Facility (GEF) & UNFCCC",
        ],
      },
    ],
  },
  {
    id: "mains_special",
    title: "Environment Topics for Mains – Group B Focus",
    marathiTitle: "मुख्य परीक्षा विशेष पर्यावरण अभ्यास",
    chapterCount: 7,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Human Development and Environment",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Human development–environment link, population pressure, urbanisation & industrialisation",
          "Environmental health, environmental justice & environmental education",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Sustainable Development",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Principles of sustainable development & SDGs; sustainable cities, agriculture & industry",
          "Green economy, circular economy, intergenerational equity & sustainable consumption",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Forest Conservation",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Importance of forests, causes/effects of deforestation & forest conservation policies",
          "Joint Forest Management, social forestry, agroforestry, forest rights & forest fire management",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Environmental Disasters",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Floods, droughts, landslides, cyclones, heat waves & forest fires",
          "Industrial accidents, chemical disasters, oil spills, DRR & environmental restoration",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Environmental Movements",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: false,
        topics: [
          "Chipko Movement, Appiko Movement, Narmada Bachao Andolan, Silent Valley & Bishnoi conservation",
          "Local forest conservation movements, NGOs & citizen participation",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Environmental Institutions and Organisations",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Roles of national & international bodies, CPCB/SPCB monitoring & public participation",
          "Environmental compliance and enforcement",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Environmental Case Studies",
        examStage: "MAINS_GROUP_B",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: false,
        topics: [
          "Urban air pollution, river pollution, forest degradation & human-wildlife conflict",
          "Water scarcity, industrial pollution, coastal degradation & conservation success stories",
        ],
      },
    ],
  },
  {
    id: "maharashtra_env",
    title: "Maharashtra Environment",
    marathiTitle: "महाराष्ट्राचा पर्यावरण अभ्यास",
    chapterCount: 7,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Maharashtra's Natural Environment",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mh-geo-2026",
        isOfficialTopic: true,
        topics: [
          "Sahyadri, Konkan coastal, Deccan Plateau, Vidarbha forest & Marathwada semi-arid ecosystems",
          "Major rivers, watersheds and climatic regions",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Forests of Maharashtra",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mh-geo-2026",
        isOfficialTopic: true,
        topics: [
          "Forest types, distribution, resources, degradation & forest fires",
          "Afforestation programmes, community forest management & challenges",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: National Parks and Wildlife Sanctuaries",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mh-geo-2026",
        isOfficialTopic: true,
        topics: [
          "Tiger Reserves: Tadoba-Andhari, Melghat, Pench (MH), Sahyadri & Navegaon-Nagzira",
          "National Parks & Sanctuaries: Sanjay Gandhi NP, Chandoli NP, Gugamal NP, Bhimashankar, Radhanagari, Great Indian Bustard & Koyna",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Important Environmental Sites",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mh-geo-2026",
        isOfficialTopic: true,
        topics: [
          "Lonar Lake, Thane Creek Flamingo Sanctuary & Nandur Madhameshwar Wetland (Ramsar sites)",
          "Jaikwadi, Karnala Bird Sanctuary, Bhigwan wetland & Mumbai/Konkan mangroves",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Maharashtra's Environmental Challenges",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Marathwada water scarcity, droughts, groundwater depletion, urban air, river & industrial pollution",
          "Mining degradation, human-wildlife conflict, deforestation & coastal/mangrove erosion",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Maharashtra's Conservation Initiatives",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Tiger, mangrove & wetland conservation, wildlife protection & state forest programmes",
          "Watershed & water conservation movements, community conservation & MH State Biodiversity Board",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Maharashtra Environmental Administration",
        examStage: "MAHARASHTRA_FOCUS",
        syllabusVersion: "mpsc-mains-gb-2026",
        isOfficialTopic: true,
        topics: [
          "Maharashtra Forest Department, MPCB, State Environment Dept & State Biodiversity Board",
          "Municipal responsibilities, environmental clearances & state environmental policies",
        ],
      },
    ],
  },
];

export const MAHARASHTRA_PROTECTED_SITES = [
  { name: "Tadoba-Andhari Tiger Reserve", category: "Tiger Reserve", region: "Chandrapur (Vidarbha)" },
  { name: "Melghat Tiger Reserve", category: "Tiger Reserve", region: "Amravati (Satpura)" },
  { name: "Pench Tiger Reserve (MH)", category: "Tiger Reserve", region: "Nagpur" },
  { name: "Sahyadri Tiger Reserve", category: "Tiger Reserve", region: "Satara–Sangli–Kolhapur–Ratnagiri" },
  { name: "Navegaon-Nagzira Tiger Reserve", category: "Tiger Reserve", region: "Gondia–Bhandara" },
  { name: "Sanjay Gandhi National Park", category: "National Park", region: "Mumbai–Thane" },
  { name: "Chandoli National Park", category: "National Park", region: "Sangli–Satara–Kolhapur" },
  { name: "Gugamal National Park", category: "National Park", region: "Amravati (Melghat)" },
  { name: "Bhimashankar & Koyna WLS", category: "Wildlife Sanctuaries", region: "Western Ghats" },
  { name: "Radhanagari & Great Indian Bustard WLS", category: "Wildlife Sanctuaries", region: "Kolhapur & Solapur" },
  { name: "Lonar Lake, Thane Creek Flamingo & Nandur Madhameshwar", category: "Ramsar Wetlands", region: "Buldhana, Mumbai/Thane, Nashik" },
  { name: "Jaikwadi, Karnala & Bhigwan", category: "Wetland / Bird Sites", region: "Chhatrapati Sambhajinagar, Raigad, Pune/Solapur" },
];

export const ENVIRONMENT_ACTS_AND_CONVENTIONS = [
  { year: "1971", name: "Ramsar Convention", scope: "International conservation & sustainable use of wetlands" },
  { year: "1972", name: "Wildlife (Protection) Act & Stockholm Conference", scope: "Indian wildlife schedules/protected areas & UN human environment milestone" },
  { year: "1973", name: "CITES", scope: "Regulates international trade in endangered flora & fauna" },
  { year: "1974", name: "Water (Prevention & Control of Pollution) Act", scope: "Created CPCB & State Pollution Control Boards" },
  { year: "1980", name: "Forest (Conservation) Act (as amended)", scope: "Restricts diversion of forest land for non-forest uses" },
  { year: "1981", name: "Air (Prevention & Control of Pollution) Act", scope: "Controls & abates air pollution via CPCB/SPCBs" },
  { year: "1985 / 1987", name: "Vienna Convention & Montreal Protocol", scope: "Phase-out of ozone-depleting substances (ODS)" },
  { year: "1986", name: "Environment (Protection) Act", scope: "Umbrella legislation for environmental standards & EIA" },
  { year: "1992", name: "CBD & UNFCCC (Rio Earth Summit)", scope: "Biodiversity conservation & global climate change framework" },
  { year: "2002", name: "Biological Diversity Act", scope: "NBA, State Biodiversity Boards & equitable benefit sharing" },
  { year: "2010", name: "National Green Tribunal (NGT) Act", scope: "Specialised tribunal for fast environmental dispute resolution" },
  { year: "2015 / 2016", name: "Paris Agreement & CAF Act", scope: "Climate warming mitigation (NDCs) & Compensatory Afforestation Fund" },
];

export const PRELIMS_VS_MAINS_ENVIRONMENT = [
  { area: "Ecology", prelims: "Definitions, ecosystems, food chains", mains: "Ecosystem functioning and ecological balance" },
  { area: "Biodiversity", prelims: "Species, hotspots, protected areas", mains: "Threats, conservation and case studies" },
  { area: "Natural resources", prelims: "Forests, water, soil, minerals", mains: "Resource management and sustainable use" },
  { area: "Pollution", prelims: "Pollutants, sources, effects", mains: "Control measures, laws and governance" },
  { area: "Climate change", prelims: "Greenhouse gases, protocols", mains: "Impacts, mitigation and adaptation" },
  { area: "Laws", prelims: "Acts, institutions, conventions", mains: "Implementation, challenges and effectiveness" },
  { area: "Maharashtra", prelims: "Parks, forests, wetlands, rivers", mains: "State-specific environmental problems and solutions" },
  { area: "Disaster management", prelims: "Disaster types and basic facts", mains: "Environmental disaster prevention and management" },
];

export const ENVIRONMENT_SIX_WEEK_TIMETABLE = [
  { week: "Week 1", topics: "Ecology, ecosystems, food chains and ecological cycles", target: "100 MCQs" },
  { week: "Week 2", topics: "Biodiversity, wildlife and conservation", target: "120 MCQs" },
  { week: "Week 3", topics: "Natural resources and pollution", target: "120 MCQs" },
  { week: "Week 4", topics: "Climate change and environmental issues", target: "100 MCQs" },
  { week: "Week 5", topics: "Laws, policies, institutions and sustainable development", target: "100 MCQs" },
  { week: "Week 6", topics: "Maharashtra environment and Mains answer practice", target: "150 MCQs + 5 answers" },
];

export const DAILY_ENVIRONMENT_ROUTINE = [
  { activity: "New topic", minutes: "45 minutes" },
  { activity: "Textbook and diagrams", minutes: "25 minutes" },
  { activity: "Short notes and facts", minutes: "20 minutes" },
  { activity: "MCQs", minutes: "20 minutes" },
  { activity: "Review mistakes", minutes: "10 minutes" },
];

export const ENVIRONMENT_BOOK_RESOURCES = [
  {
    source: "NCERT Biology – Classes 11 and 12",
    role: "Useful for ecology, ecosystems, biodiversity, environmental issues and conservation concepts.",
  },
  {
    source: "Maharashtra State Board Geography – Classes 8 to 10",
    role: "Useful for Maharashtra's physical geography, natural resources, environment and regional issues.",
  },
  {
    source: "Shankar IAS – Environment (Selective)",
    role: "Supplementary reference for biodiversity, pollution, climate change & conventions — prioritise MPSC-relevant topics.",
  },
];

export const ENVIRONMENT_MINI_TEST_QUESTIONS: EnvironmentMiniMcq[] = [
  {
    id: "env_q1",
    question: "Q1. Which ecological pyramid is always upright?",
    options: [
      "Pyramid of numbers",
      "Pyramid of biomass",
      "Pyramid of energy",
      "None of these",
    ],
    correctIndex: 2,
    explanation:
      "The pyramid of energy is always upright because energy flows unidirectionally and ~90% is lost as heat at each successive trophic level.",
  },
  {
    id: "env_q2",
    question: "Q2. Which gas is the major contributor to human-caused global warming?",
    options: ["Oxygen", "Carbon dioxide", "Helium", "Neon"],
    correctIndex: 1,
    explanation:
      "Carbon dioxide (CO₂) from fossil fuel combustion, industry and deforestation is the primary anthropogenic greenhouse gas.",
  },
  {
    id: "env_q3",
    question: "Q3. What does the Ramsar Convention primarily concern?",
    options: ["Deserts", "Wetlands", "Mountains", "Oceans only"],
    correctIndex: 1,
    explanation:
      "Signed in 1971 in Ramsar (Iran), the Ramsar Convention focuses on the conservation and wise use of wetlands (e.g. Lonar Lake, Thane Creek, Nandur Madhameshwar in MH).",
  },
  {
    id: "env_q4",
    question: "Q4. Which organisation publishes the Red List of Threatened Species?",
    options: ["UNESCO", "IUCN", "WHO", "IMF"],
    correctIndex: 1,
    explanation:
      "The International Union for Conservation of Nature (IUCN) publishes the Red List assessing extinction risk globally.",
  },
  {
    id: "env_q5",
    question: "Q5. Which of these is an example of in-situ conservation?",
    options: ["Zoo", "Seed bank", "National park", "Botanical garden"],
    correctIndex: 2,
    explanation:
      "National parks conserve species inside their natural habitat (in-situ), whereas zoos, seed banks and botanical gardens are ex-situ methods.",
  },
];

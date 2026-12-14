export interface GeographyChapter {
  chapterNo: number;
  title: string;
  topics: string[];
}

export interface GeographyUnit {
  unitNo: number;
  title: string;
  referenceUrl?: string;
  referenceLabel?: string;
  chapters: GeographyChapter[];
}

export interface MapPracticeTopic {
  id: string;
  title: string;
  summary: string;
  highlights: string[];
}

export const OFFICIAL_GEOGRAPHY_SCOPE = {
  stages: [
    {
      stage: "Prelims",
      coverage:
        "Earth, world divisions, climate, latitude-longitude, Maharashtra soil, rainfall, crops, cities, rivers and industries",
    },
    {
      stage: "Mains Paper 2",
      coverage: "Physical, human and social Geography of India and Maharashtra",
    },
    {
      stage: "Additional Mains Prep",
      coverage: "Resources, agriculture, population, settlements, maps, Remote Sensing/GIS & geographical applications",
    },
  ],
  majorSections: [
    "Physical Geography",
    "World Geography",
    "Indian Geography",
    "Maharashtra Geography",
    "Human and Population Geography",
    "Economic and Agricultural Geography",
    "Environmental and Resource Geography",
    "Maps, locations and geographical data",
  ],
  curriculumNote:
    "The 40 Prelims chapters and 32 Mains chapters below form an expanded MyPrepMaster learning curriculum; MPSC names broader headings in official notifications.",
  officialReferences: [
    { label: "MPSC Official Portal", url: "https://mpsc.gov.in" },
    { label: "Group B Mains Revised Syllabus PDF (Geo Paper 2)", url: "https://mpscmaterial.com/wp-content/uploads/2022/12/MPSC-Non-Gazetted-Group-B-Combine-Mains-Syllabus-Updated.pdf#page=2" },
    { label: "Group C Mains Revised Syllabus PDF (Geo Paper 2)", url: "https://www.mahasarav.com/wp-content/uploads/2023/12/MPSC-Group-C-Mains-Syllabus.pdf#page=1" },
  ],
};

export const PRELIMS_GEOGRAPHY_UNITS: GeographyUnit[] = [
  {
    unitNo: 1,
    title: "Unit 1 – Earth and Solar System",
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1. Universe and Solar System",
        topics: [
          "Origin of the universe – basic concepts, galaxies & stars",
          "Solar system, Sun & planets in order",
          "Natural satellites, asteroids, comets & meteors",
          "Earth as a planet & its position in the Solar System",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2. Earth and its structure",
        topics: [
          "Shape and size of Earth",
          "Earth's interior: crust, mantle and core",
          "Lithosphere, hydrosphere, atmosphere & biosphere",
          "Continents, oceans & distribution of land and water",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3. Movements of Earth",
        topics: [
          "Rotation & revolution; day, night and seasons",
          "Solstices, equinoxes & leap year",
          "Local time, standard time & International Date Line",
        ],
      },
    ],
  },
  {
    unitNo: 2,
    title: "Unit 2 – Latitude, Longitude and Maps",
    chapters: [
      {
        chapterNo: 4,
        title: "Chapter 4. Latitudes and Longitudes",
        topics: [
          "Equator, Tropic of Cancer, Tropic of Capricorn, Arctic & Antarctic Circles",
          "Prime Meridian, Greenwich Mean Time (GMT) & Indian Standard Time (IST)",
          "Time difference calculations & International Date Line",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5. Maps and geographical representation",
        topics: [
          "Physical, political and thematic maps",
          "Scale, directions & conventional symbols",
          "Contours, topographical maps, coordinates & basic map reading",
        ],
      },
    ],
  },
  {
    unitNo: 3,
    title: "Unit 3 – Earth's Landforms and Physical Geography",
    chapters: [
      {
        chapterNo: 6,
        title: "Chapter 6. Interior forces of Earth",
        topics: [
          "Endogenic forces, tectonic movements, folding & faulting",
          "Earthquakes, volcanoes & mountain formation",
          "Plate tectonics & continental drift",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7. External forces",
        topics: [
          "Weathering, erosion, transportation & deposition",
          "River, wind, glacier & sea-wave actions",
          "Karst topography",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8. Major landforms",
        topics: [
          "Mountains, plateaus, plains, valleys & deserts",
          "Islands, coastal plains, deltas, estuaries & sand dunes",
        ],
      },
    ],
  },
  {
    unitNo: 4,
    title: "Unit 4 – Atmosphere and Climate",
    chapters: [
      {
        chapterNo: 9,
        title: "Chapter 9. Structure of atmosphere",
        topics: [
          "Composition of atmosphere & importance",
          "Troposphere, stratosphere, mesosphere, thermosphere & exosphere",
          "Ozone layer",
        ],
      },
      {
        chapterNo: 10,
        title: "Chapter 10. Temperature and atmospheric pressure",
        topics: [
          "Insolation, heat budget & distribution of temperature",
          "Temperature inversion & factors affecting temperature",
          "Atmospheric pressure belts & factors affecting pressure",
        ],
      },
      {
        chapterNo: 11,
        title: "Chapter 11. Winds",
        topics: [
          "Planetary winds: trade winds, westerlies & polar easterlies",
          "Local winds: land/sea breezes & mountain/valley breezes",
          "Jet streams & Coriolis force",
        ],
      },
      {
        chapterNo: 12,
        title: "Chapter 12. Humidity and rainfall",
        topics: [
          "Evaporation, condensation, humidity, clouds, fog, dew & frost",
          "Convectional, orographic & cyclonic rainfall",
          "Rainfall distribution",
        ],
      },
      {
        chapterNo: 13,
        title: "Chapter 13. Indian climate and monsoon",
        topics: [
          "Southwest & Northeast monsoons; Arabian Sea & Bay of Bengal branches",
          "Onset, withdrawal & monsoon variability",
          "Western disturbances, cyclones, droughts, floods & El Niño / La Niña",
          "Indian climatic regions",
        ],
      },
    ],
  },
  {
    unitNo: 5,
    title: "Unit 5 – World Geography",
    chapters: [
      {
        chapterNo: 14,
        title: "Chapter 14. Continents and oceans",
        topics: [
          "Asia, Africa, Europe, North America, South America, Australia & Antarctica",
          "Pacific, Atlantic, Indian, Southern & Arctic Oceans",
        ],
      },
      {
        chapterNo: 15,
        title: "Chapter 15. Major mountains and plateaus",
        topics: [
          "Himalayas, Alps, Andes, Rockies, Atlas & Ural Mountains",
          "Tibetan Plateau, Deccan Plateau, Brazilian Highlands & Ethiopian Highlands",
        ],
      },
      {
        chapterNo: 16,
        title: "Chapter 16. Major rivers and lakes",
        topics: [
          "Nile, Amazon, Mississippi-Missouri, Yangtze, Huang He, Congo, Danube & Volga",
          "Great Lakes, Caspian Sea, Lake Baikal & Victoria Lake",
        ],
      },
      {
        chapterNo: 17,
        title: "Chapter 17. Deserts, grasslands and forests",
        topics: [
          "Deserts: Sahara, Arabian, Gobi, Kalahari & Atacama",
          "Grasslands: Prairies, Pampas, Steppes, Veld & Downs",
          "Tropical rainforests, temperate forests, taiga & tundra",
        ],
      },
      {
        chapterNo: 18,
        title: "Chapter 18. World climatic regions",
        topics: [
          "Equatorial, Tropical monsoon, Savanna, Desert & Mediterranean climates",
          "Temperate grassland, marine west coast, continental, tundra & polar climates",
        ],
      },
    ],
  },
  {
    unitNo: 6,
    title: "Unit 6 – Indian Geography",
    chapters: [
      {
        chapterNo: 19,
        title: "Chapter 19. Location and geographical extent of India",
        topics: [
          "Latitudinal/longitudinal extent & Standard Meridian of India",
          "Neighbouring countries, States & Union Territories",
          "Coastal & maritime boundaries and strategic location",
        ],
      },
      {
        chapterNo: 20,
        title: "Chapter 20. Physiographic divisions of India",
        topics: [
          "Himalayan Mountains, Northern Plains, Peninsular Plateau, Indian Desert, Coastal Plains & Islands",
          "Western Ghats, Eastern Ghats, Aravalli, Vindhya & Satpura ranges",
        ],
      },
      {
        chapterNo: 21,
        title: "Chapter 21. Indian drainage system",
        topics: [
          "Himalayan rivers (Indus, Ganga, Brahmaputra)",
          "Peninsular rivers (Godavari, Krishna, Kaveri, Narmada, Tapi, Mahanadi)",
          "River basins, dams, multipurpose projects & water disputes",
        ],
      },
      {
        chapterNo: 22,
        title: "Chapter 22. Indian climate",
        topics: [
          "Monsoon mechanism, Southwest/Northeast monsoons & seasonal distribution",
          "Regional rainfall/temperature variation, cyclones, western disturbances, floods & droughts",
        ],
      },
      {
        chapterNo: 23,
        title: "Chapter 23. Indian soils",
        topics: [
          "Alluvial, black, red, laterite, desert & mountain soils",
          "Soil erosion, conservation, fertility & distribution",
        ],
      },
      {
        chapterNo: 24,
        title: "Chapter 24. Indian natural vegetation",
        topics: [
          "Tropical evergreen, deciduous, thorn, montane & mangrove forests",
          "National parks, wildlife sanctuaries & biosphere reserves",
        ],
      },
    ],
  },
  {
    unitNo: 7,
    title: "Unit 7 – Maharashtra Geography",
    chapters: [
      {
        chapterNo: 25,
        title: "Chapter 25. Location and geographical extent of Maharashtra",
        topics: [
          "Location, boundaries, area & neighbouring states",
          "Districts, administrative divisions, coastal boundaries & regions",
        ],
      },
      {
        chapterNo: 26,
        title: "Chapter 26. Physiographic divisions of Maharashtra",
        topics: [
          "Konkan coast, Sahyadri / Western Ghats & Maharashtra Plateau",
          "Desh, Marathwada & Vidarbha; Satpura, Ajanta & Balaghat ranges",
          "Major mountain passes, hills and valleys",
        ],
      },
      {
        chapterNo: 27,
        title: "Chapter 27. Rivers of Maharashtra",
        topics: [
          "Godavari, Krishna, Bhima, Tapi, Wardha, Wainganga & Narmada basins",
          "Koyna, Panchganga, Mula-Mutha, Purna, Penganga, Manjra & dams/reservoirs",
        ],
      },
      {
        chapterNo: 28,
        title: "Chapter 28. Climate of Maharashtra",
        topics: [
          "Tropical monsoon, coastal vs plateau climate & temperature variation",
          "Southwest monsoon, rain-shadow region, drought/flood-prone zones & coastal cyclones",
        ],
      },
      {
        chapterNo: 29,
        title: "Chapter 29. Soils of Maharashtra",
        topics: [
          "Black cotton (Regur), laterite, red, alluvial, mixed & saline/alkaline soils",
          "Regional distribution, erosion, conservation & crop suitability",
        ],
      },
      {
        chapterNo: 30,
        title: "Chapter 30. Agriculture of Maharashtra",
        topics: [
          "Food crops: rice, jowar, bajra, wheat, maize & pulses",
          "Cash & horticulture crops: sugarcane, cotton, soybean, groundnut, grapes, pomegranate & oranges",
          "Irrigation, dryland farming, agro-regions & challenges",
        ],
      },
      {
        chapterNo: 31,
        title: "Chapter 31. Natural resources of Maharashtra",
        topics: [
          "Minerals: coal, iron ore, manganese, limestone & bauxite",
          "Forest, water, fisheries, biodiversity, wildlife & energy resources",
        ],
      },
      {
        chapterNo: 32,
        title: "Chapter 32. Industries of Maharashtra",
        topics: [
          "Textiles, sugar, automobile, engineering, pharmaceuticals, chemicals, IT & food processing",
          "Industrial regions, MIDC areas, corridors, ports & trade",
        ],
      },
      {
        chapterNo: 33,
        title: "Chapter 33. Cities and transport in Maharashtra",
        topics: [
          "Mumbai, Pune, Nagpur, Nashik, Chhatrapati Sambhajinagar, Kolhapur, Solapur & Amravati",
          "Major ports, highways, railways, airports & urban development",
        ],
      },
    ],
  },
  {
    unitNo: 8,
    title: "Unit 8 – Human and Population Geography",
    chapters: [
      {
        chapterNo: 34,
        title: "Chapter 34. Population of India",
        topics: [
          "Population distribution, density, growth, birth & death rates",
          "Sex ratio, literacy rate, age composition, rural/urban split & census concepts",
        ],
      },
      {
        chapterNo: 35,
        title: "Chapter 35. Population of Maharashtra",
        topics: [
          "District-wise distribution, density, urbanisation & rural population",
          "Sex ratio, literacy, SC/ST distribution, growth & challenges",
        ],
      },
      {
        chapterNo: 36,
        title: "Chapter 36. Migration",
        topics: [
          "Internal, international, rural-to-urban, urban-to-urban & seasonal migration",
          "Push/pull factors, source/destination impacts & migration in Maharashtra",
        ],
      },
      {
        chapterNo: 37,
        title: "Chapter 37. Settlements",
        topics: [
          "Rural & urban settlements; compact, dispersed & linear patterns",
          "Slums, housing, urban infrastructure, nomadic settlements (tandas) & rural challenges",
        ],
      },
    ],
  },
  {
    unitNo: 9,
    title: "Unit 9 – Economic Geography",
    chapters: [
      {
        chapterNo: 38,
        title: "Chapter 38. Natural and mineral resources",
        topics: [
          "Coal, petroleum, iron ore, manganese, bauxite & limestone",
          "Water, forest, renewable & non-renewable resources",
        ],
      },
      {
        chapterNo: 39,
        title: "Chapter 39. Agriculture and agricultural regions",
        topics: [
          "Agricultural types, cropping patterns, irrigation & Green Revolution",
          "Agro-climatic regions, productivity, food security, livestock & fisheries",
        ],
      },
      {
        chapterNo: 40,
        title: "Chapter 40. Industrial and transport geography",
        topics: [
          "Industrial location factors (raw materials, labour, market)",
          "Transport networks: ports, railways, roads, airports, trade routes & MH industry",
        ],
      },
    ],
  },
];

export const MAINS_GEOGRAPHY_UNITS: GeographyUnit[] = [
  {
    unitNo: 1,
    title: "Mains Unit 1 – Physical Geography of India and Maharashtra",
    chapters: [
      { chapterNo: 1, title: "Chapter 1. Earth's physical structure", topics: ["Crust, mantle, core & lithosphere", "Plate tectonics, continental drift, mountain building, earthquakes & volcanism"] },
      { chapterNo: 2, title: "Chapter 2. Physiographic divisions of India", topics: ["Himalayas, Northern Plains, Central Highlands, Deccan Plateau", "Indian Desert, Coastal Plains, Islands & regional significance"] },
      { chapterNo: 3, title: "Chapter 3. Physiographic divisions of Maharashtra", topics: ["Konkan, Sahyadri, Maharashtra Plateau, Marathwada & Vidarbha", "Satpura, Ajanta/Balaghat ranges, mountain passes & effects on agriculture/settlement"] },
      { chapterNo: 4, title: "Chapter 4. Mountains, plateaus and landforms", topics: ["Fold, block & volcanic mountains; plateaus, plains, valleys & coastal landforms", "Erosion, deposition & geographical significance"] },
    ],
  },
  {
    unitNo: 2,
    title: "Mains Unit 2 – Climatology",
    chapters: [
      { chapterNo: 5, title: "Chapter 5. Atmosphere and climate", topics: ["Composition & layers of atmosphere", "Solar radiation, heat budget, temperature, pressure belts & wind systems"] },
      { chapterNo: 6, title: "Chapter 6. Indian monsoon", topics: ["Differential heating, ITCZ & jet streams", "Southwest/Northeast monsoons, Arabian Sea & Bay of Bengal branches, breaks & variability"] },
      { chapterNo: 7, title: "Chapter 7. Rainfall and temperature", topics: ["Rainfall distribution in India & Maharashtra", "Orographic rainfall, rain-shadow effects, temperature variation, drought & flood conditions"] },
      { chapterNo: 8, title: "Chapter 8. Climatic hazards", topics: ["Tropical cyclones, western disturbances, floods, droughts", "Heat/cold waves, cloudbursts & disaster vulnerability"] },
    ],
  },
  {
    unitNo: 3,
    title: "Mains Unit 3 – Rivers and Water Resources",
    chapters: [
      { chapterNo: 9, title: "Chapter 9. Drainage systems of India", topics: ["Himalayan vs Peninsular drainage (Indus, Ganga, Brahmaputra)", "East vs West-flowing rivers, river interlinking & basin management"] },
      { chapterNo: 10, title: "Chapter 10. Drainage systems of Maharashtra", topics: ["Godavari, Krishna, Tapi, Bhima & Wardha-Wainganga basins", "Tributaries, inter-state river issues, dams, reservoirs & irrigation projects"] },
      { chapterNo: 11, title: "Chapter 11. Water resources and irrigation", topics: ["Surface & groundwater; canal, well, drip & sprinkler irrigation", "Watershed development, rainwater harvesting, depletion & drought management"] },
    ],
  },
  {
    unitNo: 4,
    title: "Mains Unit 4 – Natural Resources",
    chapters: [
      { chapterNo: 12, title: "Chapter 12. Forest resources", topics: ["Forest types & distribution in India & Maharashtra", "Forest products, deforestation, conservation, social/agroforestry & community participation"] },
      { chapterNo: 13, title: "Chapter 13. Mineral resources", topics: ["Metallic, non-metallic & energy minerals (Coal, Iron ore, Manganese, Bauxite, Limestone)", "India & Maharashtra distribution, mining & environmental impact"] },
      { chapterNo: 14, title: "Chapter 14. Energy resources", topics: ["Coal, petroleum, natural gas & hydroelectricity", "Solar, wind, nuclear, biomass, renewable energy & energy security"] },
    ],
  },
  {
    unitNo: 5,
    title: "Mains Unit 5 – Agriculture and Economic Geography",
    chapters: [
      { chapterNo: 15, title: "Chapter 15. Indian agriculture", topics: ["Subsistence, commercial & plantation farming", "Kharif, Rabi & Zaid seasons; crop distribution, productivity & challenges"] },
      { chapterNo: 16, title: "Chapter 16. Maharashtra agriculture", topics: ["Rice in Konkan, sugarcane in Western MH, cotton in Vidarbha, soybean in Vidarbha & Marathwada", "Jowar, bajra, pulses, grapes, oranges, pomegranate, horticulture & irrigation"] },
      { chapterNo: 17, title: "Chapter 17. Agricultural development", topics: ["Green Revolution, mechanisation, seeds/fertilisers & soil fertility", "Agricultural marketing, credit, crop insurance, research & food security"] },
      { chapterNo: 18, title: "Chapter 18. Industrial geography", topics: ["Location factors (raw material, labour, capital, energy, transport, market)", "Textile, auto, chemical, pharma, food processing & MH clusters"] },
      { chapterNo: 19, title: "Chapter 19. Transport and trade", topics: ["Roads, railways, waterways, ports, airports & pipelines", "International trade routes, logistics & regional connectivity"] },
    ],
  },
  {
    unitNo: 6,
    title: "Mains Unit 6 – Human and Social Geography",
    chapters: [
      { chapterNo: 20, title: "Chapter 20. Population distribution and growth", topics: ["Density, demographic transition, birth/death/fertility rates & life expectancy", "Age structure, sex ratio, literacy & census concepts"] },
      { chapterNo: 21, title: "Chapter 21. Migration", topics: ["Rural-urban, urban-rural, seasonal, labour, interstate & international migration", "Push/pull factors, economic/social effects & migration in Maharashtra"] },
      { chapterNo: 22, title: "Chapter 22. Human settlements", topics: ["Compact, dispersed & linear rural/urban patterns", "Nomadic settlements, tandas, slums, urban poverty, water & sanitation"] },
      { chapterNo: 23, title: "Chapter 23. Urbanisation", topics: ["Metropolitan cities, megacities & urban agglomerations (MMR, Pune, Nagpur)", "Urban planning, transport, environmental problems & smart cities"] },
      { chapterNo: 24, title: "Chapter 24. Social and regional geography", topics: ["Regional inequality, rural-urban gap & disparities in Maharashtra", "Tribal population, scheduled areas, HDI, education & healthcare access"] },
    ],
  },
  {
    unitNo: 7,
    title: "Mains Unit 7 – Maharashtra regional geography",
    chapters: [
      { chapterNo: 25, title: "Chapter 25. Konkan region", topics: ["Coastal relief, heavy rainfall, short west-flowing rivers & laterite soil", "Rice, Alphonso/horticulture, fisheries, ports, tourism & coastal erosion"] },
      { chapterNo: 26, title: "Chapter 26. Western Maharashtra", topics: ["Sahyadri region, Krishna & Bhima basins", "Sugarcane, cooperative agriculture, irrigation, industry & eastern drought-prone talukas"] },
      { chapterNo: 27, title: "Chapter 27. Marathwada", topics: ["Physiography, Godavari basin, rainfall & soils", "Agriculture, water scarcity, drought & irrigation projects"] },
      { chapterNo: 28, title: "Chapter 28. Vidarbha", topics: ["Wardha & Wainganga rivers, black cotton soil, cotton & soybean", "Forests, coal/manganese minerals, power generation & agrarian/industrial issues"] },
      { chapterNo: 29, title: "Chapter 29. Maharashtra's administrative and political geography", topics: ["State boundaries, 36 districts, 6 revenue divisions & talukas", "District headquarters, urban/rural administration & regional planning"] },
    ],
  },
  {
    unitNo: 8,
    title: "Mains Unit 8 – Geographical applications and data",
    chapters: [
      { chapterNo: 30, title: "Chapter 30. Maps and geographical interpretation", topics: ["India political/physical & Maharashtra district maps", "River basin, mountain, crop, mineral, rainfall, population & industrial map reading"] },
      { chapterNo: 31, title: "Chapter 31. Remote sensing and GIS", topics: ["Remote sensing, aerial, satellite & drone imagery; GIS layers & GPS", "Applications in agriculture, forestry, urban planning, land-use & disasters"] },
      { chapterNo: 32, title: "Chapter 32. Geographical data and case studies", topics: ["Interpreting population, rainfall, crop, industrial & migration datasets", "Maharashtra regional geographical case studies"] },
    ],
  },
];

export const PRELIMS_VS_MAINS_GEOGRAPHY = [
  { topic: "Earth", prelims: "Structure, rotation, revolution", mains: "Physical processes & their effects" },
  { topic: "Latitude / Longitude", prelims: "Coordinates and time", mains: "Geographical location & spatial analysis" },
  { topic: "Climate", prelims: "Monsoon, rainfall, temperature", mains: "Monsoon mechanism & regional variations" },
  { topic: "Rivers", prelims: "Names, tributaries, dams", mains: "River systems & water management" },
  { topic: "Mountains", prelims: "Locations and ranges", mains: "Formation & geographical importance" },
  { topic: "Maharashtra soils", prelims: "Types and distribution", mains: "Soil use, erosion & conservation" },
  { topic: "Agriculture", prelims: "Major crops and regions", mains: "Cropping patterns & agricultural development" },
  { topic: "Minerals", prelims: "Names and locations", mains: "Distribution & economic importance" },
  { topic: "Population", prelims: "Census facts and distribution", mains: "Growth, density, migration & effects" },
  { topic: "Settlements", prelims: "Rural and urban types", mains: "Settlement issues, tandas, slums & urbanisation" },
  { topic: "Industries", prelims: "Major industries and cities", mains: "Industrial location & regional development" },
  { topic: "Maps", prelims: "Identification and location", mains: "Map interpretation & geographical analysis" },
];

export const MAHARASHTRA_MAP_PRACTICE_TOPICS: MapPracticeTopic[] = [
  {
    id: "divisions",
    title: "1. Districts & 6 Revenue Divisions",
    summary: "Locate all 36 districts across Maharashtra's 6 administrative revenue divisions & bordering states.",
    highlights: [
      "Konkan (7 districts incl. Mumbai City, Mumbai Suburban, Thane, Palghar, Raigad, Ratnagiri, Sindhudurg)",
      "Pune Division (Pune, Satara, Sangli, Solapur, Kolhapur)",
      "Nashik Division (Nashik, Dhule, Nandurbar, Jalgaon, Ahilyanagar)",
      "Chhatrapati Sambhajinagar / Marathwada (8 districts), Amravati (5) & Nagpur (6)",
      "Bordering States/UTs: Gujarat, Madhya Pradesh, Chhattisgarh, Telangana, Karnataka, Goa & DNH&DD",
    ],
  },
  {
    id: "mountains",
    title: "2. Sahyadri & Major Mountain Ranges",
    summary: "Map North-to-South Sahyadri peaks, Satpura escarpments & horizontal plateau spurs.",
    highlights: [
      "Sahyadri / Western Ghats: Kalsubai (1,646 m, highest), Salher (1,567 m), Mahabaleshwar (1,438 m), Harishchandragad",
      "Satpura Range in northern Maharashtra (Toranmal, Gawilgad, Chikhaldara)",
      "Satmala–Ajanta, Harishchandra–Balaghat & Shambhu Mahadeo plateau ranges dividing river basins",
    ],
  },
  {
    id: "passes",
    title: "3. Major Mountain Passes (Ghats)",
    summary: "Match each Western Ghats pass connecting Konkan coast to Desh / Plateau routes.",
    highlights: [
      "Thal Ghat (Kasara): Mumbai – Nashik",
      "Bhor Ghat (Khandala): Mumbai – Pune",
      "Malshej Ghat: Kalyan – Ahilyanagar (Pune border)",
      "Kumbharli Ghat: Chiplun – Karad | Phonda Ghat: Kolhapur – Devgad/Kankavli",
      "Amba Ghat: Kolhapur – Ratnagiri | Amboli Ghat: Kolhapur – Sawantwadi",
    ],
  },
  {
    id: "rivers",
    title: "4. Five Major River Basins",
    summary: "Trace origin, flow direction & key tributaries of Maharashtra's major basins.",
    highlights: [
      "Godavari (~49% area): Trimbakeshwar origin; Pravara, Purna, Manjra, Penganga-Wardha-Wainganga (Pranhita)",
      "Bhima: Bhimashankar origin; Ghod, Mula-Mutha, Nira, Sina, Man",
      "Krishna: Mahabaleshwar origin; Koyna, Venna, Warna, Panchganga, Dudhganga",
      "Tapi–Purna (west-flowing rift valley): Betul (MP) origin; Girna, Panjhra, Purna, Waghur",
      "Konkan short swift west-flowing streams: Vaitarna, Ulhas, Savitri, Vashishthi, Shastri",
    ],
  },
  {
    id: "dams",
    title: "5. Important Dams & Reservoirs",
    summary: "Map river-to-reservoir pairs frequently tested in Prelims match-the-following.",
    highlights: [
      "Jayakwadi (Nath Sagar) — Godavari (Paithan, Chhatrapati Sambhajinagar)",
      "Koyna (Shivaji Sagar) — Koyna River (Satara hydroelectric backbone)",
      "Ujani (Yashwant Sagar) — Bhima River (Solapur)",
      "Bhandardara (Wilson Dam / Arthur Lake) — Pravara | Panshet & Khadakwasla — Mutha/Ambi",
      "Totladoh & Gosikhurd — Pench / Wainganga (Vidarbha)",
    ],
  },
  {
    id: "crops",
    title: "6. Major Crop-Producing Belts",
    summary: "Connect soils & rainfall zones to flagship regional crops across Maharashtra.",
    highlights: [
      "Konkan (high rainfall, laterite): Rice, Alphonso Mango, Cashew, Coconut, Kokum",
      "Western MH (irrigated): Sugarcane, Grapes (Nashik/Sangli), Pomegranate (Solapur)",
      "Vidarbha & Khandesh (black regur): Cotton, Soybean, Wheat, Oranges (Nagpur)",
      "Marathwada & Rain-shadow Desh: Jowar, Bajra, Tur/Pulses, Soybean",
    ],
  },
  {
    id: "minerals",
    title: "7. Mineral-Producing Areas",
    summary: "Pinpoint Eastern Vidarbha Gondwana belt and Southern Konkan bauxite deposits.",
    highlights: [
      "Coal: Chandrapur (Ballarpur, Warora), Nagpur (Kamptee, Umrer), Yavatmal (Wani)",
      "Manganese: Bhandara & Nagpur (largest belts in MH) | Iron Ore: Gadchiroli (Surajgad), Chandrapur, Sindhudurg",
      "Bauxite: Kolhapur, Ratnagiri, Raigad, Satara | Limestone: Yavatmal, Chandrapur",
    ],
  },
  {
    id: "forests",
    title: "8. Forest Regions & Protected Areas",
    summary: "Locate National Parks, Tiger Reserves & Wildlife Sanctuaries district-wise.",
    highlights: [
      "Tadoba-Andhari Tiger Reserve (Chandrapur) & Pench / Umred-Paoni (Nagpur)",
      "Melghat & Gugamal (Amravati) | Navegaon-Nagzira (Gondia–Bhandara)",
      "Sahyadri Tiger Reserve / Chandoli & Koyna (Satara–Sangli–Kolhapur–Ratnagiri)",
      "Sanjay Gandhi NP (Mumbai), Bor (Wardha) & Radhanagari (Kolhapur)",
    ],
  },
  {
    id: "industries",
    title: "9. Industrial Centres & Corridors",
    summary: "Identify Maharashtra's manufacturing clusters, MIDC belts & sugar-textile hubs.",
    highlights: [
      "Mumbai–Thane–Navi Mumbai: Finance, Pharma, Petrochemicals, Textiles, Ports",
      "Pune–Pimpri-Chinchwad–Chakan–Talegaon: Automobile, IT & Engineering",
      "Nashik & Chhatrapati Sambhajinagar (Waluj/Shendra-Bidkin DMIC): Auto & Precision Engg",
      "Nagpur (MIHAN) & Kolhapur–Ichalkaranji–Solapur: Powerlooms, Textiles, Foundries & Sugar",
    ],
  },
  {
    id: "ports",
    title: "10. Ports & Transport Routes",
    summary: "Map Konkan ports, expressways, rail junctions & international/regional airports.",
    highlights: [
      "Major Ports: Mumbai Port & JNPT (Nhava Sheva, Navi Mumbai) + Vadhavan; Minor ports: Ratnagiri, Jaigad, Redi, Dabhol",
      "Expressways: Mumbai–Pune Expressway & Hindu Hrudaysamrat Balasaheb Thackeray Maharashtra Samruddhi Mahamarg (Mumbai–Nagpur)",
      "Konkan Railway coastal corridor (Roha to Mangalore) & Central/Western Rail corridors",
    ],
  },
];

export const GEOGRAPHY_WEEKLY_TIMETABLE = [
  { week: "Week 1", chapters: "Prelims 1–5", target: "Earth, Solar System, latitude & longitude" },
  { week: "Week 2", chapters: "Prelims 6–8", target: "Landforms and geomorphology" },
  { week: "Week 3", chapters: "Prelims 9–13", target: "Atmosphere, winds, rainfall & monsoon" },
  { week: "Week 4", chapters: "Prelims 14–18", target: "World Geography" },
  { week: "Week 5", chapters: "Prelims 19–24", target: "Indian Geography" },
  { week: "Week 6", chapters: "Prelims 25–28", target: "Maharashtra physical geography" },
  { week: "Week 7", chapters: "Prelims 29–33", target: "Maharashtra agriculture, resources & industries" },
  { week: "Week 8", chapters: "Prelims 34–37", target: "Population, migration & settlements" },
  { week: "Week 9", chapters: "Prelims 38–40 & Mains", target: "Economic geography & GIS revision" },
  { week: "Week 10", chapters: "All Chapters", target: "Prelims MCQs, Mains revision & mock tests" },
];

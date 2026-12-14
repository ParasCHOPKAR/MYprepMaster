export type SciencePillarId =
  | "physics"
  | "chemistry"
  | "botany"
  | "zoology"
  | "hygiene"
  | "technology";

export interface ScienceChapter {
  chapterNo: number;
  title: string;
  topics: string[];
}

export interface SciencePillar {
  id: SciencePillarId;
  title: string;
  marathiTitle: string;
  level: "Prelims + Foundation" | "Mains Science & Technology Focus";
  chapterCount: number;
  chapters: ScienceChapter[];
}

export interface ScienceMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const OFFICIAL_SCIENCE_SCOPE = {
  stages: [
    { examStage: "Group B Prelims", coverage: "Physics, Chemistry, Zoology, Botany and Hygiene" },
    { examStage: "Group C Prelims", coverage: "Same common General Science syllabus" },
    {
      examStage: "Group B Mains Paper 2",
      coverage: "General Science and Technology, including applied technology",
    },
    {
      examStage: "Group C Mains Paper 2",
      coverage: "General Science and Technology, including ICT, remote sensing, drones and GIS",
    },
    {
      examStage: "Post-specific Mains",
      coverage: "Additional technical subjects may apply to particular Group C cadres",
    },
  ],
  prelimsOfficialSubjects: [
    "Physics (भौतिकशास्त्र)",
    "Chemistry (रसायनशास्त्र)",
    "Zoology (प्राणिशास्त्र)",
    "Botany (वनस्पतीशास्त्र)",
    "Hygiene / Health Science (आरोग्यशास्त्र)",
  ],
  mainsOfficialAdditions: [
    "General Science and Technology",
    "Information & Communication Technology (ICT)",
    "Remote Sensing",
    "Aerial & Drone Photography",
    "Geographic Information System (GIS)",
  ],
  curriculumNote:
    "Group B and Group C Mains are not identical. The 56 chapters below expand the official subject headings into a study-ready MyPrepMaster curriculum (46 Prelims core chapters + 10 Mains Science & Technology chapters). Always check the latest official MPSC notification for exact post-wise requirements.",
  officialReferences: [
    { label: "MPSC – Official Syllabus & Notifications", url: "https://mpsc.gov.in" },
    { label: "NCERT – School Textbooks", url: "https://ncert.nic.in/textbook.php" },
    { label: "ISRO – Space Science & Technology", url: "https://www.isro.gov.in" },
    { label: "Ministry of Health & Family Welfare", url: "https://www.mohfw.gov.in" },
    { label: "Ministry of Electronics & IT (MeitY)", url: "https://www.meity.gov.in" },
  ],
};

export const GENERAL_SCIENCE_PILLARS: SciencePillar[] = [
  {
    id: "physics",
    title: "Physics",
    marathiTitle: "भौतिकशास्त्र",
    level: "Prelims + Foundation",
    chapterCount: 10,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Units and Measurements",
        topics: [
          "Physical quantities and their types; fundamental and derived quantities",
          "SI units and their symbols; measuring length, mass and time",
          "Accuracy, precision and errors; scalar and vector quantities",
          "Density and relative density",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Motion and Laws of Motion",
        topics: [
          "Rest and motion, distance and displacement, speed and velocity, acceleration",
          "Uniform and non-uniform motion; circular motion",
          "Newton's three laws of motion, momentum, impulse and inertia",
          "Friction and its applications",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Force, Work, Energy and Power",
        topics: [
          "Types of force & gravitational force; work and its units",
          "Kinetic energy, potential energy & conservation of energy",
          "Power and efficiency; simple machines & mechanical advantage",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Gravitation",
        topics: [
          "Universal law of gravitation; gravity and acceleration due to gravity",
          "Mass and weight; free fall & escape velocity",
          "Satellites and their basic applications",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Heat and Temperature",
        topics: [
          "Heat and temperature; Celsius, Fahrenheit and Kelvin scales; thermometers",
          "Thermal expansion; conduction, convection and radiation",
          "Specific heat capacity, latent heat, change of state, evaporation and condensation",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Sound and Waves",
        topics: [
          "Production and propagation of sound; frequency, wavelength and amplitude",
          "Speed of sound; audible, infrasonic and ultrasonic waves",
          "Echo, reverberation, SONAR & applications of ultrasound",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Light and Optics",
        topics: [
          "Nature & properties of light; reflection of light, laws & plane/spherical mirrors",
          "Refraction of light; lenses and their types; optical instruments",
          "Human eye and vision defects; dispersion of light & rainbow formation",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Electricity",
        topics: [
          "Electric charge, electric current, potential difference, resistance & conductors",
          "Ohm's law; series and parallel circuits; electrical power and energy",
          "Heating effect of current; fuse, MCB, earthing & household electrical safety",
        ],
      },
      {
        chapterNo: 9,
        title: "Chapter 9: Magnetism",
        topics: [
          "Magnets and magnetic properties, magnetic field and field lines, Earth's magnetism",
          "Electromagnets & electromagnetic induction",
          "Electric motors, electric generators and transformers",
        ],
      },
      {
        chapterNo: 10,
        title: "Chapter 10: Modern Physics and Space",
        topics: [
          "Structure of atoms; basic idea of radioactivity; alpha, beta and gamma radiation",
          "Nuclear fission and fusion; basic principles of nuclear energy & solar energy",
          "Solar system, satellites and space applications",
        ],
      },
    ],
  },
  {
    id: "chemistry",
    title: "Chemistry",
    marathiTitle: "रसायनशास्त्र",
    level: "Prelims + Foundation",
    chapterCount: 10,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Basic Concepts of Chemistry",
        topics: [
          "Matter and its properties; states of matter; physical and chemical changes",
          "Elements, compounds and mixtures",
          "Atoms and molecules, atomic mass and molecular mass, symbols & chemical formulae",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Structure of Atom",
        topics: [
          "Discovery of electrons, protons and neutrons; atomic number & mass number",
          "Isotopes and isobars; electronic configuration, valency & ion formation",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Periodic Table",
        topics: [
          "Development of periodic table & modern periodic law; groups and periods",
          "Metals, non-metals and metalloids; periodic trends & important elements",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Chemical Bonding",
        topics: [
          "Ionic bonds, covalent bonds and metallic bonds",
          "Chemical formulae, basic molecular structures & ionic vs covalent properties",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Acids, Bases and Salts",
        topics: [
          "Properties of acids and bases, indicators, pH scale & neutralisation",
          "Common salts: baking soda, washing soda, bleaching powder & Plaster of Paris",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Chemical Reactions",
        topics: [
          "Combination, decomposition, displacement and double displacement reactions",
          "Oxidation and reduction, corrosion and rusting, combustion and catalysts",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Metals and Non-Metals",
        topics: [
          "Physical and chemical properties; reactivity series & extraction of metals",
          "Alloys; iron, copper, aluminium & zinc; uses and corrosion prevention",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Carbon and Its Compounds",
        topics: [
          "Properties of carbon, covalent bonding, hydrocarbons (saturated & unsaturated)",
          "Basic organic chemistry: alcohols, carboxylic acids, polymers, plastics & synthetic fibres",
        ],
      },
      {
        chapterNo: 9,
        title: "Chapter 9: Everyday Chemistry",
        topics: [
          "Soaps and detergents, fertilisers, pesticides and insecticides",
          "Cement and glass, medicines & common chemicals, food preservatives",
          "Fuels, combustion and household chemical safety",
        ],
      },
      {
        chapterNo: 10,
        title: "Chapter 10: Environmental Chemistry",
        topics: [
          "Air, water and soil pollution; greenhouse gases & acid rain",
          "Ozone layer depletion, waste management & biodegradable vs non-biodegradable substances",
        ],
      },
    ],
  },
  {
    id: "botany",
    title: "Biology – A. Botany",
    marathiTitle: "वनस्पतीशास्त्र",
    level: "Prelims + Foundation",
    chapterCount: 8,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Introduction to Plant Biology",
        topics: [
          "Characteristics and classification of plants",
          "Algae, Fungi, Bryophytes, Pteridophytes, Gymnosperms and Angiosperms",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Plant Cell",
        topics: [
          "Structure of plant cells: cell wall, cell membrane, nucleus, chloroplast, vacuoles & mitochondria",
          "Differences between plant and animal cells",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Plant Tissues",
        topics: [
          "Meristematic and permanent tissues; simple and complex tissues",
          "Xylem, phloem and functions of plant tissues",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Plant Morphology",
        topics: [
          "Root and its functions, stem and modifications, leaf and types",
          "Flower structure, fruits, seeds, pollination and fertilisation",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Plant Physiology",
        topics: [
          "Photosynthesis, respiration in plants and transpiration",
          "Absorption of water, transport of minerals, plant growth and plant hormones",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Plant Reproduction",
        topics: [
          "Asexual and sexual reproduction; pollination and fertilisation",
          "Seed formation, seed dispersal and germination",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Plant Diseases",
        topics: [
          "Bacterial, viral and fungal plant diseases; crop diseases",
          "Disease prevention and plant protection methods",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Agriculture and Plant Resources",
        topics: [
          "Major food crops (cereals, pulses), oilseed crops, cash crops & horticulture",
          "Irrigation methods, organic farming, crop rotation, soil fertility & Maharashtra cropping patterns",
        ],
      },
    ],
  },
  {
    id: "zoology",
    title: "Biology – B. Zoology",
    marathiTitle: "प्राणिशास्त्र",
    level: "Prelims + Foundation",
    chapterCount: 10,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Animal Kingdom",
        topics: [
          "Classification of animals; invertebrates and vertebrates",
          "Protozoa, Porifera, Cnidaria, Platyhelminthes, Nematoda, Annelida, Arthropoda, Mollusca, Echinodermata & Chordata",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Animal Cells and Tissues",
        topics: [
          "Animal cell structure & cell division",
          "Epithelial, connective, muscular and nervous tissues",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Human Digestive System",
        topics: [
          "Mouth, oesophagus, stomach, small and large intestine, liver and pancreas",
          "Digestive enzymes and absorption of nutrients",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Human Respiratory System",
        topics: [
          "Respiratory organs & structure of lungs; mechanism of breathing",
          "Exchange of gases, transport of oxygen & respiratory diseases",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Circulatory System",
        topics: [
          "Structure of the heart, arteries, veins & lymphatic system",
          "Blood composition, blood groups, blood circulation & blood pressure",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Excretory System",
        topics: [
          "Kidneys, nephrons, formation of urine & urinary bladder",
          "Water balance and kidney-related disorders",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Nervous System",
        topics: [
          "Brain structure, spinal cord, neurons, reflex actions & sense organs",
          "Central, peripheral and autonomic nervous systems",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Endocrine System",
        topics: [
          "Hormones: pituitary, thyroid, adrenal glands & pancreas",
          "Insulin and glucagon; hormonal disorders",
        ],
      },
      {
        chapterNo: 9,
        title: "Chapter 9: Reproduction and Development",
        topics: [
          "Male and female reproductive systems; fertilisation, pregnancy & development",
          "Reproductive health, adolescence, puberty & basic inheritance",
        ],
      },
      {
        chapterNo: 10,
        title: "Chapter 10: Genetics and Evolution",
        topics: [
          "DNA and RNA, genes and chromosomes, Mendel's experiments",
          "Dominant & recessive traits, heredity, evolution and natural selection",
        ],
      },
    ],
  },
  {
    id: "hygiene",
    title: "Human Health and Hygiene",
    marathiTitle: "आरोग्यशास्त्र",
    level: "Prelims + Foundation",
    chapterCount: 8,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Human Nutrition",
        topics: [
          "Balanced diet: carbohydrates, proteins, fats, vitamins, minerals, water & dietary fibre",
          "Deficiency diseases and malnutrition",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Vitamins and Minerals",
        topics: [
          "Vitamins A, B complex, C, D, E and K — functions and deficiency disorders",
          "Key minerals: Calcium, Iron, Iodine and Zinc",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Communicable Diseases",
        topics: [
          "Bacterial, viral, fungal & protozoan diseases",
          "Water-borne, air-borne & vector-borne transmission; prevention and control",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Important Diseases",
        topics: [
          "Tuberculosis, Malaria, Dengue, Chikungunya, Typhoid & Cholera",
          "Hepatitis, HIV/AIDS, Rabies, Polio and Influenza",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Non-Communicable Diseases",
        topics: [
          "Diabetes, hypertension, heart disease & cancer",
          "Obesity, anaemia, kidney diseases & lifestyle-related disorders",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Immunity and Vaccination",
        topics: [
          "Innate and acquired immunity; antibodies, antigens, vaccines & immunisation",
          "Antibiotics and antimicrobial resistance (AMR)",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Public Health and Sanitation",
        topics: [
          "Personal & food hygiene, safe drinking water, sanitation, waste disposal & vector control",
          "Public health programmes, maternal & child health and nutrition programmes",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: First Aid and Emergency Care",
        topics: [
          "Basic first aid principles: burns, fractures, bleeding & electric shock",
          "Snake bites, heat stroke, CPR basics & emergency response",
        ],
      },
    ],
  },
  {
    id: "technology",
    title: "General Science and Technology",
    marathiTitle: "विज्ञान व तंत्रज्ञान (मुख्य परीक्षा)",
    level: "Mains Science & Technology Focus",
    chapterCount: 10,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Scientific Developments",
        topics: [
          "Scientific method, research & innovation; major Indian scientific institutions",
          "Science in everyday life, important Indian scientists & recent developments",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Information and Communication Technology",
        topics: [
          "Computer fundamentals, hardware/software, OS, internet, networking & mobile comms",
          "Cloud computing, cybersecurity basics, AI, machine learning & digital governance",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Remote Sensing",
        topics: [
          "Meaning and principles; active vs passive remote sensing & satellite imagery",
          "Applications in agriculture, forest monitoring, disaster management, weather & resources",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Aerial and Drone Photography",
        topics: [
          "Basics of aerial photography, drone components, types of drones & drone mapping",
          "Agricultural, disaster assessment & infrastructure surveying uses; safety & regulation basics",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Geographic Information System (GIS)",
        topics: [
          "Components of GIS, spatial vs non-spatial data, raster vs vector data, map layers & GPS",
          "GIS in urban planning, agriculture, disaster management & Maharashtra governance",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Biotechnology",
        topics: [
          "Genetic engineering, DNA technology, tissue culture & genetically modified (GM) crops",
          "Medical biotechnology applications and ethical issues",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Space Technology",
        topics: [
          "Indian space programme & ISRO; types of satellites & launch vehicles",
          "Communication, navigation (NavIC) & remote sensing satellites and space applications",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Energy and Emerging Technology",
        topics: [
          "Conventional, solar, wind, hydroelectric, nuclear & hydrogen energy",
          "Electric vehicles, battery technology, fuel cells & energy conservation",
        ],
      },
      {
        chapterNo: 9,
        title: "Chapter 9: Environmental Science and Technology",
        topics: [
          "Climate change, global warming, biodiversity conservation & renewable energy",
          "Pollution-control tech, waste treatment, water purification & sustainable development",
        ],
      },
      {
        chapterNo: 10,
        title: "Chapter 10: Emerging Technologies",
        topics: [
          "Artificial intelligence, robotics, nanotechnology, IoT & 3D printing",
          "Quantum computing basics, digital payments & emerging digital infrastructure",
        ],
      },
    ],
  },
];

export const PRELIMS_VS_MAINS_SCIENCE = [
  {
    topic: "Physics",
    prelims: "Definitions, laws, units, applications",
    mains: "Conceptual understanding and applied science",
  },
  {
    topic: "Chemistry",
    prelims: "Elements, reactions, compounds, everyday chemistry",
    mains: "Chemical applications, industrial and environmental uses",
  },
  {
    topic: "Botany",
    prelims: "Plant classification, structure, functions",
    mains: "Agriculture, plant technology and applications",
  },
  {
    topic: "Zoology",
    prelims: "Animal classification and human systems",
    mains: "Human biology, diseases and applied zoology",
  },
  {
    topic: "Hygiene",
    prelims: "Nutrition, diseases and prevention",
    mains: "Public health, sanitation and health technology",
  },
  {
    topic: "Technology",
    prelims: "Basic science awareness",
    mains: "ICT, GIS, remote sensing, drones and emerging technology",
  },
];

export const SCIENCE_EIGHT_WEEK_TIMETABLE = [
  { week: "Week 1", topics: "Physics: Units, Motion, Force, Work and Energy", target: "Fundamentals + 100 MCQs" },
  { week: "Week 2", topics: "Physics: Heat, Sound, Light, Electricity and Magnetism", target: "Concepts + 100 MCQs" },
  { week: "Week 3", topics: "Chemistry: Matter, Atom, Periodic Table, Bonding and Reactions", target: "Notes + 100 MCQs" },
  { week: "Week 4", topics: "Chemistry: Acids, Metals, Carbon, Everyday Chemistry", target: "Revision + 100 MCQs" },
  { week: "Week 5", topics: "Botany: Plant classification, cells, tissues and physiology", target: "Diagrams + 100 MCQs" },
  { week: "Week 6", topics: "Zoology: Animal kingdom and human body systems", target: "Diagrams + 100 MCQs" },
  { week: "Week 7", topics: "Hygiene: Nutrition, diseases, immunity and sanitation", target: "Revision + 150 MCQs" },
  {
    week: "Week 8",
    topics: "Science and Technology: ICT, GIS, drones, remote sensing, biotechnology and space",
    target: "Mains notes + 150 MCQs",
  },
];

export const DAILY_SCIENCE_ROUTINE = [
  { activity: "Learn a new concept", minutes: "45 minutes" },
  { activity: "Read textbook or notes", minutes: "25 minutes" },
  { activity: "Make short revision notes", minutes: "15 minutes" },
  { activity: "Practise MCQs", minutes: "25 minutes" },
  { activity: "Review mistakes", minutes: "10 minutes" },
];

export const SCIENCE_BOOK_RESOURCES = [
  {
    source: "NCERT Science – Classes 6 to 8",
    role: "Best starting point for basic science, everyday applications, environment and introductory concepts.",
  },
  {
    source: "NCERT Science – Classes 9 and 10",
    role: "Use for physics, chemistry, biology, electricity, life processes, heredity and environment.",
  },
  {
    source: "NCERT Biology – Classes 11 and 12 (Selective)",
    role: "Refer selectively for cell biology, human physiology, plant physiology, genetics and biotechnology.",
  },
  {
    source: "NCERT Chemistry – Classes 11 and 12 (Selective)",
    role: "Use selectively for atomic structure, periodic classification, bonding and basic organic chemistry.",
  },
  {
    source: "Maharashtra State Board Science (Classes 6–10) & PYQs",
    role: "Align terminology with Marathi/State Board framing and practise previous-year Group B & C MCQs.",
  },
  {
    source: "ISRO, MeitY & MoHFW Official Resources",
    role: "Factual updates on space missions, ICT/AI, GIS/drones and public health programmes.",
  },
];

export const SCIENCE_MINI_TEST_QUESTIONS: ScienceMiniMcq[] = [
  {
    id: "sci_q1",
    question: "Q1. Which SI unit is used to measure force?",
    options: ["Joule", "Newton", "Watt", "Pascal"],
    correctIndex: 1,
    explanation: "Force is measured in Newton (N) = kg·m/s². Joule measures energy/work, Watt measures power, and Pascal measures pressure.",
  },
  {
    id: "sci_q2",
    question: "Q2. Which gas is primarily absorbed by plants during photosynthesis?",
    options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
    correctIndex: 2,
    explanation: "Plants absorb Carbon dioxide (CO₂) and water in the presence of sunlight and chlorophyll to produce glucose and release Oxygen.",
  },
  {
    id: "sci_q3",
    question: "Q3. Which vitamin is mainly associated with blood clotting?",
    options: ["Vitamin A", "Vitamin C", "Vitamin D", "Vitamin K"],
    correctIndex: 3,
    explanation: "Vitamin K is essential for synthesising clotting factors (like prothrombin) in the liver.",
  },
  {
    id: "sci_q4",
    question: "Q4. What is the pH of a neutral solution at about 25°C?",
    options: ["0", "5", "7", "14"],
    correctIndex: 2,
    explanation: "At 25°C, pH 7 is neutral (pure water), below 7 is acidic, and above 7 up to 14 is basic/alkaline.",
  },
  {
    id: "sci_q5",
    question: "Q5. What does GIS stand for?",
    options: [
      "Geographical Internet Service",
      "Geographic Information System",
      "Global Information Satellite",
      "General Imaging Software",
    ],
    correctIndex: 1,
    explanation: "GIS stands for Geographic Information System — a system for capturing, storing, analysing and mapping spatial and non-spatial data.",
  },
];

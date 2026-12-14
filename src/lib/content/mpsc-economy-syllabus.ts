export interface EconomyChapter {
  chapterNo: number;
  title: string;
  topics: string[];
}

export interface EconomyUnit {
  unitNo: number;
  title: string;
  isStiSpecial?: boolean;
  chapters: EconomyChapter[];
}

export const OFFICIAL_ECONOMY_SCOPE = {
  stages: [
    { examStage: "Group B Prelims", coverage: "Indian Economy and Government Finance" },
    { examStage: "Group C Prelims", coverage: "Indian Economy and Government Finance" },
    {
      examStage: "Group B Mains Paper 2",
      coverage: "Economy and Planning, Development Economics, Indian Economy and Maharashtra Economy",
    },
    {
      examStage: "Group C Mains Paper 2",
      coverage:
        "Economy and Planning, Indian Economy, agriculture, rural development, cooperation, industry, infrastructure and Maharashtra Economy",
    },
    {
      examStage: "STI Additional Focus",
      coverage:
        "Taxation, public finance and state tax administration as prescribed by the applicable post-specific notification",
    },
  ],
  majorSections: [
    "Basic concepts of Economics",
    "Indian economy and economic development",
    "National income and economic growth",
    "Planning and economic reforms",
    "Agriculture and rural development",
    "Industry and infrastructure",
    "Banking and financial system",
    "Money, inflation and monetary policy",
    "Public finance, taxation and budget",
    "Poverty, unemployment and human development",
    "Maharashtra economy",
    "Economic surveys, budgets and current economic developments",
  ],
  prelimsOfficialTopics: [
    "Indian economy & National income",
    "Agriculture, Industry & Foreign trade",
    "Banking, Population, Poverty & Unemployment",
    "Monetary policy & Fiscal policy",
    "Government finance: budget, accounts and audit",
  ],
  curriculumNote:
    "The 44 Prelims chapters and 40 Mains chapters below form an expanded MyPrepMaster teaching curriculum. Official Group B, Group C and STI syllabuses must always be verified against their active notifications.",
  officialReferences: [
    { label: "Reserve Bank of India (RBI)", url: "https://www.rbi.org.in" },
    { label: "Union Budget of India", url: "https://www.indiabudget.gov.in" },
    { label: "DES Maharashtra (Economic Survey)", url: "https://mahades.maharashtra.gov.in" },
    { label: "MPSC Official Portal", url: "https://mpsc.gov.in" },
  ],
};

export const PRELIMS_ECONOMY_UNITS: EconomyUnit[] = [
  {
    unitNo: 1,
    title: "Unit 1 – Introduction to Economics",
    chapters: [
      { chapterNo: 1, title: "Chapter 1. Introduction to Economics", topics: ["Meaning, nature & scope; Microeconomics vs Macroeconomics", "Positive vs normative economics; consumption, production, exchange & distribution", "Economic vs free goods, wants, utility, scarcity, opportunity cost & factors of production"] },
      { chapterNo: 2, title: "Chapter 2. Economic systems", topics: ["Capitalist, Socialist, Mixed, Market, Command & Traditional economies", "Features of Indian mixed economy; public vs private sector & role of government"] },
      { chapterNo: 3, title: "Chapter 3. Demand and supply", topics: ["Law of demand & supply; demand/supply schedules & curves", "Elasticity of demand & supply; market equilibrium & price determination"] },
      { chapterNo: 4, title: "Chapter 4. Production and market", topics: ["Production function, Total/Average/Marginal product, variable proportions & returns to scale", "Fixed/variable costs, revenue, profit; Perfect competition, Monopoly, Monopolistic & Oligopoly"] },
    ],
  },
  {
    unitNo: 2,
    title: "Unit 2 – National Income and Economic Growth",
    chapters: [
      { chapterNo: 5, title: "Chapter 5. National income", topics: ["GDP, GNP, NDP, NNP, National Income at factor cost, GVA & Per Capita Income", "Nominal vs Real GDP, base year, GDP deflator & sectoral shares", "Income, Expenditure & Production/Value-Added measurement methods"] },
      { chapterNo: 6, title: "Chapter 6. Economic growth and development", topics: ["Growth vs development; Per Capita Income, HDI, PQLI", "Sustainable development, inclusive growth, regional imbalance & standard of living"] },
      { chapterNo: 7, title: "Chapter 7. Economic sectors", topics: ["Primary (agriculture), Secondary (manufacturing/construction) & Tertiary (services)", "Sectoral share in national income, employment & structural transformation"] },
    ],
  },
  {
    unitNo: 3,
    title: "Unit 3 – Indian Economy",
    chapters: [
      { chapterNo: 8, title: "Chapter 8. Structure of the Indian economy", topics: ["Developing & mixed economy features; population & resources", "Organised vs unorganised sectors, formal vs informal employment & regional differences"] },
      { chapterNo: 9, title: "Chapter 9. Economic planning in India", topics: ["Planning Commission, Five-Year Plans (1st to 12th), NDC & NITI Aayog", "Cooperative federalism, decentralised planning & sustainable planning"] },
      { chapterNo: 10, title: "Chapter 10. Economic reforms in India", topics: ["1991 economic crisis & New Economic Policy (LPG: Liberalisation, Privatisation, Globalisation)", "Industrial, financial & trade reforms, FDI, disinvestment & impact"] },
    ],
  },
  {
    unitNo: 4,
    title: "Unit 4 – Agriculture and Rural Economy",
    chapters: [
      { chapterNo: 11, title: "Chapter 11. Indian agriculture", topics: ["Role in economy, production & productivity; subsistence vs commercial farming", "Kharif, Rabi & Zaid seasons; food/commercial crops, horticulture & diversification"] },
      { chapterNo: 12, title: "Chapter 12. Agricultural development", topics: ["Land reforms, ceiling & consolidation; Green, White & Blue Revolutions", "Mechanisation, irrigation, fertilisers, research, organic & natural farming"] },
      { chapterNo: 13, title: "Chapter 13. Agricultural marketing and pricing", topics: ["MSP, APMC mandis, e-NAM, procurement, FCI, PDS & buffer stocks", "Food security, agricultural subsidies, crop insurance & agricultural credit"] },
      { chapterNo: 14, title: "Chapter 14. Rural development", topics: ["Rural poverty, employment, housing, roads, drinking water & electrification", "Self-help groups (SHGs), microfinance, MGNREGA & rural livelihood missions"] },
    ],
  },
  {
    unitNo: 5,
    title: "Unit 5 – Industry and Infrastructure",
    chapters: [
      { chapterNo: 15, title: "Chapter 15. Industrial development", topics: ["Industrial policies, public vs private sector, MSMEs & cottage industries", "Industrial corridors, clusters & development challenges"] },
      { chapterNo: 16, title: "Chapter 16. Important industries", topics: ["Textiles, iron & steel, cement, automobile, chemicals & pharmaceuticals", "Sugar, food-processing, IT, electronics & engineering industries"] },
      { chapterNo: 17, title: "Chapter 17. Service sector", topics: ["Banking, insurance, tourism, IT, education, healthcare, transport & retail", "Service sector's rising share in Indian & Maharashtra GDP"] },
      { chapterNo: 18, title: "Chapter 18. Infrastructure", topics: ["Roadways, railways, ports, airports, electricity & renewable energy", "Telecom, digital infrastructure, irrigation & Public-Private Partnerships (PPPs)"] },
    ],
  },
  {
    unitNo: 6,
    title: "Unit 6 – Money, Banking and Financial System",
    chapters: [
      { chapterNo: 19, title: "Chapter 19. Money and monetary system", topics: ["Functions & evolution of money; legal tender, fiat money, money supply & credit creation", "Digital payments (UPI, NEFT, RTGS, IMPS) & financial inclusion"] },
      { chapterNo: 20, title: "Chapter 20. Reserve Bank of India", topics: ["Establishment, history, currency issuance, banker to Govt/banks & forex reserves", "Monetary Policy Committee (MPC), regulation, supervision & stability"] },
      { chapterNo: 21, title: "Chapter 21. Banking system in India", topics: ["Public, Private, Foreign, RRBs, Cooperative, Small Finance & Payments Banks", "Priority sector lending, NPAs, bank nationalisation, reforms & DICGC deposit insurance"] },
      { chapterNo: 22, title: "Chapter 22. Financial institutions", topics: ["NABARD, SIDBI, EXIM Bank, NHB & NaBFID", "Regulators: SEBI, IRDAI & PFRDA"] },
    ],
  },
  {
    unitNo: 7,
    title: "Unit 7 – Inflation and Monetary Policy",
    chapters: [
      { chapterNo: 23, title: "Chapter 23. Inflation", topics: ["Demand-pull vs Cost-push; creeping, walking, running & hyperinflation", "Deflation, disinflation, stagflation, effects & measurement via CPI and WPI"] },
      { chapterNo: 24, title: "Chapter 24. Monetary policy", topics: ["Objectives: price stability, growth & liquidity; inflation targeting", "Tools: Repo, SDF, MSF, Bank Rate, CRR, SLR, OMO & MPC transmission"] },
    ],
  },
  {
    unitNo: 8,
    title: "Unit 8 – Public Finance and Government Budget",
    chapters: [
      { chapterNo: 25, title: "Chapter 25. Public finance", topics: ["Public revenue, expenditure, debt, fiscal policy & fiscal federalism", "Principles of taxation & public financial management"] },
      { chapterNo: 26, title: "Chapter 26. Indian government budget", topics: ["Union & State Budgets; Revenue vs Capital receipts & expenditure", "Appropriation Bill, Finance Bill, Vote on Account & supplementary grants"] },
      { chapterNo: 27, title: "Chapter 27. Government deficits", topics: ["Revenue, Fiscal, Primary & Effective Revenue Deficits", "Internal/external debt, debt sustainability & FRBM Act"] },
      { chapterNo: 28, title: "Chapter 28. Taxation in India", topics: ["Direct (Income, Corporate) & Indirect (Customs, GST) taxes", "CGST, SGST, IGST, UTGST, GST Council (Art. 279A) & tax reforms"] },
      { chapterNo: 29, title: "Chapter 29. Government accounts and audit", topics: ["Consolidated Fund, Contingency Fund & Public Account (Union & State)", "CAG audit, legislative control, Public Accounts Committee & Estimates Committee"] },
    ],
  },
  {
    unitNo: 9,
    title: "Unit 9 – Foreign Trade and International Economy",
    chapters: [
      { chapterNo: 30, title: "Chapter 30. Foreign trade", topics: ["Imports, exports, Balance of Trade vs Balance of Payments (Current & Capital accounts)", "Trade deficit/surplus, forex, exchange rate, appreciation & depreciation"] },
      { chapterNo: 31, title: "Chapter 31. International economic institutions", topics: ["WTO, IMF, World Bank, Asian Development Bank (ADB) & New Development Bank", "FTAs, regional trade cooperation & India's global trade relations"] },
      { chapterNo: 32, title: "Chapter 32. Foreign investment", topics: ["FDI vs FPI, External Commercial Borrowings (ECBs) & forex reserves", "MNCs, benefits/risks of foreign capital & investment policies"] },
    ],
  },
  {
    unitNo: 10,
    title: "Unit 10 – Population, Poverty and Unemployment",
    chapters: [
      { chapterNo: 33, title: "Chapter 33. Population and economy", topics: ["Growth, density, demographic dividend, working-age share & dependency ratio", "Population policies & Census economic indicators"] },
      { chapterNo: 34, title: "Chapter 34. Poverty", topics: ["Absolute vs relative poverty, poverty line committees & Multidimensional Poverty Index (MPI)", "Causes, rural/urban poverty & poverty alleviation programmes"] },
      { chapterNo: 35, title: "Chapter 35. Unemployment", topics: ["Open, disguised, seasonal, structural, frictional & educated unemployment", "LFPR, Worker Population Ratio, skill development & employment schemes"] },
      { chapterNo: 36, title: "Chapter 36. Human development and inequality", topics: ["HDI, GDI, GII, MPI, education/health indicators & income inequality", "Social security, inclusive development & SDGs"] },
    ],
  },
  {
    unitNo: 11,
    title: "Unit 11 – Maharashtra Economy",
    chapters: [
      { chapterNo: 37, title: "Chapter 37. Structure of Maharashtra's economy", topics: ["GSDP, state per capita income & sectoral share (Agri/Industry/Services)", "Regional economic differences & Maharashtra's share in India's GDP"] },
      { chapterNo: 38, title: "Chapter 38. Agriculture in Maharashtra", topics: ["Agri regions, Kharif/Rabi crops: sugarcane, cotton, soybean, jowar, bajra, rice, pulses", "Horticulture (grapes, pomegranate, oranges), irrigation & dryland challenges"] },
      { chapterNo: 39, title: "Chapter 39. Rural development in Maharashtra", topics: ["Rural employment, watershed conservation, irrigation schemes & SHGs", "Cooperative rural development, housing & livelihood programmes"] },
      { chapterNo: 40, title: "Chapter 40. Cooperative movement in Maharashtra", topics: ["History & principles; PACS, DCCBs, State Cooperative Bank & Urban Co-op Banks", "Sugar & dairy cooperatives, cooperative marketing & sector challenges"] },
      { chapterNo: 41, title: "Chapter 41. Industries in Maharashtra", topics: ["MIDC & regions: Mumbai, Pune, Nashik, Nagpur & Chhatrapati Sambhajinagar", "Textiles, sugar, auto, pharma, chemicals, food processing, IT & MSMEs"] },
      { chapterNo: 42, title: "Chapter 42. Maharashtra infrastructure", topics: ["Highways, railways, airports, ports, power, renewables & metro rail", "Irrigation projects, industrial corridors, logistics & digital infra"] },
      { chapterNo: 43, title: "Chapter 43. Maharashtra public finance", topics: ["Maharashtra State Budget, State GST, stamp duty & state excise revenue", "Borrowing, fiscal deficit, State Finance Commission & Centre-State transfers"] },
      { chapterNo: 44, title: "Chapter 44. Maharashtra economic development", topics: ["Regional imbalance across Vidarbha, Marathwada, Konkan & Western MH", "Industrial investment, urbanisation, HDI & poverty alleviation programmes"] },
    ],
  },
];

export const MAINS_ECONOMY_UNITS: EconomyUnit[] = [
  {
    unitNo: 1,
    title: "Mains Unit 1 – Macroeconomics",
    chapters: [
      { chapterNo: 1, title: "Chapter 1. Introduction to Macroeconomics", topics: ["Micro vs Macro; 2/3/4-sector circular flow of income", "Aggregate demand/supply, equilibrium income, savings, investment & multiplier"] },
      { chapterNo: 2, title: "Chapter 2. National income and measurement", topics: ["GDP, GNP, NDP, NNP; nominal/real & per capita income", "Accounting methods, sectoral/regional distribution, informal sector & GDP limitations"] },
      { chapterNo: 3, title: "Chapter 3. Economic growth and development", topics: ["Growth theories, HDI, inclusive & sustainable growth", "Structural transformation, regional disparities & Indian challenges"] },
      { chapterNo: 4, title: "Chapter 4. Employment and output", topics: ["Classical vs Keynesian employment theories", "Consumption/investment functions, multiplier & employment strategies"] },
    ],
  },
  {
    unitNo: 2,
    title: "Mains Unit 2 – Indian Economy: Evolution and Reforms",
    chapters: [
      { chapterNo: 5, title: "Chapter 5. Indian economy before independence", topics: ["Colonial policies, land revenue systems & commercialisation of agriculture", "Deindustrialisation, Drain of Wealth theory & railway impact"] },
      { chapterNo: 6, title: "Chapter 6. Indian economy after independence", topics: ["Post-1947 planning, PSU expansion & industrial/agricultural progress", "Nationalisation, poverty reduction & distribution"] },
      { chapterNo: 7, title: "Chapter 7. Economic planning in India", topics: ["Five-Year Plans, Planning Commission vs NITI Aayog", "Decentralised planning, cooperative federalism, achievements & limitations"] },
      { chapterNo: 8, title: "Chapter 8. Economic reforms of 1991", topics: ["1991 crisis background, LPG reforms, industrial/financial/trade reforms", "FDI, disinvestment & sectoral impact on agriculture, industry & services"] },
    ],
  },
  {
    unitNo: 3,
    title: "Mains Unit 3 – Agriculture and Rural Development",
    chapters: [
      { chapterNo: 9, title: "Chapter 9. Indian agriculture", topics: ["Land reforms, tenure, Green Revolution, capital formation & mechanisation", "Cropping patterns, irrigation, research & technology"] },
      { chapterNo: 10, title: "Chapter 10. Agricultural pricing and marketing", topics: ["MSP, procurement, PDS, food security & buffer stocks", "e-NAM, subsidies, global agricultural trade & WTO"] },
      { chapterNo: 11, title: "Chapter 11. Rural development", topics: ["Rural poverty, credit, SHGs, microfinance & MGNREGA", "Rural infrastructure, livelihood missions & entrepreneurship"] },
      { chapterNo: 12, title: "Chapter 12. Cooperation", topics: ["Cooperative principles, credit societies, agricultural/dairy/sugar cooperatives", "Maharashtra cooperative movement, governance problems & reforms"] },
    ],
  },
  {
    unitNo: 4,
    title: "Mains Unit 4 – Monetary and Financial Sector",
    chapters: [
      { chapterNo: 13, title: "Chapter 13. Money and banking", topics: ["Money supply, credit creation & commercial/cooperative/RRB/SFB/Payments banks", "Financial inclusion & banking sector reforms"] },
      { chapterNo: 14, title: "Chapter 14. Reserve Bank of India and monetary policy", topics: ["MPC, inflation targeting, Repo, CRR, SLR, OMO & liquidity management", "Credit control, monetary transmission & financial stability"] },
      { chapterNo: 15, title: "Chapter 15. Financial institutions and capital markets", topics: ["NABARD, SIDBI, EXIM Bank, SEBI, IRDAI & PFRDA", "Money & capital markets, stock exchanges, G-Secs & mutual funds"] },
      { chapterNo: 16, title: "Chapter 16. Financial sector challenges", topics: ["NPAs, bad loans, fraud & cooperative bank governance", "Digital banking, cybersecurity & financial literacy"] },
    ],
  },
  {
    unitNo: 5,
    title: "Mains Unit 5 – Public Finance and Fiscal Policy",
    chapters: [
      { chapterNo: 17, title: "Chapter 17. Public finance", topics: ["Public revenue, expenditure, borrowing, debt & fiscal policy", "Principles of taxation & public financial management"] },
      { chapterNo: 18, title: "Chapter 18. Government budgeting", topics: ["Union & State Budgets; Revenue vs Capital accounts", "Budget approval, parliamentary control, outcome, gender & performance budgeting"] },
      { chapterNo: 19, title: "Chapter 19. Taxation", topics: ["Direct/Indirect taxes, Income/Corporate tax, GST (CGST, SGST, IGST) & Customs", "Tax compliance, GST Council & Centre-State tax sharing"] },
      { chapterNo: 20, title: "Chapter 20. Fiscal federalism", topics: ["Finance Commission, tax devolution & grants-in-aid", "Fiscal deficit, public debt, FRBM Act & fiscal consolidation"] },
    ],
  },
  {
    unitNo: 6,
    title: "Mains Unit 6 – Industry, Services and Infrastructure",
    chapters: [
      { chapterNo: 21, title: "Chapter 21. Industrial development", topics: ["MSMEs, industrial clusters & corridors; Make in India & PLI schemes", "Disinvestment, privatisation & industrial challenges"] },
      { chapterNo: 22, title: "Chapter 22. Service sector", topics: ["IT/ITES, banking, insurance, tourism, education, healthcare & logistics", "Contribution to GDP and employment"] },
      { chapterNo: 23, title: "Chapter 23. Infrastructure development", topics: ["Roads, rail, ports, airports, power, renewables, telecom & digital infra", "PPPs & infrastructure financing"] },
    ],
  },
  {
    unitNo: 7,
    title: "Mains Unit 7 – International Trade and Capital",
    chapters: [
      { chapterNo: 24, title: "Chapter 24. International trade", topics: ["Comparative advantage, Export-Import policy, BoT & Balance of Payments", "Current/Capital accounts & exchange rate management"] },
      { chapterNo: 25, title: "Chapter 25. International capital", topics: ["FDI, FPI, ECBs, forex reserves, MNCs & foreign investment policy"] },
      { chapterNo: 26, title: "Chapter 26. International economic institutions", topics: ["WTO (TRIPS, TRIMS, GATS), IMF, World Bank, ADB & NDB", "Globalisation & India's external sector"] },
    ],
  },
  {
    unitNo: 8,
    title: "Mains Unit 8 – Poverty, Inequality and Employment",
    chapters: [
      { chapterNo: 27, title: "Chapter 27. Poverty and inequality", topics: ["Poverty estimation, MPI, income/regional/social inequality", "Alleviation policies & inclusive growth"] },
      { chapterNo: 28, title: "Chapter 28. Employment and labour", topics: ["LFPR, organised/unorganised, formal/informal, rural & women's workforce", "Skill development, labour reforms & social security"] },
      { chapterNo: 29, title: "Chapter 29. Human development", topics: ["Education, healthcare, nutrition, HDI, GDI, demographic dividend & SDGs"] },
    ],
  },
  {
    unitNo: 9,
    title: "Mains Unit 9 – Maharashtra Economy",
    chapters: [
      { chapterNo: 30, title: "Chapter 30. Maharashtra economic structure", topics: ["GSDP, state & per capita income, sectoral composition & regional disparities"] },
      { chapterNo: 31, title: "Chapter 31. Maharashtra agriculture and rural development", topics: ["Agro regions, cropping, irrigation, dryland, sugarcane, cotton, soybean & horticulture"] },
      { chapterNo: 32, title: "Chapter 32. Maharashtra cooperative sector", topics: ["Cooperative credit, sugar factories, dairy & marketing cooperatives; reforms"] },
      { chapterNo: 33, title: "Chapter 33. Maharashtra industries and services", topics: ["MIDC, MSMEs, auto, textiles, sugar, pharma, IT, tourism & regional industrial gaps"] },
      { chapterNo: 34, title: "Chapter 34. Maharashtra infrastructure", topics: ["Highways, rail, ports, airports, power/renewables, irrigation, corridors & urban infra"] },
      { chapterNo: 35, title: "Chapter 35. Maharashtra public finance", topics: ["Maharashtra Budget, State GST, stamp duty, state excise, deficit, debt & transfers"] },
      { chapterNo: 36, title: "Chapter 36. Maharashtra economic challenges", topics: ["Regional imbalance, drought, agrarian distress, unemployment & water management"] },
    ],
  },
  {
    unitNo: 10,
    isStiSpecial: true,
    title: "STI Post-Specific Module – Economy, Public Finance & Taxation (Map to Notification)",
    chapters: [
      { chapterNo: 37, title: "Chapter 37. Indian tax system", topics: ["Taxation principles, direct vs indirect tax structure, compliance & evasion/avoidance", "Taxpayer rights & obligations"] },
      { chapterNo: 38, title: "Chapter 38. Goods and Services Tax (GST)", topics: ["CGST, SGST, IGST, UTGST, GST Council & Input Tax Credit (ITC)", "Registration, tax invoices, returns, payments, refunds, E-way bills & GSTN"] },
      { chapterNo: 39, title: "Chapter 39. Public finance and Maharashtra taxation", topics: ["Maharashtra State tax revenue, GST revenue, State Budget & Finance Commission devolution", "Public expenditure, fiscal deficit & state borrowing"] },
      { chapterNo: 40, title: "Chapter 40. Tax administration and compliance", topics: ["Registration, assessment, return scrutiny, audit, inspection & recovery", "Appeals, dispute resolution & digital tax administration (verify latest CGST/MGST Acts)"] },
    ],
  },
];

export const ECONOMY_FORMULAS_AND_TERMS = [
  { term: "GDP", definition: "Value of all final goods and services produced domestically within a country in a period" },
  { term: "Per capita income", definition: "National Income ÷ Total Population" },
  { term: "GDP growth rate", definition: "Percentage change in Real GDP over the previous period" },
  { term: "Fiscal deficit", definition: "Total Expenditure − (Revenue Receipts + Non-debt Capital Receipts)" },
  { term: "Revenue deficit", definition: "Revenue Expenditure − Revenue Receipts" },
  { term: "Primary deficit", definition: "Fiscal Deficit − Interest Payments" },
  { term: "Inflation", definition: "Sustained increase in the general price level (tracked by CPI / WPI)" },
  { term: "Balance of Trade (BoT)", definition: "Value of Merchandise Exports − Value of Merchandise Imports" },
  { term: "Balance of Payments (BoP)", definition: "Systematic record of all economic transactions with the rest of the world" },
  { term: "CRR", definition: "Cash Reserve Ratio — cash share banks must hold with RBI (earns no interest)" },
  { term: "SLR", definition: "Statutory Liquidity Ratio — prescribed liquid assets (cash/gold/G-Secs) held by banks" },
  { term: "MSP", definition: "Minimum Support Price — government price floor assured to farmers" },
  { term: "GSDP", definition: "Gross State Domestic Product (e.g., Maharashtra State output)" },
];

export const KEY_ECONOMIC_INSTITUTIONS = [
  { institution: "RBI", role: "Monetary policy, currency issuance & banking regulation" },
  { institution: "NITI Aayog", role: "Policy think-tank, cooperative federalism & development strategy" },
  { institution: "Finance Commission", role: "Constitutional body (Art. 280) recommending Centre-State tax devolution" },
  { institution: "NABARD", role: "Apex agriculture & rural development refinance institution" },
  { institution: "SEBI", role: "Securities & capital market regulator" },
  { institution: "SIDBI", role: "MSME sector development finance" },
  { institution: "GST Council", role: "Federal constitutional forum (Art. 279A) recommending GST rates & rules" },
  { institution: "CAG", role: "Independent government audit (Art. 148)" },
  { institution: "Ministry of Finance", role: "Union Budget, fiscal policy & financial administration" },
  { institution: "MoSPI", role: "Official statistical system, CPI & national accounts" },
];

export const PRELIMS_VS_MAINS_ECONOMY = [
  { topic: "National income", prelims: "Definitions, formulas & concepts", mains: "Measurement & sectoral analysis" },
  { topic: "Economic growth", prelims: "Indicators & definitions", mains: "Growth strategies & challenges" },
  { topic: "Planning", prelims: "Plans, institutions & objectives", mains: "Achievements & limitations" },
  { topic: "Agriculture", prelims: "Crops, schemes & institutions", mains: "Reforms, productivity & rural development" },
  { topic: "Industry", prelims: "Industries & policies", mains: "Industrialisation & employment" },
  { topic: "Banking", prelims: "RBI, banks & instruments", mains: "Financial sector reforms" },
  { topic: "Inflation", prelims: "Types & indices (CPI/WPI)", mains: "Causes, effects & policy responses" },
  { topic: "Budget", prelims: "Terms, funds & deficits", mains: "Fiscal policy & budget analysis" },
  { topic: "Taxation", prelims: "Types of taxes & GST basics", mains: "Tax reforms & public finance" },
  { topic: "Foreign trade", prelims: "Institutions & terminology", mains: "Trade policy & balance of payments" },
  { topic: "Poverty", prelims: "Concepts & indicators", mains: "Poverty reduction & inequality" },
  { topic: "Maharashtra economy", prelims: "Important sectors & institutions", mains: "Regional development & state finance" },
];

export const ECONOMY_WEEKLY_TIMETABLE = [
  { week: "Week 1", chapters: "Prelims 1–7", target: "Basic Economics & National Income" },
  { week: "Week 2", chapters: "Prelims 8–10", target: "Indian Economy, Five-Year Plans & 1991 Reforms" },
  { week: "Week 3", chapters: "Prelims 11–14", target: "Agriculture, MSP & Rural Development" },
  { week: "Week 4", chapters: "Prelims 15–18", target: "Industry, Services & Infrastructure" },
  { week: "Week 5", chapters: "Prelims 19–22", target: "Money, RBI & Banking Institutions" },
  { week: "Week 6", chapters: "Prelims 23–29", target: "Inflation, Public Finance, Budget & Taxation" },
  { week: "Week 7", chapters: "Prelims 30–36", target: "Foreign Trade, Population, Poverty & Unemployment" },
  { week: "Week 8", chapters: "Prelims 37–44", target: "Maharashtra Economy (GSDP, Co-ops, MIDC, Finance)" },
  { week: "Week 9", chapters: "STI Ch 37–40", target: "STI Taxation & GST Administration (Notification-Mapped)" },
  { week: "Week 10", chapters: "All Chapters", target: "Prelims MCQs, Mains Revision & Mock Tests" },
];

export const ECONOMY_TIMELINE_EVENTS = [
  { year: "1935", event: "Reserve Bank of India established (1 April 1935 under RBI Act, 1934)" },
  { year: "1949", event: "RBI nationalised (1 Jan 1949) & Banking Regulation Act enacted" },
  { year: "1951", event: "First Five-Year Plan launched (Planning Commission set up 1950)" },
  { year: "1969", event: "Nationalisation of 14 major commercial banks (second wave of 6 banks in 1980)" },
  { year: "1982", event: "NABARD established (12 July 1982, Sivaraman Committee)" },
  { year: "1991", event: "New Economic Policy — Liberalisation, Privatisation & Globalisation (LPG)" },
  { year: "1992", event: "SEBI granted statutory status" },
  { year: "2003", event: "FRBM Act passed for fiscal discipline & deficit targets" },
  { year: "2015", event: "NITI Aayog replaced Planning Commission (1 Jan 2015)" },
  { year: "2016", event: "Monetary Policy Committee (MPC) flexible inflation targeting (4% ± 2% CPI)" },
  { year: "2017", event: "Goods & Services Tax (GST) rolled out nationwide (1 July 2017 via 101st CAA)" },
];

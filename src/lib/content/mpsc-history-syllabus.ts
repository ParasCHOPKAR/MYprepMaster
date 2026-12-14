export interface HistoryChapter {
  chapterNo: number;
  title: string;
  topics: string[];
}

export interface HistoryUnit {
  unitNo: number;
  title: string;
  referenceUrl?: string;
  referenceLabel?: string;
  chapters: HistoryChapter[];
}

export const OFFICIAL_HISTORY_SCOPE = {
  stages: [
    {
      examStage: "Prelims",
      groupB: "History of Modern India, with special reference to Maharashtra",
      groupC: "History of Modern India, especially Maharashtra (1 Oct 2024 syllabus)",
    },
    {
      examStage: "Mains Paper 2",
      groupB:
        "Modern India, especially Maharashtra; social and economic awakening (1885–1947), personalities, social reformers, newspapers, education and national movement",
      groupC: "Same History coverage as Group B Mains Paper 2",
    },
  ],
  corePeriods: [
    "British expansion and colonial rule",
    "Indian social and religious reform movements",
    "Maharashtra's social and educational awakening",
    "Indian National Movement",
    "Maharashtra's contribution to the freedom struggle",
    "Social and economic awakening from 1885 to 1947",
    "Important personalities, newspapers, publications and institutions",
  ],
  supplementaryNote:
    "Ancient and Medieval History are useful background, but they are NOT separately named in the combined Group B/C History headings above. Keep them as supplementary material rather than compulsory official chapters.",
  reformerStudyChecklist: [
    "Birth and background",
    "Education",
    "Organisations established",
    "Books and publications",
    "Important movements",
    "Social contributions",
    "Women's education and caste reform",
    "Important dates and events",
    "Institutions associated with the reformer",
  ],
};

export const PRELIMS_HISTORY_UNITS: HistoryUnit[] = [
  {
    unitNo: 1,
    title: "Unit 1 – Establishment of British rule in India",
    referenceUrl: "https://www.nam.ac.uk/explore/battle-plassey",
    referenceLabel: "Battle of Plassey (National Army Museum)",
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1. Arrival of European powers",
        topics: [
          "Portuguese arrival in India & Vasco da Gama",
          "Portuguese settlements",
          "Dutch East India Company",
          "English East India Company",
          "French East India Company",
          "Danish settlements",
          "European trading centres, competition & important factories",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2. Expansion of British power",
        topics: [
          "Battle of Plassey (1757) & Battle of Buxar (1764)",
          "Treaty of Allahabad (1765) & Dual Government in Bengal",
          "Anglo-Mysore Wars, Anglo-Maratha Wars & Anglo-Sikh Wars",
          "British expansion in western India",
          "Subsidiary Alliance, Doctrine of Lapse & annexation policies",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3. British administration",
        topics: [
          "Regulating Act (1773) & Pitt's India Act (1784)",
          "Charter Acts of 1813, 1833 & 1853",
          "Government of India Act (1858) & Queen's Proclamation",
          "British administrative structure & Governor-General / Viceroy system",
        ],
      },
    ],
  },
  {
    unitNo: 2,
    title: "Unit 2 – Colonial economy and its impact",
    chapters: [
      {
        chapterNo: 4,
        title: "Chapter 4. Economic policies under British rule",
        topics: [
          "Land revenue systems: Permanent Settlement, Ryotwari & Mahalwari systems",
          "Commercialisation of agriculture & Drain of Wealth",
          "Deindustrialisation, decline of traditional industries & indigenous crafts",
          "Growth of railways, ports & British trade policies",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5. Economic and social consequences",
        topics: [
          "Famines under British rule",
          "Agricultural indebtedness, peasant exploitation & moneylenders",
          "Emergence of modern industries & development of textile mills",
          "Industrial working class, labour movements & economic nationalism",
        ],
      },
    ],
  },
  {
    unitNo: 3,
    title: "Unit 3 – Revolt of 1857 and early resistance",
    referenceUrl: "https://commons.wikimedia.org/wiki/File:Rani_Lakshmibai_charging_a_british_battery.jpg",
    referenceLabel: "1857 Revolt Archive (Wikimedia Commons)",
    chapters: [
      {
        chapterNo: 6,
        title: "Chapter 6. Revolt of 1857",
        topics: [
          "Political, economic, military, religious, social & immediate causes",
          "Important leaders & important centres of revolt",
          "Nature of the revolt & reasons for failure",
          "Consequences & changes in British administration",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7. Other resistance movements",
        topics: [
          "Sanyasi and Fakir rebellions",
          "Tribal uprisings: Santhal, Kol & Bhil resistance",
          "Ramoshi uprising, Koli uprisings & peasant resistance",
          "Early anti-British movements in Maharashtra",
        ],
      },
    ],
  },
  {
    unitNo: 4,
    title: "Unit 4 – Social and religious reform movements",
    chapters: [
      {
        chapterNo: 8,
        title: "Chapter 8. Indian social reform movements",
        topics: [
          "Brahmo Samaj (Raja Ram Mohan Roy) & Prarthana Samaj",
          "Arya Samaj, Ramakrishna Mission (Swami Vivekananda) & Theosophical Society",
          "Aligarh Movement & Singh Sabha Movement",
          "Women's education, widow remarriage, abolition of social evils & caste reform",
        ],
      },
      {
        chapterNo: 9,
        title: "Chapter 9. Maharashtra social reformers",
        topics: [
          "Mahatma Jyotirao Phule, Savitribai Phule & Fatima Sheikh",
          "Gopal Ganesh Agarkar, Mahadev Govind Ranade & Dhondo Keshav Karve",
          "Vitthal Ramji Shinde, Rajarshi Shahu Maharaj & Dr. B. R. Ambedkar",
          "Gopal Hari Deshmukh (Lokhitwadi), Tarabai Shinde, Pandita Ramabai, Karmaveer Bhaurao Patil & Gadge Maharaj",
        ],
      },
    ],
  },
  {
    unitNo: 5,
    title: "Unit 5 – Indian National Congress and early nationalism",
    chapters: [
      {
        chapterNo: 10,
        title: "Chapter 10. Formation of Indian National Congress",
        topics: [
          "Political background & A. O. Hume",
          "First Congress session (1885), W. C. Bonnerjee & early leaders",
          "Objectives of Congress, Moderate phase, constitutional agitation & economic criticism",
        ],
      },
      {
        chapterNo: 11,
        title: "Chapter 11. Moderates and Extremists",
        topics: [
          "Moderate leaders: Dadabhai Naoroji, Gopal Krishna Gokhale, Pherozeshah Mehta, Surendranath Banerjee",
          "Extremist trio (Lal-Bal-Pal): Bal Gangadhar Tilak, Bipin Chandra Pal, Lala Lajpat Rai",
          "Rise of extremist nationalism, Surat Split (1907) & differences between Moderates and Extremists",
        ],
      },
      {
        chapterNo: 12,
        title: "Chapter 12. Bengal partition and Swadeshi movement",
        topics: [
          "Partition of Bengal (1905), reasons & anti-partition agitation",
          "Swadeshi, Boycott, national education & indigenous industries",
          "Revolutionary nationalism & annulment of Bengal partition",
        ],
      },
    ],
  },
  {
    unitNo: 6,
    title: "Unit 6 – Maharashtra and the freedom struggle",
    chapters: [
      {
        chapterNo: 13,
        title: "Chapter 13. Early revolutionary activities in Maharashtra",
        topics: [
          "Vasudev Balwant Phadke",
          "Chapekar brothers (Damodar, Balkrishna & Vasudev Hari Chapekar)",
          "Mitra Mela, Abhinav Bharat & Vinayak Damodar Savarkar",
          "Revolutionary activities, newspapers & nationalist writings in Maharashtra",
        ],
      },
      {
        chapterNo: 14,
        title: "Chapter 14. Lokmanya Tilak and public awakening",
        topics: [
          "Bal Gangadhar Tilak, Kesari & Mahratta newspapers",
          "Ganesh festival & Shiv Jayanti celebrations",
          "Home Rule movement, Tilak's political philosophy & Swaraj movement",
        ],
      },
      {
        chapterNo: 15,
        title: "Chapter 15. Maharashtra's role in national movements",
        topics: [
          "Gopal Krishna Gokhale & Servants of India Society",
          "Social & political organisations, public meetings & national education",
          "Workers', peasants', women's, tribal & revolutionary participation in Maharashtra",
        ],
      },
    ],
  },
  {
    unitNo: 7,
    title: "Unit 7 – Gandhian era",
    chapters: [
      {
        chapterNo: 16,
        title: "Chapter 16. Gandhi's emergence",
        topics: [
          "Gandhi's early life, South Africa & Satyagraha",
          "Champaran Satyagraha, Ahmedabad Mill Strike & Kheda Satyagraha",
          "Rowlatt Act & Jallianwala Bagh massacre",
        ],
      },
      {
        chapterNo: 17,
        title: "Chapter 17. Non-Cooperation Movement",
        topics: [
          "Background & Khilafat movement",
          "Launch of Non-Cooperation, boycott, Swadeshi & Khadi",
          "Chauri Chaura incident, withdrawal & impact",
        ],
      },
      {
        chapterNo: 18,
        title: "Chapter 18. Civil Disobedience Movement",
        topics: [
          "Simon Commission, Nehru Report & Lahore Congress (1929 – Purna Swaraj)",
          "Dandi March, Salt Satyagraha & Civil Disobedience",
          "Round Table Conferences, Gandhi-Irwin Pact, Poona Pact & Govt of India Act, 1935",
        ],
      },
      {
        chapterNo: 19,
        title: "Chapter 19. Quit India Movement",
        topics: [
          "World War II, August Offer & Cripps Mission",
          "Quit India resolution (1942), underground & parallel governments",
          "Maharashtra's role: Satara Prati Sarkar & Nana Patil",
        ],
      },
    ],
  },
  {
    unitNo: 8,
    title: "Unit 8 – Revolutionary and other national movements",
    chapters: [
      {
        chapterNo: 20,
        title: "Chapter 20. Revolutionary nationalism",
        topics: [
          "Anushilan Samiti, Jugantar & Ghadar Movement",
          "Hindustan Socialist Republican Association (HSRA), Kakori incident",
          "Bhagat Singh, Chandrashekhar Azad, Ram Prasad Bismil & Maharashtra revolutionaries",
        ],
      },
      {
        chapterNo: 21,
        title: "Chapter 21. Peasant and tribal movements",
        topics: [
          "Indigo revolt, Deccan Riots (1875), Mappila rebellion & Bardoli Satyagraha",
          "Kisan movements & forest-related tribal struggles",
          "Adivasi movements in Maharashtra (Warli movement) & Alluri Sitarama Raju",
        ],
      },
      {
        chapterNo: 22,
        title: "Chapter 22. Workers' and women's movements",
        topics: [
          "Rise of trade unions, industrial workers & AITUC",
          "Women in the freedom struggle: Sarojini Naidu, Kasturba Gandhi, Aruna Asaf Ali, Usha Mehta",
          "Women's education and reform movements in Maharashtra",
        ],
      },
    ],
  },
  {
    unitNo: 9,
    title: "Unit 9 – Independence and partition",
    chapters: [
      {
        chapterNo: 23,
        title: "Chapter 23. Final phase of British rule",
        topics: [
          "Cabinet Mission & Interim Government",
          "Mountbatten Plan & Indian Independence Act (1947)",
          "Partition, Independence & post-independence integration challenges",
        ],
      },
    ],
  },
  {
    unitNo: 10,
    title: "Unit 10 – Maharashtra historical institutions, publications and personalities",
    chapters: [
      {
        chapterNo: 24,
        title: "Chapter 24. Important newspapers and journals",
        topics: [
          "Darpan, Prabhakar, Kesari, Mahratta, Sudharak, Dinbandhu",
          "Bahishkrut Bharat, Mooknayak, Janata & Deenmitra",
          "Other key reformist & nationalist publications",
        ],
      },
      {
        chapterNo: 25,
        title: "Chapter 25. Educational and social institutions",
        topics: [
          "Schools of Jyotirao & Savitribai Phule, Satyashodhak Samaj & Prarthana Samaj",
          "Deccan Education Society, Fergusson College & Servants of India Society",
          "Depressed Classes Mission, Bahishkrit Hitakarini Sabha, Rayat Shikshan Sanstha, SNDT & People's Education Society",
        ],
      },
      {
        chapterNo: 26,
        title: "Chapter 26. Important historical events and chronology",
        topics: [
          "Year-wise event timeline, Congress sessions & Acts",
          "Organisations, newspapers & founders",
          "Books, authors & historical personalities with contributions",
        ],
      },
    ],
  },
];

export const MAINS_HISTORY_UNITS: HistoryUnit[] = [
  {
    unitNo: 1,
    title: "Mains Unit 1 – Social awakening in Maharashtra (1885–1947)",
    chapters: [
      { chapterNo: 1, title: "Chapter 1. Social conditions in Maharashtra", topics: ["Caste system, untouchability & women's position", "Child marriage, widowhood, literacy & rural/urban inequality", "Religious practices & need for social reform"] },
      { chapterNo: 2, title: "Chapter 2. Caste reform and social equality", topics: ["Satyashodhak, Non-Brahmin & Bahujan movements", "Depressed Classes Mission & Dr. Ambedkar's social movement", "Mahad Satyagraha & Kalaram Temple entry movement"] },
      { chapterNo: 3, title: "Chapter 3. Women's reform and empowerment", topics: ["Savitribai Phule, Fatima Sheikh, Pandita Ramabai, Tarabai Shinde, Ramabai Ranade & Dhondo Keshav Karve", "Widow remarriage, women's organisations & national struggle participation"] },
      { chapterNo: 4, title: "Chapter 4. Education movement", topics: ["Indigenous vs modern education, girls' schools & missionary education", "Deccan Education Society, Fergusson College, Rayat Shikshan Sanstha, SNDT & People's Education Society"] },
    ],
  },
  {
    unitNo: 2,
    title: "Mains Unit 2 – Economic awakening in Maharashtra (1885–1947)",
    chapters: [
      { chapterNo: 5, title: "Chapter 5. Colonial economic exploitation", topics: ["Land revenue, agricultural distress, rural indebtedness & Deccan Riots", "Famines, drain of wealth, decline of traditional industries & economic nationalism"] },
      { chapterNo: 6, title: "Chapter 6. Industrial development", topics: ["Textile mills in Mumbai, industrial workers, labour conditions & trade unions", "Entrepreneurs, railway/port development & industrialisation of Maharashtra"] },
      { chapterNo: 7, title: "Chapter 7. Cooperative movement", topics: ["Origins of cooperation, cooperative credit societies & rural credit", "Cooperative banks, agricultural cooperatives & rural development"] },
      { chapterNo: 8, title: "Chapter 8. Peasant and labour movements", topics: ["Deccan Riots, Kisan Sabha, farmers' resistance & rural exploitation", "Labour organisations, textile worker strikes & Maharashtra leadership"] },
    ],
  },
  {
    unitNo: 3,
    title: "Mains Unit 3 – Important personalities and reformers",
    chapters: [
      { chapterNo: 9, title: "Chapter 9. Mahatma Jyotirao Phule", topics: ["Satyashodhak Samaj, educational movement & caste equality", "Major writings & contribution to Maharashtra's awakening"] },
      { chapterNo: 10, title: "Chapter 10. Savitribai Phule", topics: ["First girls' school, anti-caste work & women's education", "Literary contributions & lasting legacy"] },
      { chapterNo: 11, title: "Chapter 11. Rajarshi Shahu Maharaj", topics: ["Social/educational reforms & reservation initiatives", "Non-Brahmin movement & welfare policies"] },
      { chapterNo: 12, title: "Chapter 12. Dr. B. R. Ambedkar", topics: ["Bahishkrit Hitakarini Sabha, Mooknayak, Mahad & Kalaram Temple movements", "Round Table Conferences, Poona Pact, social equality & educational movement"] },
      { chapterNo: 13, title: "Chapter 13. Gopal Ganesh Agarkar", topics: ["Rationalism, Sudharak, social reform & education"] },
      { chapterNo: 14, title: "Chapter 14. Mahadev Govind Ranade", topics: ["Prarthana Samaj, social/economic thinking, industrial development & public institutions"] },
      { chapterNo: 15, title: "Chapter 15. Dhondo Keshav Karve", topics: ["Women's education, widow remarriage & SNDT Women's University"] },
      { chapterNo: 16, title: "Chapter 16. Vitthal Ramji Shinde", topics: ["Depressed Classes Mission, anti-untouchability & educational activities"] },
      { chapterNo: 17, title: "Chapter 17. Other important reformers", topics: ["Lokhitwadi, Tarabai Shinde, Pandita Ramabai", "Karmaveer Bhaurao Patil, Sant Gadge Baba, Gopal Baba Walangkar & Mukundrao Patil"] },
    ],
  },
  {
    unitNo: 4,
    title: "Mains Unit 4 – Newspapers, literature and education",
    chapters: [
      { chapterNo: 18, title: "Chapter 18. Growth of Marathi journalism", topics: ["Darpan (Balshastri Jambhekar), Prabhakar, Kesari, Mahratta, Sudharak", "Dinbandhu, Bahishkrut Bharat, Mooknayak, Janata & political awareness"] },
      { chapterNo: 19, title: "Chapter 19. Literature and social consciousness", topics: ["Reformist, nationalist & early Dalit/social writings", "Important books, authors & role in public awakening"] },
      { chapterNo: 20, title: "Chapter 20. Educational institutions and movements", topics: ["Deccan Education Society, Fergusson College, Satyashodhak schools", "SNDT, Rayat Shikshan Sanstha & People's Education Society"] },
    ],
  },
  {
    unitNo: 5,
    title: "Mains Unit 5 – Maharashtra's contribution to the national movement",
    chapters: [
      { chapterNo: 21, title: "Chapter 21. Early nationalist leaders", topics: ["Tilak, Gokhale, Pherozeshah Mehta & Dadabhai Naoroji", "Approaches & contributions to INC"] },
      { chapterNo: 22, title: "Chapter 22. Tilak and the mass movement", topics: ["Swaraj, Swadeshi, Ganesh festival, Shiv Jayanti, Kesari, Mahratta & Home Rule League"] },
      { chapterNo: 23, title: "Chapter 23. Revolutionary movements in Maharashtra", topics: ["Vasudev Balwant Phadke, Chapekar brothers, Savarkar & Abhinav Bharat", "Organisations, writings & activities abroad"] },
      { chapterNo: 24, title: "Chapter 24. Gandhian movements in Maharashtra", topics: ["Non-Cooperation, Civil Disobedience, Salt Satyagraha & Quit India", "Satara Prati Sarkar, Nana Patil, underground & women's participation"] },
      { chapterNo: 25, title: "Chapter 25. Regional and tribal movements", topics: ["Bhil, Koli, Ramoshi, Adivasi & Warli movements", "Peasant movements & regional leaders"] },
    ],
  },
  {
    unitNo: 6,
    title: "Mains Unit 6 – National movement and important events",
    chapters: [
      { chapterNo: 26, title: "Chapter 26. Congress and political development", topics: ["Foundation of Congress, Moderate/Extremist phases, Surat Split & Lucknow Pact", "Home Rule, Montagu-Chelmsford reforms & Government of India Act, 1935"] },
      { chapterNo: 27, title: "Chapter 27. Gandhian era", topics: ["Champaran, Kheda, Ahmedabad, Non-Cooperation & Civil Disobedience", "Quit India, Gandhi-Irwin Pact & Round Table Conferences"] },
      { chapterNo: 28, title: "Chapter 28. Revolutionary nationalism", topics: ["Ghadar movement, HSRA, Bhagat Singh, Chandrashekhar Azad & Kakori", "INA & Subhas Chandra Bose"] },
      { chapterNo: 29, title: "Chapter 29. Independence and partition", topics: ["World War II, Cripps Mission, Cabinet Mission & Interim Government", "Mountbatten Plan, Indian Independence Act & Independence in 1947"] },
    ],
  },
];

export const MAHARASHTRA_PERSONALITIES_REVISION = [
  { personality: "Balshastri Jambhekar", association: "Darpan (first Marathi newspaper)" },
  { personality: "Lokhitwadi (Gopal Hari Deshmukh)", association: "Shatapatre & social reform writing" },
  { personality: "Mahatma Jyotirao Phule", association: "Satyashodhak Samaj, Gulamgiri, 1848 girls' school" },
  { personality: "Savitribai Phule", association: "First women's school & female education pioneer" },
  { personality: "Fatima Sheikh", association: "Co-pioneer of girls' education in Pune" },
  { personality: "Mahadev Govind Ranade", association: "Prarthana Samaj & institutional economic reform" },
  { personality: "Gopal Ganesh Agarkar", association: "Sudharak & rationalist social reform" },
  { personality: "Bal Gangadhar Tilak", association: "Kesari, Mahratta & Home Rule League" },
  { personality: "Gopal Krishna Gokhale", association: "Servants of India Society" },
  { personality: "Vasudev Balwant Phadke", association: "Early armed anti-British resistance" },
  { personality: "Chapekar brothers", association: "1897 Pune revolutionary movement" },
  { personality: "Dhondo Keshav Karve", association: "Women's education & SNDT Women's University" },
  { personality: "Rajarshi Shahu Maharaj", association: "Social justice, reservation & education in Kolhapur" },
  { personality: "Vitthal Ramji Shinde", association: "Depressed Classes Mission" },
  { personality: "Dr. B. R. Ambedkar", association: "Bahishkrit Hitakarini Sabha, Mooknayak, Mahad, social equality & rights" },
  { personality: "Vinayak Damodar Savarkar", association: "Mitra Mela & Abhinav Bharat" },
  { personality: "Karmaveer Bhaurao Patil", association: "Rayat Shikshan Sanstha" },
  { personality: "Sant Gadge Maharaj", association: "Social awareness, cleanliness & Kirtan reform" },
  { personality: "Nana Patil", association: "Satara Prati Sarkar (1942 Quit India parallel govt)" },
];

export const HISTORY_TIMELINE_DATES = [
  { year: "1757", event: "Battle of Plassey" },
  { year: "1764", event: "Battle of Buxar" },
  { year: "1773", event: "Regulating Act" },
  { year: "1784", event: "Pitt's India Act" },
  { year: "1813", event: "Charter Act" },
  { year: "1829", event: "Abolition of Sati" },
  { year: "1833", event: "Charter Act" },
  { year: "1853", event: "Charter Act" },
  { year: "1857", event: "Revolt of 1857" },
  { year: "1858", event: "Government of India Act" },
  { year: "1873", event: "Satyashodhak Samaj established (24 Sept 1873)" },
  { year: "1875", event: "Deccan Riots" },
  { year: "1885", event: "Indian National Congress established" },
  { year: "1905", event: "Partition of Bengal" },
  { year: "1907", event: "Surat Split" },
  { year: "1916", event: "Home Rule movement" },
  { year: "1919", event: "Rowlatt Act and Jallianwala Bagh" },
  { year: "1920", event: "Non-Cooperation Movement" },
  { year: "1930", event: "Dandi March & Civil Disobedience" },
  { year: "1932", event: "Poona Pact" },
  { year: "1935", event: "Government of India Act" },
  { year: "1942", event: "Quit India Movement" },
  { year: "1947", event: "Indian Independence" },
];

export const PRELIMS_VS_MAINS_HISTORY = [
  { topic: "British expansion", prelims: "Battles, Acts, chronology", mains: "Causes, consequences & colonial policies" },
  { topic: "Social reform", prelims: "Reformers, organisations, dates", mains: "Objectives, impact & social contributions" },
  { topic: "Maharashtra reformers", prelims: "Personalities, books, institutions", mains: "Social awakening and equality" },
  { topic: "Newspapers", prelims: "Founder, publication and date", mains: "Role in political & social awakening" },
  { topic: "Education", prelims: "Schools, colleges and founders", mains: "Educational reform and social impact" },
  { topic: "National movement", prelims: "Events, leaders, sessions", mains: "Causes, methods, impact & Maharashtra's role" },
  { topic: "Economic awakening", prelims: "Major policies and movements", mains: "Colonial exploitation, industries & workers" },
  { topic: "Tribal & peasant movements", prelims: "Leaders and locations", mains: "Reasons, nature and contribution" },
];

export const HISTORY_WEEKLY_SEQUENCE = [
  { week: "Week 1", chapters: "Prelims 1–3", objective: "European arrival & British expansion" },
  { week: "Week 2", chapters: "Prelims 4–7", objective: "Colonial economy & early resistance" },
  { week: "Week 3", chapters: "Prelims 8–9", objective: "Social reform movements" },
  { week: "Week 4", chapters: "Prelims 10–12", objective: "Congress, Moderates & Extremists" },
  { week: "Week 5", chapters: "Prelims 13–15", objective: "Maharashtra's early freedom struggle" },
  { week: "Week 6", chapters: "Prelims 16–19", objective: "Gandhian movements" },
  { week: "Week 7", chapters: "Prelims 20–23", objective: "Revolutionary, peasant & women's movements" },
  { week: "Week 8", chapters: "Prelims 24–26", objective: "Newspapers, institutions & chronology" },
  { week: "Week 9", chapters: "Mains 1–29", objective: "1885–1947 social/economic awakening & independence" },
  { week: "Week 10", chapters: "All Chapters", objective: "Full revision, PYQs & mock tests" },
];

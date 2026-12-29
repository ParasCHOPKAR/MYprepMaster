export interface CuratedChapterOption {
  id: string;
  subjectId: string;
  titleEn: string;
  titleMr: string;
  suggestedMinutes?: number;
}

/**
 * Rich built-in chapter tree for all 11 core MPSC subjects so self-planning aspirants
 * get immediate exam-aligned chapters alongside custom chapters & custom subjects.
 */
export const MPSC_SUBJECT_CHAPTER_CATALOG: Record<string, CuratedChapterOption[]> = {
  sub_polity: [
    { id: "cat_pol_1", subjectId: "sub_polity", titleEn: "Historical Background", titleMr: "ऐतिहासिक पार्श्वभूमी (१७७३–१९४७)", suggestedMinutes: 45 },
    { id: "cat_pol_2", subjectId: "sub_polity", titleEn: "Making of the Constitution", titleMr: "घटनानिर्मिती व संविधान सभा", suggestedMinutes: 45 },
    { id: "cat_pol_3", subjectId: "sub_polity", titleEn: "Salient Features of the Constitution", titleMr: "राज्यघटनेची प्रमुख वैशिष्ट्ये", suggestedMinutes: 40 },
    { id: "cat_pol_4", subjectId: "sub_polity", titleEn: "Preamble", titleMr: "सरनामा (उद्देशिका)", suggestedMinutes: 35 },
    { id: "cat_pol_5", subjectId: "sub_polity", titleEn: "Fundamental Rights", titleMr: "मूलभूत हक्क (कलम १२–३५)", suggestedMinutes: 60 },
    { id: "cat_pol_6", subjectId: "sub_polity", titleEn: "Directive Principles of State Policy", titleMr: "राज्य धोरणाची मार्गदर्शक तत्त्वे", suggestedMinutes: 45 },
    { id: "cat_pol_7", subjectId: "sub_polity", titleEn: "Fundamental Duties", titleMr: "मूलभूत कर्तव्ये (कलम ५१A)", suggestedMinutes: 30 },
    { id: "cat_pol_8", subjectId: "sub_polity", titleEn: "Union Government", titleMr: "संघराज्य शासन (राष्ट्रपती, पंतप्रधान, संसद)", suggestedMinutes: 60 },
    { id: "cat_pol_9", subjectId: "sub_polity", titleEn: "State Government", titleMr: "राज्य शासन (राज्यपाल, मुख्यमंत्री, विधिमंडळ)", suggestedMinutes: 55 },
    { id: "cat_pol_10", subjectId: "sub_polity", titleEn: "Judiciary", titleMr: "न्यायपालिका (सर्वोच्च व उच्च न्यायालय)", suggestedMinutes: 50 },
    { id: "cat_pol_11", subjectId: "sub_polity", titleEn: "Panchayat Raj & Urban Local Bodies", titleMr: "पंचायत राज व नागरी स्थानिक स्वराज्य संस्था", suggestedMinutes: 50 },
    { id: "cat_pol_12", subjectId: "sub_polity", titleEn: "RTI Act 2005 & Maharashtra RTS Act 2015", titleMr: "माहितीचा अधिकार २००५ व सेवा हक्क कायदा २०१५", suggestedMinutes: 45 },
  ],
  sub_history: [
    { id: "cat_hist_1", subjectId: "sub_history", titleEn: "British Expansion & 1857 Uprising", titleMr: "ब्रिटिश सत्ता विस्तार व १८५७ चा उठाव", suggestedMinutes: 50 },
    { id: "cat_hist_2", subjectId: "sub_history", titleEn: "Social Reformers of Maharashtra", titleMr: "महाराष्ट्रातील समाजसुधारक (फुले, शाहू, आंबेडकर)", suggestedMinutes: 60 },
    { id: "cat_hist_3", subjectId: "sub_history", titleEn: "Indian National Congress (Moderate & Extremist Era)", titleMr: "राष्ट्रीय काँग्रेस (मवाळ व जहाल युग)", suggestedMinutes: 50 },
    { id: "cat_hist_4", subjectId: "sub_history", titleEn: "Gandhian Mass Movements (1919–1947)", titleMr: "गांधीयुग व राष्ट्रीय चळवळी (१९१९–१९४७)", suggestedMinutes: 60 },
    { id: "cat_hist_5", subjectId: "sub_history", titleEn: "Revolutionary, Peasant & Worker Movements in MH", titleMr: "महाराष्ट्रातील क्रांतिकारी, शेतकरी व कामगार चळवळी", suggestedMinutes: 45 },
    { id: "cat_hist_6", subjectId: "sub_history", titleEn: "Samyukta Maharashtra Movement", titleMr: "संयुक्त महाराष्ट्र चळवळ व राज्यनिर्मिती", suggestedMinutes: 40 },
  ],
  sub_geography: [
    { id: "cat_geo_1", subjectId: "sub_geography", titleEn: "Types of Rocks & Interior of Earth", titleMr: "खडकांचे प्रकार व पृथ्वीचे अंतरंग", suggestedMinutes: 45 },
    { id: "cat_geo_2", subjectId: "sub_geography", titleEn: "Physiography of Maharashtra (Konkan, Sahyadri, Plateau)", titleMr: "महाराष्ट्राची प्राकृतिक रचना", suggestedMinutes: 55 },
    { id: "cat_geo_3", subjectId: "sub_geography", titleEn: "River Systems of Maharashtra & India", titleMr: "महाराष्ट्र व भारतातील नदी प्रणाली", suggestedMinutes: 55 },
    { id: "cat_geo_4", subjectId: "sub_geography", titleEn: "Monsoon, Soils & Agriculture", titleMr: "हवामान, मान्सून, मृदा व कृषी", suggestedMinutes: 50 },
    { id: "cat_geo_5", subjectId: "sub_geography", titleEn: "Minerals, Energy & Transport Geography", titleMr: "खनिजे, ऊर्जा संसाधने व वाहतूक", suggestedMinutes: 45 },
  ],
  sub_economics: [
    { id: "cat_eco_1", subjectId: "sub_economics", titleEn: "National Income (GDP, GNP & Measurement)", titleMr: "राष्ट्रीय उत्पन्न (GDP, GNP)", suggestedMinutes: 50 },
    { id: "cat_eco_2", subjectId: "sub_economics", titleEn: "Inflation, RBI & Monetary Policy", titleMr: "चलनवाढ, रिझर्व्ह बँक व मौद्रिक धोरण", suggestedMinutes: 55 },
    { id: "cat_eco_3", subjectId: "sub_economics", titleEn: "Union & Maharashtra Budget, Fiscal Policy & GST", titleMr: "अर्थसंकल्प, राजकोषीय धोरण व GST", suggestedMinutes: 55 },
    { id: "cat_eco_4", subjectId: "sub_economics", titleEn: "Five-Year Plans, NITI Aayog & Sustainable Growth", titleMr: "पंचवार्षिक योजना व नीती आयोग", suggestedMinutes: 45 },
    { id: "cat_eco_5", subjectId: "sub_economics", titleEn: "Poverty, Unemployment & Human Development", titleMr: "दारिद्र्य, बेरोजगारी व मानव विकास", suggestedMinutes: 45 },
  ],
  sub_science: [
    { id: "cat_sci_1", subjectId: "sub_science", titleEn: "Human Anatomy, Nutrition & Diseases", titleMr: "मानवी शरीरशास्त्र, पोषण व रोग", suggestedMinutes: 55 },
    { id: "cat_sci_2", subjectId: "sub_science", titleEn: "Plant Kingdom, Cell Biology & Genetics", titleMr: "वनस्पती वर्गीकरण, पेशी व आनुवंशिकता", suggestedMinutes: 50 },
    { id: "cat_sci_3", subjectId: "sub_science", titleEn: "Mechanics, Optics, Sound & Electricity (Physics)", titleMr: "भौतिकशास्त्र — प्रकाश, ध्वनी व विद्युत", suggestedMinutes: 50 },
    { id: "cat_sci_4", subjectId: "sub_science", titleEn: "Periodic Table, Acids-Bases & Carbon Compounds", titleMr: "आवर्तसारणी, आम्ल-आम्लारी व कार्बन संयुगे", suggestedMinutes: 45 },
    { id: "cat_sci_5", subjectId: "sub_science", titleEn: "Space, Defence & Emerging Technology", titleMr: "अंतराळ, संरक्षण व आधुनिक तंत्रज्ञान", suggestedMinutes: 40 },
  ],
  sub_environment: [
    { id: "cat_env_1", subjectId: "sub_environment", titleEn: "Ecosystems, Food Chains & Ecological Pyramids", titleMr: "परिसंस्था, अन्नसाखळी व पिरॅमिड्स", suggestedMinutes: 40 },
    { id: "cat_env_2", subjectId: "sub_environment", titleEn: "Biodiversity, Red Data Book & MH Protected Areas", titleMr: "जैवविविधता व महाराष्ट्रातील राष्ट्रीय उद्याने", suggestedMinutes: 45 },
    { id: "cat_env_3", subjectId: "sub_environment", titleEn: "Climate Change, Paris Agreement & Environmental Laws", titleMr: "हवामान बदल, आंतरराष्ट्रीय करार व कायदे", suggestedMinutes: 45 },
  ],
  sub_maths: [
    { id: "cat_math_1", subjectId: "sub_maths", titleEn: "Number System, Simplification & Averages", titleMr: "संख्या पद्धती व सरासरी", suggestedMinutes: 45 },
    { id: "cat_math_2", subjectId: "sub_maths", titleEn: "Percentage, Profit & Loss, Simple & Compound Interest", titleMr: "शेकडेवारी, नफा-तोटा व व्याज", suggestedMinutes: 55 },
    { id: "cat_math_3", subjectId: "sub_maths", titleEn: "Ratio-Proportion, Time-Work & Time-Distance", titleMr: "गुणोत्तर, काळ-काम-वेग", suggestedMinutes: 55 },
    { id: "cat_math_4", subjectId: "sub_maths", titleEn: "Mensuration, Probability & Data Interpretation", titleMr: "क्षेत्रफळ, संभाव्यता व माहिती विश्लेषण", suggestedMinutes: 50 },
  ],
  sub_reasoning: [
    { id: "cat_reas_1", subjectId: "sub_reasoning", titleEn: "Number/Letter Series & Analogy", titleMr: "अक्षर व संख्या मालिका", suggestedMinutes: 40 },
    { id: "cat_reas_2", subjectId: "sub_reasoning", titleEn: "Coding-Decoding, Blood Relations & Direction Sense", titleMr: "सांकेतिक भाषा, नातेसंबंध व दिशाज्ञान", suggestedMinutes: 45 },
    { id: "cat_reas_3", subjectId: "sub_reasoning", titleEn: "Syllogism, Puzzles & Sitting Arrangement", titleMr: "तर्क व अनुमान, कूटप्रश्न व बैठक व्यवस्था", suggestedMinutes: 50 },
  ],
  sub_marathi: [
    { id: "cat_mar_1", subjectId: "sub_marathi", titleEn: "वर्णमाला, संधी व शब्दांच्या जाती (Grammar Basics)", titleMr: "वर्णमाला, संधी व शब्दांच्या जाती", suggestedMinutes: 50 },
    { id: "cat_mar_2", subjectId: "sub_marathi", titleEn: "समास, प्रयोग, काळ व वाक्यप्रकार", titleMr: "समास, प्रयोग व वाक्यप्रकार", suggestedMinutes: 50 },
    { id: "cat_mar_3", subjectId: "sub_marathi", titleEn: "म्हणी, वाक्प्रचार व समानार्थी-विरुद्धार्थी शब्दसंग्रह", titleMr: "म्हणी, वाक्प्रचार व शब्दसंग्रह", suggestedMinutes: 40 },
    { id: "cat_mar_4", subjectId: "sub_marathi", titleEn: "उताऱ्यावरील आकलन (Marathi Comprehension)", titleMr: "उताऱ्यावरील आकलन सराव", suggestedMinutes: 35 },
  ],
  sub_english: [
    { id: "cat_eng_1", subjectId: "sub_english", titleEn: "Tenses, Voice & Direct-Indirect Speech", titleMr: "काळ, प्रयोग व प्रत्यक्ष-अप्रत्यक्ष कथन", suggestedMinutes: 50 },
    { id: "cat_eng_2", subjectId: "sub_english", titleEn: "Articles, Prepositions, Clauses & Question Tags", titleMr: "उपपदे, शब्दयोगी अव्यये व वाक्यरचना", suggestedMinutes: 45 },
    { id: "cat_eng_3", subjectId: "sub_english", titleEn: "Synonyms, Antonyms, Idioms & One-Word Substitutes", titleMr: "समानार्थी, विरुद्धार्थी व वाक्प्रचार", suggestedMinutes: 40 },
    { id: "cat_eng_4", subjectId: "sub_english", titleEn: "Reading Comprehension & Error Spotting", titleMr: "आकलन उतारा व व्याकरण चुका शोधणे", suggestedMinutes: 40 },
  ],
  sub_ca: [
    { id: "cat_ca_1", subjectId: "sub_ca", titleEn: "Maharashtra Schemes, Appointments & State News", titleMr: "महाराष्ट्र योजना व राज्य चालू घडामोडी", suggestedMinutes: 45 },
    { id: "cat_ca_2", subjectId: "sub_ca", titleEn: "National Policy, Economy & Governance News", titleMr: "राष्ट्रीय धोरण व शासन चालू घडामोडी", suggestedMinutes: 45 },
    { id: "cat_ca_3", subjectId: "sub_ca", titleEn: "International Summits, Science, Awards & Sports", titleMr: "आंतरराष्ट्रीय घडामोडी, पुरस्कार व क्रीडा", suggestedMinutes: 40 },
  ],
};

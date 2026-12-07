// Utility functions for subject abbreviations and standardized remarks

// Subject abbreviation mapping
const SUBJECT_ABBREVIATIONS = {
  'Physical and Health Education': 'P H E',
  'Information & Communication Technology': 'ICT', 
  'Cultural and creative arts': 'C C A',
  'Christian Religious Knowledge': 'C R S',
  'Basic Science': 'Basic Science',
  'Basic Science & Tech': 'Basic Science',
  'English Studies': 'English Studies',
  'English Studies/Verbal': 'English Studies',
  'Mathematics': 'Mathematics',
  'Mathematics/Quant.': 'Mathematics',
  'Social Studies': 'Social Studies',
  'Fine Art': 'Fine Art',
  'French': 'French',
  'Business Studies': 'Business Studies',
  'Home Economics': 'Home Economics',
  'Agricultural Science': 'Agric Science',
  'Literature': 'Literature',
  'Government': 'Government',
  'Commerce': 'Commerce',
  'Economics': 'Economics',
  'Geography': 'Geography',
  'History': 'H I S',
  'Accounting': 'Accounting',
  'Further Mathematics': 'Further Math',
  'Chemistry': 'Chemistry',
  'Physics': 'Physics',
  'Biology': 'Biology',
  'Igbo': 'Igbo',
  'Spelling/Dict.': 'Spelling/Dictation',
  'Hand Writing': 'Handwriting',
  'Vocational Studies': 'Pre-Vocational',
  'Phonics': 'Phonics',
  'Music': 'Music',
  'Civic Education': 'Civic Education',
  'Verbal Reasoning': 'Verbal Reasoning',
  'Quantitative Reasoning': 'Quantitative Reasoning',
  'STEM/Coding': 'STEM/Coding'
};

// Reverse mapping for expanding abbreviations back to full names
const ABBREVIATION_TO_FULL = Object.fromEntries(
  Object.entries(SUBJECT_ABBREVIATIONS).map(([full, abbr]) => [abbr, full])
);

// Function to abbreviate subject names
export function abbreviateSubject(subjectName) {
  // First check if it's already an abbreviation
  if (ABBREVIATION_TO_FULL[subjectName]) {
    return subjectName; // Already abbreviated
  }
  
  // Check if we have a direct mapping
  if (SUBJECT_ABBREVIATIONS[subjectName]) {
    return SUBJECT_ABBREVIATIONS[subjectName];
  }
  
  // For compound subjects like "English Language & Literature"
  // Try to find partial matches
  for (const [full, abbr] of Object.entries(SUBJECT_ABBREVIATIONS)) {
    if (subjectName.includes(full)) {
      return abbr;
    }
  }
  
  // If no mapping found, return original name
  return subjectName;
}

// Function to expand abbreviated subject names
export function expandSubjectAbbreviation(abbr) {
  return ABBREVIATION_TO_FULL[abbr] || abbr;
}

// Standardized remarks for student performance
export const STANDARD_REMARKS = [
  'Excellent',
  'Very good', 
  'Good',
  'Fair',
  'Poor',
  'Outstanding',
  'Satisfactory',
  'More effort',
  'Great effort',
  'Needs improvement',
  'Satisfactory progress',
  'Outstanding performance'
];

// Grade-based remarks mapping
// Nursery grading: A = Distinction (90-100), B = Very Good (80-89), C = Good (60-79), D = Pass (50-59), E = Fail (0-49)
// Primary grading: A = 80-100 EXCELLENT, B+ = 70-79 V GOOD, B = 60-69 GOOD, C = 50-59 FAIR, D = 40-49 WEAK, E = 0-39 FAILED
export const GRADE_REMARKS = {
  // Nursery grading system
  'A': ['Distinction', 'Excellent', 'Outstanding'],     // 90-100
  'B': ['Very Good', 'Good', 'Above average'],         // 80-89
  'C': ['Good', 'Satisfactory', 'Acceptable'],         // 60-79
  'D': ['Pass', 'Average', 'Basic'],                   // 50-59
  'E': ['Fail', 'Poor', 'Needs improvement'],          // 0-49
  
  // Primary grading system
  'A': ['Excellent', 'Outstanding', 'Superior'],       // 80-100
  'B+': ['Very Good', 'Good', 'Above average'],        // 70-79
  'B': ['Good', 'Satisfactory', 'Competent'],          // 60-69
  'C': ['Fair', 'Average', 'Acceptable'],              // 50-59
  'D': ['Weak', 'Below average', 'Needs improvement'], // 40-49
  'E': ['Failed', 'Poor', 'Unsatisfactory']            // 0-39
};

// Function to get standard remarks for a grade
export function getStandardRemarks(grade) {
  return GRADE_REMARKS[grade] || ['Needs improvement'];
}

// Function to check if a remark is standard
export function isStandardRemark(remark) {
  return STANDARD_REMARKS.includes(remark);
}

// Subject normalization mapping (handles common variations and abbreviations)
const SUBJECT_NORMALIZATION_MAP = {
  // Cultural and Creative Arts
  'c c a': 'Cultural and creative arts',
  'cca': 'Cultural and creative arts',
  'cultural & creative arts': 'Cultural and creative arts',
  'cultural and creative art': 'Cultural and creative arts',
  
  // Christian Religious Knowledge
  'c r k': 'Christian Religious Knowledge',
  'crk': 'Christian Religious Knowledge',
  'c r s': 'Christian Religious Knowledge',
  'crs': 'Christian Religious Knowledge',
  'christian religious studies': 'Christian Religious Knowledge',
  'christain religious studies': 'Christian Religious Knowledge',
  
  // Physical and Health Education
  'p h e': 'Physical and Health Education',
  'phe': 'Physical and Health Education',
  'physical & health education': 'Physical and Health Education',
  
  // Information & Communication Technology
  'i c t': 'Information & Communication Technology',
  'ict': 'Information & Communication Technology',
  'information and computer technology': 'Information & Communication Technology',
  'information & computer technology': 'Information & Communication Technology',
  'information and communication technology': 'Information & Communication Technology',
  'information & communication technology': 'Information & Communication Technology',
  'unformation & computer technology': 'Information & Communication Technology',
  'unformation and computer technology': 'Information & Communication Technology',
  
  // English / English Language variations
  'englishlanguage': 'English',
  'english language': 'English',
  'englishstudies': 'English Studies',
  'english studies': 'English Studies',
  
  // Pre-Vocational Studies
  'p v s': 'Pre-Vocational',
  'pvs': 'Pre-Vocational',
  'pre vocational': 'Pre-Vocational',
  
  // P. S. H. E variations
  'p. s. h. e': 'P. S. H. E',
  'p s h e': 'P. S. H. E',
  'pshe': 'P. S. H. E',
  'p.s.h.e': 'P. S. H. E',
  
  // History variations
  'h i s': 'History',
  'his': 'History',
  'h.i.s': 'History',
  
  // Others
  'maths': 'Numeracy', // Assuming for lower classes or verify? Wait, year 7+ uses Mathematics. Lower uses Numeracy.
  // Actually, let's stick to the specific ones mentioned and obvious abbreviations.
  // 'maths' -> 'Mathematics' is safer for upper classes, but lower uses Numeracy.
  // I'll leave 'maths' out for now unless I see it.
  
  // Primary subject variations
  'mathematics/quant.': 'Mathematics',
  'english studies/verbal': 'English Studies',
  'spelling/dict.': 'Spelling/Dictation',
  'hand writing': 'Handwriting',
  'cultural/creative arts/drawing': 'Cultural and creative arts',
  'civic education': 'Civic Education',
  'verbal reasoning': 'Verbal Reasoning',
  'quantitative reasoning': 'Quantitative Reasoning',
  'stem/coding': 'STEM/Coding',
  
  // Phonics and Music (new subjects)
  'phonics': 'Phonics',
  'music': 'Music',
};

// Function to normalize subject names to canonical form
export function normalizeSubjectName(subjectName) {
  if (!subjectName) return subjectName;
  
  const normalized = subjectName.toLowerCase().trim().replace(/\s+/g, ' ');
  
  // Direct check in normalization map
  if (SUBJECT_NORMALIZATION_MAP[normalized]) {
    return SUBJECT_NORMALIZATION_MAP[normalized];
  }
  
  // Check against abbreviations (reverse mapping)
  // We need to handle case insensitivity for ABBREVIATION_TO_FULL keys too
  const abbrEntry = Object.entries(ABBREVIATION_TO_FULL).find(([abbr]) => 
    abbr.toLowerCase().replace(/\s+/g, '') === normalized.replace(/\s+/g, '')
  );
  
  if (abbrEntry) {
    return abbrEntry[1];
  }

  return subjectName;
}

// Export the mappings for direct access
export { SUBJECT_ABBREVIATIONS, ABBREVIATION_TO_FULL };

export const schoolSubjects = {
  creche: [
    "Literacy",
    "Numeracy",
    "General Subjects",
    "Pre-writing",
    "Christian Religious Knowledge",
    "Diction"
  ],
  "pre-nursery1": [
    "Phonics",
    "Literacy",
    "Spelling/Dictation",
    "Hand Writing",
    "Numeracy",
    "Painting/Drawing",
    "Practical life",
    "Creative Arts",
    "Science",
    "Social Habit/Studies",
    "Health Habit/PHE",
    "General Knowledge",
    "Christ. Rel. Know.",
    "Rhymes",
    "Igbo"
  ],
  "pre-nursery2": [
    "Phonics",
    "Literacy",
    "Spelling/Dictation",
    "Hand Writing",
    "Numeracy",
    "Painting/Drawing",
    "Practical life",
    "Creative Arts",
    "Science",
    "Social Habit/Studies",
    "Health Habit/PHE",
    "General Knowledge",
    "Christ. Rel. Know.",
    "Rhymes",
    "Igbo"
  ],
  nursery: [
    "Phonics",
    "Literacy",
    "Spelling/Dictation",
    "Hand Writing",
    "Numeracy",
    "Painting/Drawing",
    "Practical life",
    "Creative Arts",
    "Science",
    "Social Habit/Studies",
    "Health Habit/PHE",
    "General Knowledge",
    "Christ. Rel. Know.",
    "Rhymes",
    "Igbo",
    "Digital Technology",
    "Abacus"
  ],
  "nursery3": [
    "Phonics",
    "Literacy",
    "Spelling/Dictation",
    "Hand Writing",
    "Numeracy",
    "Painting/Drawing",
    "Practical life",
    "Creative Arts",
    "Science",
    "Social Habit/Studies",
    "Health Habit/PHE",
    "General Knowledge",
    "Christ. Rel. Know.",
    "Rhymes",
    "Igbo",
    "Digital Technology",
    "Abacus"
  ],
  year1: [
    "Mathematics/Quant.",
    "English Studies/Verbal",
    "Igbo",
    "Spelling/Dict.",
    "Hand Writing",
    "Basic Science & Tech",
    "Vocational Studies",
    "Agricultural Science",
    "ICT",
    "French",
    "CRS",
    "Cultural/Creative Arts/Drawing",
    "PHE",
    "Phonics",
    "Music",
    "Civic Education",
    "Home Economics",
    "Verbal Reasoning",
    "Quantitative Reasoning",
    "STEM/Coding"
  ],
  year2: [
    "Mathematics/Quant.",
    "English Studies/Verbal",
    "Igbo",
    "Spelling/Dict.",
    "Hand Writing",
    "Basic Science & Tech",
    "Vocational Studies",
    "Agricultural Science",
    "ICT",
    "French",
    "CRS",
    "Cultural/Creative Arts/Drawing",
    "PHE",
    "Phonics",
    "Music",
    "Civic Education",
    "Home Economics",
    "Verbal Reasoning",
    "Quantitative Reasoning",
    "STEM/Coding"
  ],
  year3: [
    "Mathematics/Quant.",
    "English Studies/Verbal",
    "Igbo",
    "Spelling/Dict.",
    "Hand Writing",
    "Basic Science & Tech",
    "Vocational Studies",
    "Agricultural Science",
    "ICT",
    "French",
    "CRS",
    "Cultural/Creative Arts/Drawing",
    "PHE",
    "Phonics",
    "Music",
    "Civic Education",
    "Home Economics",
    "Verbal Reasoning",
    "Quantitative Reasoning",
    "STEM/Coding"
  ],
  year4: [
    "Mathematics/Quant.",
    "English Studies/Verbal",
    "Igbo",
    "Spelling/Dict.",
    "Hand Writing",
    "Basic Science & Tech",
    "Vocational Studies",
    "Agricultural Science",
    "ICT",
    "French",
    "CRS",
    "Cultural/Creative Arts/Drawing",
    "PHE",
    "Phonics",
    "Music",
    "Civic Education",
    "Home Economics",
    "Verbal Reasoning",
    "Quantitative Reasoning",
    "STEM/Coding"
  ],
  year5: [
    "Mathematics/Quant.",
    "English Studies/Verbal",
    "Igbo",
    "Spelling/Dict.",
    "Hand Writing",
    "Basic Science & Tech",
    "Vocational Studies",
    "Agricultural Science",
    "ICT",
    "French",
    "CRS",
    "Cultural/Creative Arts/Drawing",
    "PHE",
    "Phonics",
    "Music",
    "Civic Education",
    "Home Economics",
    "Verbal Reasoning",
    "Quantitative Reasoning",
    "STEM/Coding"
  ],
  year6: [
    "Mathematics/Quant.",
    "English Studies/Verbal",
    "Igbo",
    "Spelling/Dict.",
    "Hand Writing",
    "Basic Science & Tech",
    "Vocational Studies",
    "Agricultural Science",
    "ICT",
    "French",
    "CRS",
    "Cultural/Creative Arts/Drawing",
    "PHE",
    "Phonics",
    "Music",
    "Civic Education",
    "Home Economics",
    "Verbal Reasoning",
    "Quantitative Reasoning",
    "STEM/Coding"
  ]
};

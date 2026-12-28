// Starting content, used only when the database is empty. After that, edit everything at /admin.
export const SECTION_TITLES = {
  about: 'About me',
  learning: 'Currently learning',
  skills: 'Skills and focus areas',
  tools: 'Tools',
  projects: 'Projects',
  writing: 'Write-ups and case studies',
  journey: 'Journey',
  certificates: 'Certificates',
  achievements: 'Achievements',
  recommendations: 'Recommendations',
  contact: 'Get in touch',
};

export const defaultContent = {
  profile: {
    name: 'Ravi Raj',
    role: 'Aspiring Cybersecurity Analyst',
    tagline: 'I want to help organizations understand their risks and stay secure.',
    status: '2nd-year CSE student',
    location: '',
    photo: '/uploads/ravi-raj.webp',
    resume: '',
    about:
      "I'm a second-year Computer Science and Engineering student working towards a career as a cybersecurity analyst.\n\nI'm also interested in business analysis: understanding how an organization works is the first step to securing it.",
    email: '',
    links: [
      { label: 'GitHub', url: 'https://github.com/devrazzavi' },
      { label: 'LinkedIn', url: '' },
    ],
  },
  site: { title: 'Ravi Raj | Portfolio', contactButton: 'Contact me', resumeButton: 'Résumé', footer: '' },
  appearance: { accent: '#22c55e', animations: true, terminal: true },
  sections: Object.fromEntries(Object.entries(SECTION_TITLES).map(([key, title]) => [key, { title, show: true }])),
  order: Object.keys(SECTION_TITLES),
  skills: [
    { group: 'Cybersecurity', items: 'Security fundamentals, Securing organizations' },
    { group: 'Business', items: 'Business analysis' },
    { group: 'Study', items: 'Computer Science and Engineering' },
  ],
  // Lists below start empty on purpose: a section appears once it has something real in it.
  tools: [],
  learning: [],
  projects: [],
  posts: [],
  journey: [{ title: 'B.Tech, Computer Science and Engineering', place: '', period: '2nd year', details: '' }],
  certificates: [],
  achievements: [],
  recommendations: [],
  custom: [],
};

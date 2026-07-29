/* ═══════════════════════════════════════════════════════════════════════════
   PROJECT DATA
   Single source of truth. Previously this array lived inside script.js and was
   then copied into a second `mobileProjects` array for the duplicate mobile
   section — both the copy and the duplicate section are gone.
   ═══════════════════════════════════════════════════════════════════════════ */

const TAG_COLORS = {
  Fullstack:   'var(--torch-500)',
  'Node.js':   'var(--grass)',
  'Express.js': 'var(--grass)',
  Express:     'var(--grass)',
  MongoDB:     'var(--grass)',
  Mongoose:    'var(--grass)',
  MySQL:       'var(--lapis)',
  JWT:         'var(--redstone)',
  Postman:     'var(--redstone)',
  Security:    'var(--redstone)',
  React:       'var(--diamond)',
};

const projects = [
  {
    title: 'DeadDrop',
    tagline: 'Anonymous, self-destructing messages',
    images: [
      { src: 'DeadDrop1.png', w: 1333, h: 835 },
      { src: 'DeadDrop2.png', w: 956,  h: 547 },
    ],
    tags: ['Fullstack', 'Express.js', 'Node.js', 'MongoDB', 'Security'],
    description:
      'A minimal anonymous messaging service. Messages are encrypted, never stored permanently, and vanish the moment they are read.',
    keyFeatures: [
      '256-bit AES encryption with QR-code key sharing across web and mobile.',
      '100% message deletion on retrieval — genuinely one-time delivery.',
      'No login or signup at all, cutting stored user metadata by over 95%.',
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/VanshTheJudged?tab=repositories' },
    ],
  },
  {
    title: 'Real Estate API',
    tagline: 'RESTful backend for property listings',
    images: [
      { src: 'Realmg1.jpg', w: 720, h: 405 },
      { src: 'Realmg2.jpg', w: 720, h: 405 },
    ],
    tags: ['Node.js', 'Express.js', 'MongoDB', 'Mongoose', 'JWT', 'Postman'],
    description:
      'A scalable REST backend for real estate listings, built on Node, Express and MongoDB. Agents and users get full CRUD over properties, with filtering, search and pagination designed to hold up as the dataset grows.',
    keyFeatures: [
      'Full CRUD for listings with thorough validation and error handling.',
      'Advanced filtering and search by location and price range.',
      'JWT authentication with role-based access control.',
      'Pagination and sorting throughout for efficient data access.',
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/VanshTheJudged?tab=repositories' },
    ],
  },
  {
    title: 'Hospital Management System',
    tagline: 'Built for Smart India Hackathon',
    images: [
      { src: 'Hospital1.png', w: 1894, h: 947 },
      { src: 'Hospital2.png', w: 1893, h: 950 },
    ],
    tags: ['Fullstack', 'MySQL', 'Node.js'],
    description:
      'An all-in-one platform digitising hospital workflows: patient registration, OPD queues, bed allocation, doctor scheduling and medicine stock. Built during the Smart India Hackathon and placed 7th in the DTU inter-college round.',
    keyFeatures: [
      'Patient registration and appointment scheduling.',
      'Live bed-availability dashboard.',
      'Admin module for hospital staff.',
      'Medicine stock tracking with low-inventory alerts.',
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/VanshTheJudged?tab=repositories' },
    ],
  },
];

// Demo marketplace seed (fictional people and organisations). In production these come from
// Firestore collections that mentors and partner organisations fill in via the partner cabinet.
const H = 3600000, D = 24 * H;
const now = Date.now();
const at = (days, hour) => { const d = new Date(now + days * D); d.setHours(hour, 0, 0, 0); return d.getTime(); };
const T = (uz, ru, en) => ({ uz, ru, en });

export const MENTORS = [
  { id: 'm1', name: 'Dilshod Rahimov', role: T('Senior Backend muhandis', 'Senior Backend-инженер', 'Senior Backend Engineer'), org: 'Silk Code Labs', rating: 4.9, students: 1240, skills: ['Node.js', 'SQL', 'Docker'], color: '#1d54c4' },
  { id: 'm2', name: 'Malika Yusupova', role: T('ML muhandis, PhD', 'ML-инженер, PhD', 'ML Engineer, PhD'), org: 'Amu AI', rating: 4.8, students: 860, skills: ['Machine Learning', 'Python', 'LLM / RAG'], color: '#8b3fd1' },
  { id: 'm3', name: 'Javohir Toshpulatov', role: T('Lead Product Designer', 'Ведущий продуктовый дизайнер', 'Lead Product Designer'), org: 'Chorsu Studio', rating: 4.9, students: 640, skills: ['UI/UX', 'Graphic Design'], color: '#c99a36' },
  { id: 'm4', name: 'Nodira Karimova', role: T('Moliya tahlilchisi, CFA', 'Финансовый аналитик, CFA', 'Financial Analyst, CFA'), org: 'Orient Capital', rating: 4.7, students: 520, skills: ['Finance', 'Data Analysis'], color: '#0f8a6a' },
  { id: 'm5', name: 'Sardor Aliyev', role: T('Frontend Team Lead', 'Frontend тимлид', 'Frontend Team Lead'), org: 'Fergana Soft', rating: 4.8, students: 980, skills: ['React', 'TypeScript', 'JavaScript'], color: '#0e7490' },
  { id: 'm6', name: 'Kamola Ergasheva', role: T('IELTS 8.5, metodist', 'IELTS 8.5, методист', 'IELTS 8.5 instructor'), org: 'Ilm Academy', rating: 4.9, students: 2100, skills: ['English', 'Communication'], color: '#d14b3f' }
];

export const LESSONS = [
  { id: 'l1', mentorId: 'm5', title: T('React: real loyiha 0 dan deploygacha', 'React: реальный проект от 0 до деплоя', 'React: a real project from zero to deploy'), start: at(0, 19), duration: 90, price: 49000, seats: 60, enrolled: 41, level: 'junior', skills: ['React', 'JavaScript'] },
  { id: 'l2', mentorId: 'm2', title: T("RAG va LLM ilovalar: amaliy master-klass", 'RAG и LLM-приложения: практический мастер-класс', 'RAG and LLM apps: hands-on masterclass'), start: at(1, 20), duration: 120, price: 79000, seats: 40, enrolled: 33, level: 'middle', skills: ['LLM / RAG', 'Python'] },
  { id: 'l3', mentorId: 'm1', title: T('SQL indekslar va so\'rov optimizatsiyasi', 'Индексы SQL и оптимизация запросов', 'SQL indexes and query optimization'), start: at(2, 19), duration: 90, price: 39000, seats: 80, enrolled: 52, level: 'junior', skills: ['SQL'] },
  { id: 'l4', mentorId: 'm3', title: T('Figma: portfolio uchun kuchli case study', 'Figma: сильный кейс для портфолио', 'Figma: a strong portfolio case study'), start: at(3, 18), duration: 75, price: 45000, seats: 50, enrolled: 18, level: 'junior', skills: ['UI/UX'] },
  { id: 'l5', mentorId: 'm6', title: T('IELTS Speaking: 7+ ball strategiyasi', 'IELTS Speaking: стратегия на 7+', 'IELTS Speaking: strategy for 7+'), start: at(1, 18), duration: 60, price: 0, seats: 200, enrolled: 164, level: 'all', skills: ['English'] },
  { id: 'l6', mentorId: 'm4', title: T('Excel va moliyaviy modellashtirish', 'Excel и финансовое моделирование', 'Excel and financial modelling'), start: at(5, 19), duration: 90, price: 59000, seats: 40, enrolled: 12, level: 'junior', skills: ['Finance', 'Data Analysis'] },
  { id: 'l7', mentorId: 'm1', title: T('Docker va CI/CD: jamoaviy ish', 'Docker и CI/CD: командная работа', 'Docker and CI/CD for teams'), start: at(7, 20), duration: 90, price: 49000, seats: 60, enrolled: 9, level: 'middle', skills: ['Docker', 'Git'] },
  { id: 'l8', mentorId: 'm2', title: T("ML intervyuga tayyorgarlik (bepul)", 'Подготовка к ML-собеседованию (бесплатно)', 'ML interview prep (free)'), start: at(-1, 19), duration: 60, price: 0, seats: 300, enrolled: 300, level: 'all', skills: ['Machine Learning'], recording: true }
];

export const ORGS = [
  { id: 'o1', name: 'Silk Code Labs', city: 'Toshkent', tier: 'premium' },
  { id: 'o2', name: 'Registon Analytics', city: 'Toshkent', tier: 'standard' },
  { id: 'o3', name: 'Amu AI', city: 'Samarqand', tier: 'premium' },
  { id: 'o4', name: 'Chorsu Studio', city: 'Toshkent', tier: 'basic' },
  { id: 'o5', name: 'Orient Capital', city: 'Toshkent', tier: 'standard' },
  { id: 'o6', name: 'Ilm Platform', city: 'Remote', tier: 'basic' }
];

export const INTERNSHIPS = [
  { id: 'i1', orgId: 'o1', title: T('Frontend stajirovka (React)', 'Стажировка Frontend (React)', 'Frontend internship (React)'), paid: true, stipend: 3000000, months: 3, seats: 6, applicants: 48, format: 'office', skills: ['React', 'JavaScript', 'Git'], deadline: at(10, 23), hire: true },
  { id: 'i2', orgId: 'o2', title: T('Data Analyst amaliyoti', 'Практика Data Analyst', 'Data Analyst internship'), paid: true, stipend: 2500000, months: 2, seats: 4, applicants: 31, format: 'hybrid', skills: ['SQL', 'Data Analysis', 'Python'], deadline: at(6, 23), hire: true },
  { id: 'i3', orgId: 'o3', title: T('ML Research Intern', 'ML Research стажёр', 'ML Research Intern'), paid: true, stipend: 4000000, months: 4, seats: 2, applicants: 67, format: 'remote', skills: ['Machine Learning', 'Python', 'Mathematics'], deadline: at(14, 23), hire: true },
  { id: 'i4', orgId: 'o4', title: T('UI/UX dizayn amaliyoti', 'Практика UI/UX-дизайна', 'UI/UX design internship'), paid: false, stipend: 0, months: 2, seats: 5, applicants: 22, format: 'office', skills: ['UI/UX', 'Graphic Design'], deadline: at(9, 23), hire: false },
  { id: 'i5', orgId: 'o5', title: T('Moliya bo\'limida yozgi amaliyot', 'Летняя практика в финансовом отделе', 'Summer finance internship'), paid: false, stipend: 0, months: 1, seats: 10, applicants: 40, format: 'office', skills: ['Finance', 'English'], deadline: at(20, 23), hire: false },
  { id: 'i6', orgId: 'o6', title: T('EdTech loyiha koordinatori (bepul, sertifikat)', 'Координатор EdTech-проекта (бесплатно, сертификат)', 'EdTech project coordinator (free, certificate)'), paid: false, stipend: 0, months: 2, seats: 8, applicants: 15, format: 'remote', skills: ['Project Management', 'Communication'], deadline: at(12, 23), hire: false },
  { id: 'i7', orgId: 'o1', title: T('Backend Node.js stajirovka', 'Стажировка Backend Node.js', 'Backend Node.js internship'), paid: true, stipend: 3000000, months: 3, seats: 4, applicants: 39, format: 'hybrid', skills: ['Node.js', 'SQL', 'REST API'], deadline: at(8, 23), hire: true }
];

export const EVENTS = [
  { id: 'e1', orgId: 'o1', type: 'hiring', title: T('Silk Code Hiring Day: junior dasturchilar', 'Silk Code Hiring Day: junior-разработчики', 'Silk Code Hiring Day: junior developers'), start: at(4, 10), city: 'Toshkent', price: 30000, capacity: 150, registered: 112, skills: ['React', 'Node.js', 'SQL'] },
  { id: 'e2', orgId: 'o3', type: 'hackathon', title: T('Amu AI Hackathon: ta\'lim uchun AI', 'Amu AI Hackathon: AI для образования', 'Amu AI Hackathon: AI for education'), start: at(9, 9), city: 'Samarqand', price: 50000, capacity: 200, registered: 140, skills: ['Machine Learning', 'LLM / RAG'] },
  { id: 'e3', orgId: 'o2', type: 'bootcamp', title: T('Data Bootcamp: 3 kunlik kadr tayyorlash', 'Data Bootcamp: 3-дневная подготовка кадров', 'Data Bootcamp: 3-day talent program'), start: at(12, 10), city: 'Toshkent', price: 150000, capacity: 60, registered: 38, skills: ['SQL', 'Data Analysis'] },
  { id: 'e4', orgId: 'o4', type: 'career', title: T('Dizaynerlar uchun portfolio review kechasi', 'Вечер ревью портфолио для дизайнеров', 'Portfolio review night for designers'), start: at(6, 18), city: 'Toshkent', price: 0, capacity: 80, registered: 61, skills: ['UI/UX'] },
  { id: 'e5', orgId: 'o5', type: 'career', title: T('Moliya karyerasi: ochiq eshiklar kuni', 'Карьера в финансах: день открытых дверей', 'Careers in finance: open day'), start: at(15, 11), city: 'Toshkent', price: 20000, capacity: 120, registered: 47, skills: ['Finance'] }
];

export const TEAMS = [
  { id: 't1', name: T('Junior Frontend 2027', 'Junior Frontend 2027', 'Junior Frontend 2027'), goal: T("6 oyda birinchi frontend ishga kirish", 'Найти первую работу во frontend за 6 месяцев', 'Land a first frontend job in 6 months'), skills: ['React', 'JavaScript'], members: 18, max: 25, emoji: '⚛️' },
  { id: 't2', name: T('IELTS 7+ marafon', 'Марафон IELTS 7+', 'IELTS 7+ marathon'), goal: T('Mart oyigacha IELTS 7.0+', 'IELTS 7.0+ к марту', 'IELTS 7.0+ by March'), skills: ['English'], members: 42, max: 50, emoji: '🇬🇧' },
  { id: 't3', name: T('ML Study Group', 'ML-учебная группа', 'ML Study Group'), goal: T("Kaggle'da birinchi medal", 'Первая медаль на Kaggle', 'First Kaggle medal'), skills: ['Machine Learning', 'Python'], members: 11, max: 20, emoji: '🤖' },
  { id: 't4', name: T('Startap jamoasi: EdTech', 'Стартап-команда: EdTech', 'Startup team: EdTech'), goal: T("Hakatonda g'olib bo'lish va MVP chiqarish", 'Победить на хакатоне и выпустить MVP', 'Win a hackathon and ship an MVP'), skills: ['React', 'UI/UX', 'Marketing'], members: 5, max: 8, emoji: '🚀' }
];

export const TEAM_SEED_MESSAGES = {
  t1: [
    { uid: 'bot1', name: 'Aziza N.', text: 'Salom hammaga! Bugun soat 21:00 da React hooklar bo\'yicha mini-sessiya qilamiz 👋', ts: now - 5 * H },
    { uid: 'bot2', name: 'Bekzod T.', text: 'Men qatnashaman. useEffect tozalash funksiyasini tushunmadim, kimdir tushuntirib bera oladimi?', ts: now - 4 * H },
    { uid: 'bot1', name: 'Aziza N.', text: 'Albatta! Uzedex qaydlarimda yaxshi konspekt bor, sessiyada ulashaman.', ts: now - 4 * H + 600000 }
  ],
  t2: [{ uid: 'bot3', name: 'Kamola E. (mentor)', text: 'Bugungi topshiriq: Speaking Part 2 — "Describe a book you recently read". 2 daqiqa yozib, guruhga tashlang 🎙️', ts: now - 3 * H }],
  t3: [{ uid: 'bot4', name: 'Otabek R.', text: 'Yangi Kaggle musobaqasi ochildi: tabular data. Jamoa tuzamizmi?', ts: now - 8 * H }],
  t4: [{ uid: 'bot5', name: 'Shahzoda M.', text: 'Pitch deck uchun biznes model slaydini kim qiladi? Komissiya modelini hisoblab chiqdim.', ts: now - 2 * H }]
};

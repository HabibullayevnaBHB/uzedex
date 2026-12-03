// Skill taxonomy used to extract skills from notes (offline) and match vacancies.
// Each skill has aliases in UZ / RU / EN (lower-case, matched as substrings of normalised text).
export const SKILLS = {
  'React': ['react', 'jsx', 'usestate', 'useeffect', 'hook'],
  'JavaScript': ['javascript', ' js ', 'promise', 'async', 'closure'],
  'TypeScript': ['typescript'],
  'Node.js': ['node.js', 'nodejs', 'express'],
  'Python': ['python', 'pandas', 'numpy', 'fastapi', 'django'],
  'SQL': ['sql', 'postgres', 'indeks', 'индекс', 'index', 'join', 'mysql', 'ma\'lumotlar bazasi', 'база данных', 'database'],
  'Docker': ['docker', 'konteyner', 'контейнер', 'container', 'compose'],
  'Git': ['git', 'commit', 'branch', 'pull request'],
  'REST API': ['api', 'endpoint', 'rest'],
  'Machine Learning': ['machine learning', 'mashinali o\'qitish', 'машинное обучение', 'model', 'модел', 'regress', 'регресс', 'klassifik', 'классифик', 'overfitting', 'переобуч'],
  'Deep Learning': ['neyron', 'нейрон', 'neural', 'cnn', 'transformer', 'gradient'],
  'LLM / RAG': ['llm', 'rag', 'embedding', 'prompt', 'vektor', 'вектор', 'semantik', 'семантич'],
  'Data Analysis': ['tahlil', 'анализ данных', 'analytics', 'dashboard', 'дашборд', 'power bi', 'vizualizatsiya', 'визуализац', 'statist', 'статист'],
  'UI/UX': ['ui', 'ux', 'figma', 'prototip', 'прототип', 'wireframe', 'юзабилити', 'usability'],
  'Graphic Design': ['tipografiya', 'типограф', 'typograph', 'logotip', 'логотип', 'photoshop', 'illustrator', 'brending', 'бренд'],
  'Marketing': ['marketing', 'маркетинг', 'smm', 'auditoriya', 'аудитор', 'kontent', 'контент'],
  'Finance': ['moliya', 'финанс', 'finance', 'byudjet', 'бюджет', 'budget', 'investitsiya', 'инвестиц', 'invest', 'buxgalter', 'бухгалтер'],
  'Project Management': ['agile', 'scrum', 'sprint', 'loyiha boshqaruvi', 'управление проект', 'project management', 'roadmap'],
  'Communication': ['muzokara', 'переговор', 'negotiat', 'public speaking', 'taqdimot', 'презентац', 'presentation', 'liderlik', 'лидер', 'leadership'],
  'English': ['ingliz', 'английск', 'english', 'ielts', 'toefl', 'grammar', 'grammatika'],
  'Mathematics': ['matemat', 'математ', 'calculus', 'hosila', 'производн', 'integral', 'algebra', 'алгебр', 'ehtimollik', 'вероятност', 'probability']
};

export const DEMO_NOTE_SKILL_HINT = Object.keys(SKILLS);

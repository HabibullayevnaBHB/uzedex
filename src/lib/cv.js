// Builds a plain-text CV from the profile (used for AI analysis and HR summary).
export function buildCvText(profile, user, verifiedSkills) {
  const lines = [
    user?.displayName || '', profile.headline || '', profile.city || '',
    profile.about ? `About: ${profile.about}` : '',
    verifiedSkills?.length ? `Skills: ${verifiedSkills.join(', ')}` : '',
    profile.extraSkills?.length ? `Other skills: ${profile.extraSkills.join(', ')}` : '',
    ...(profile.education || []).map((e) => `Education: ${e.title} — ${e.place} (${e.years})`),
    ...(profile.experience || []).map((e) => `Experience: ${e.title} at ${e.place} (${e.years}). ${e.desc || ''}`),
    ...(profile.projects || []).map((p) => `Project: ${p.title}. ${p.desc || ''} ${p.link || ''}`),
    profile.links ? `Links: ${profile.links}` : ''
  ];
  return lines.filter(Boolean).join('\n');
}

export function cvCompleteness(profile) {
  const checks = [profile.headline, profile.about?.length > 60, profile.city, (profile.education || []).length, (profile.experience || []).length || (profile.projects || []).length, (profile.projects || []).length, profile.links];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

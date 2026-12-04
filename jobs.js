/* Search helpers for Jobly: kinds of student roles and the real job sites they open on. */
window.JOBLY = {
  roles: [
    { id: 'dev', e: '💻', he: 'סטודנט/ית לפיתוח תוכנה', en: 'Software engineering student', q: 'student software developer', qh: 'סטודנט פיתוח תוכנה', tags: ['Java', 'Python', 'JavaScript', 'React'] },
    { id: 'qa', e: '🧪', he: 'סטודנט/ית QA ואוטומציה', en: 'QA and automation student', q: 'student QA automation', qh: 'סטודנט QA אוטומציה', tags: ['Selenium', 'Python', 'Testing'] },
    { id: 'data', e: '📊', he: 'סטודנט/ית דאטה ו־ML', en: 'Data and ML student', q: 'student data analyst machine learning', qh: 'סטודנט דאטה', tags: ['SQL', 'Python', 'Pandas', 'ML'] },
    { id: 'devops', e: '⚙️', he: 'סטודנט/ית DevOps', en: 'DevOps student', q: 'student devops', qh: 'סטודנט דבאופס', tags: ['Linux', 'Docker', 'CI/CD'] },
    { id: 'web', e: '🎨', he: 'סטודנט/ית Frontend', en: 'Frontend student', q: 'student frontend developer', qh: 'סטודנט פרונטאנד', tags: ['HTML', 'CSS', 'React', 'TypeScript'] },
    { id: 'it', e: '🛠️', he: 'סטודנט/ית תמיכה ו־IT', en: 'IT and support student', q: 'student IT support', qh: 'סטודנט תמיכה טכנית', tags: ['Windows', 'Networks', 'Helpdesk'] },
    { id: 'cyber', e: '🛡️', he: 'סטודנט/ית סייבר', en: 'Cyber security student', q: 'student cyber security', qh: 'סטודנט סייבר', tags: ['Networks', 'Linux', 'Security'] },
    { id: 'pm', e: '🧭', he: 'סטודנט/ית מוצר', en: 'Product student', q: 'student product', qh: 'סטודנט מוצר', tags: ['Product', 'Analytics', 'UX'] }
  ],
  sites: [
    { id: 'li', name: 'LinkedIn', e: '💼', url: (q, loc) => `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}&location=${encodeURIComponent(loc || 'Israel')}` },
    { id: 'google', name: 'Google Jobs', e: '🔎', url: (q, loc) => `https://www.google.com/search?ibp=htl;jobs&q=${encodeURIComponent(q + ' ' + (loc || 'Israel'))}` },
    { id: 'alljobs', name: 'AllJobs', e: '🟦', url: (q, loc, qh) => `https://www.alljobs.co.il/SearchResultsGuest.aspx?page=1&position=&type=&freetxt=${encodeURIComponent(qh || q)}` },
    { id: 'drushim', name: 'Drushim', e: '🟩', url: (q, loc, qh) => `https://www.drushim.co.il/jobs/search/${encodeURIComponent(qh || q)}/` },
    { id: 'jobmaster', name: 'JobMaster', e: '🟪', url: (q, loc, qh) => `https://www.jobmaster.co.il/jobs/?q=${encodeURIComponent(qh || q)}` },
    { id: 'glassdoor', name: 'Glassdoor', e: '🟢', url: q => `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${encodeURIComponent(q)}&locKeyword=Israel` }
  ],
  cities: ['', 'תל אביב', 'חולון', 'רמת גן', 'הרצליה', 'פתח תקווה', 'ירושלים', 'חיפה', 'באר שבע', 'רחובות'],
  citiesEn: ['', 'Tel Aviv', 'Holon', 'Ramat Gan', 'Herzliya', 'Petah Tikva', 'Jerusalem', 'Haifa', 'Beer Sheva', 'Rehovot']
};

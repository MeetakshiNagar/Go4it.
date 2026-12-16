import { PrismaClient } from '@prisma/client';
import path from 'path';
import { pathToFileURL } from 'url';

function resolveSeedUrl() {
  const defaultDbPath = path.resolve(process.cwd(), 'prisma', 'dev.db');
  const raw = (process.env.DATABASE_URL || '').trim();
  if (raw.startsWith('file:')) {
    const part = raw.slice('file:'.length);
    if (part === './dev.db' || part === 'dev.db') {
      return `file:${defaultDbPath}`;
    }
    return raw;
  }
  return `file:${defaultDbPath}`;
}

const seedDbUrl = resolveSeedUrl();
process.env.DATABASE_URL = seedDbUrl;

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

export async function seedDatabase(prisma) {
  console.log('Seeding Go4it sample database...');

  const skillDefinitions = [
    { name: 'Python', category: 'Language' },
    { name: 'JavaScript', category: 'Language' },
    { name: 'TypeScript', category: 'Language' },
    { name: 'Java', category: 'Language' },
    { name: 'C++', category: 'Language' },
    { name: 'Go', category: 'Language' },
    { name: 'SQL', category: 'Data & Storage' },
    { name: 'React', category: 'Frontend' },
    { name: 'Node.js', category: 'Backend' },
    { name: 'PostgreSQL', category: 'Data & Storage' },
    { name: 'Docker', category: 'Cloud & DevOps' },
    { name: 'Kubernetes', category: 'Cloud & DevOps' },
    { name: 'AWS', category: 'Cloud & DevOps' },
    { name: 'Distributed Systems', category: 'Systems' },
    { name: 'Data Structures & Algorithms', category: 'Computer Science' },
    { name: 'PyTorch', category: 'Machine Learning' },
    { name: 'Machine Learning', category: 'Machine Learning' },
    { name: 'REST APIs', category: 'Backend' },
    { name: 'Linux', category: 'Systems' },
    { name: 'System Design', category: 'Systems' },
  ];

  const skillMap = {};
  for (const s of skillDefinitions) {
    const skill = await prisma.skill.upsert({
      where: { name: s.name },
      update: { category: s.category },
      create: s,
    });
    skillMap[s.name] = skill;
  }

  const companyDefs = [
    {
      name: '[SAMPLE DATA] VerdantPay Technologies',
      slug: 'sample-verdantpay-technologies',
      industry: 'Fintech & Payments Infrastructure',
      headquarters: 'Bengaluru, India',
      websiteUrl: 'https://example.org/verdantpay',
      careersPageUrl: 'https://example.org/verdantpay/careers',
      description:
        'Illustrative sample company building real-time payment rails and merchant settlement APIs across India and Southeast Asia.',
      isSampleData: true,
    },
    {
      name: '[SAMPLE DATA] Meridian Cloud Systems',
      slug: 'sample-meridian-cloud-systems',
      industry: 'Cloud Infrastructure & Developer Tools',
      headquarters: 'Hyderabad, India',
      websiteUrl: 'https://example.org/meridian-cloud',
      careersPageUrl: 'https://example.org/meridian-cloud/university',
      description:
        'Illustrative sample enterprise cloud observability and distributed storage platform with engineering centers in Hyderabad and Seattle.',
      isSampleData: true,
    },
    {
      name: '[SAMPLE DATA] Northstar AI Research Lab',
      slug: 'sample-northstar-ai-lab',
      industry: 'Applied Machine Learning',
      headquarters: 'London, United Kingdom',
      websiteUrl: 'https://example.org/northstar-ai',
      careersPageUrl: 'https://example.org/northstar-ai/internships',
      description:
        'Illustrative sample applied machine learning laboratory focusing on multimodal retrieval and safety evaluation.',
      isSampleData: true,
    },
    {
      name: '[SAMPLE DATA] HarborGrid Logistics',
      slug: 'sample-harborgrid-logistics',
      industry: 'Supply Chain & Maritime Software',
      headquarters: 'Singapore',
      websiteUrl: 'https://example.org/harborgrid',
      careersPageUrl: 'https://example.org/harborgrid/graduates',
      description:
        'Illustrative sample maritime routing and telemetry SaaS provider operating across APAC ports.',
      isSampleData: true,
    },
    {
      name: '[SAMPLE DATA] Kaveri Semiconductor & Systems',
      slug: 'sample-kaveri-semiconductor',
      industry: 'Embedded & Systems Software',
      headquarters: 'Pune, India',
      websiteUrl: 'https://example.org/kaveri-systems',
      careersPageUrl: 'https://example.org/kaveri-systems/careers',
      description:
        'Illustrative sample edge-compute firmware and systems tooling engineering company in Pune.',
      isSampleData: true,
    },
    {
      name: '[SAMPLE DATA] Alpine Telemetry AG',
      slug: 'sample-alpine-telemetry',
      industry: 'Climate & Sensor Analytics',
      headquarters: 'Zurich, Switzerland',
      websiteUrl: 'https://example.org/alpine-telemetry',
      careersPageUrl: 'https://example.org/alpine-telemetry/jobs',
      description:
        'Illustrative sample environmental sensor network and open-data platform hiring remote-first engineers across Europe and Asia.',
      isSampleData: true,
    },
    {
      name: '[SAMPLE DATA] CivicStack Digital',
      slug: 'sample-civicstack-digital',
      industry: 'Public Infrastructure SaaS',
      headquarters: 'Bengaluru, India',
      websiteUrl: 'https://example.org/civicstack',
      careersPageUrl: 'https://example.org/civicstack/fellowships',
      description:
        'Illustrative sample product engineering organization building accessible public-service portals and design systems.',
      isSampleData: true,
    },
  ];

  const companyMap = {};
  for (const c of companyDefs) {
    const company = await prisma.company.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    companyMap[c.slug] = company;
  }

  const opportunityDefs = [
    {
      companySlug: 'sample-verdantpay-technologies',
      title: '[SAMPLE DATA] Software Engineering Intern — Core Payments',
      slug: 'sample-verdantpay-swe-intern',
      opportunityType: 'INTERNSHIP',
      roleCategory: 'Backend & Distributed Systems',
      location: 'Bengaluru, Karnataka',
      country: 'India',
      isIndia: true,
      isInternational: false,
      workMode: 'HYBRID',
      description:
        'Illustrative sample role: Join the Core Payments ledger team for a 10–12 week summer internship. Work on idempotent API gateways, transaction reconciliation pipelines, and low-latency Java/Go services.',
      officialSourceUrl: 'https://example.org/verdantpay/careers/swe-intern-2027',
      compensationText: 'INR 85,000 / month (Sample illustrative stipend)',
      durationText: '10–12 Weeks (May–July)',
      applicationDeadline: daysFromNow(12),
      postedAt: daysAgo(4),
      recruitmentStages: [
        'Online Coding Assessment (90 mins, DSA & SQL)',
        'Technical Interview 1 — Data Structures & Problem Solving',
        'Technical Interview 2 — API Design & Database Fundamentals',
        'Hiring Manager Alignment Conversation',
      ],
      eligibility: {
        allowedAcademicYears: ['3rd Year', 'Pre-Final Year'],
        allowedDegrees: ['B.Tech', 'B.E.', 'Dual Degree', 'M.Tech'],
        allowedBranches: ['Computer Science', 'Information Technology', 'Electronics & Communication', 'Mathematics & Computing'],
        allowedGraduationYears: [2028],
        minCgpa: 7.5,
        cgpaScale: '10.0',
        additionalNotes: 'Must be enrolled in an accredited university program returning for at least one semester after the internship.',
      },
      requiredSkills: ['Data Structures & Algorithms', 'Java', 'SQL', 'REST APIs'],
      preferredSkills: ['Go', 'PostgreSQL', 'Docker'],
    },
    {
      companySlug: 'sample-meridian-cloud-systems',
      title: '[SAMPLE DATA] Graduate Software Engineer (SDE-1) — Observability',
      slug: 'sample-meridian-sde1-hyderabad',
      opportunityType: 'FULL_TIME',
      roleCategory: 'Cloud & Systems Engineering',
      location: 'Hyderabad, Telangana',
      country: 'India',
      isIndia: true,
      isInternational: false,
      workMode: 'ONSITE',
      description:
        'Illustrative sample role: Full-time graduate software engineer building distributed log ingestion, OpenTelemetry pipelines, and high-throughput query engines.',
      officialSourceUrl: 'https://example.org/meridian-cloud/university/sde1-2027',
      compensationText: 'INR 18–22 LPA total illustrative package',
      durationText: 'Full-Time Permanent',
      applicationDeadline: daysFromNow(18),
      postedAt: daysAgo(2),
      recruitmentStages: [
        'Resume Screening & Coding Challenge',
        'Systems & Concurrency Technical Round',
        'Architecture & Debugging Round',
        'Bar-Raiser & Culture Fit',
      ],
      eligibility: {
        allowedAcademicYears: ['Final Year', 'Recent Graduate'],
        allowedDegrees: ['B.Tech', 'B.E.', 'M.Tech', 'MCA'],
        allowedBranches: ['Computer Science', 'Information Technology', 'Electrical Engineering', 'Software Engineering'],
        allowedGraduationYears: [2026, 2027],
        minCgpa: 7.0,
        cgpaScale: '10.0',
        additionalNotes: 'Open to 2026 graduates and 2027 graduating batch available to join from July.',
      },
      requiredSkills: ['Go', 'Linux', 'Distributed Systems', 'Data Structures & Algorithms'],
      preferredSkills: ['Kubernetes', 'Docker', 'AWS'],
    },
    {
      companySlug: 'sample-northstar-ai-lab',
      title: '[SAMPLE DATA] Machine Learning Research Intern — London',
      slug: 'sample-northstar-ml-intern-london',
      opportunityType: 'INTERNSHIP',
      roleCategory: 'Machine Learning & AI',
      location: 'London',
      country: 'United Kingdom',
      isIndia: false,
      isInternational: true,
      workMode: 'ONSITE',
      description:
        'Illustrative sample role: Work alongside research engineers on evaluation benchmarks, retrieval-augmented generation pipelines, and PyTorch model optimization. Visa sponsorship details depend on cohort terms.',
      officialSourceUrl: 'https://example.org/northstar-ai/internships/ml-london',
      compensationText: 'GBP 3,800 / month + relocation support (Illustrative)',
      durationText: '12 Weeks',
      applicationDeadline: daysFromNow(25),
      postedAt: daysAgo(6),
      recruitmentStages: [
        'Application & Research Statement Review',
        'ML Fundamentals & Coding Interview',
        'Paper Walkthrough & Applied Modeling Discussion',
      ],
      eligibility: {
        allowedAcademicYears: ['3rd Year', 'Final Year', 'Masters Student'],
        allowedDegrees: ['B.Tech', 'B.S.', 'M.Tech', 'M.S.', 'Ph.D.'],
        allowedBranches: ['Computer Science', 'Data Science', 'Artificial Intelligence', 'Mathematics'],
        allowedGraduationYears: [2027, 2028],
        minCgpa: 8.0,
        cgpaScale: '10.0',
        additionalNotes: 'Demonstrated coursework or open-source work in machine learning required.',
      },
      requiredSkills: ['Python', 'PyTorch', 'Machine Learning'],
      preferredSkills: ['Linux', 'SQL', 'Docker'],
    },
    {
      companySlug: 'sample-harborgrid-logistics',
      title: '[SAMPLE DATA] Graduate Backend & Data Engineer — Singapore',
      slug: 'sample-harborgrid-graduate-sg',
      opportunityType: 'FULL_TIME',
      roleCategory: 'Backend & Data Engineering',
      location: 'Singapore',
      country: 'Singapore',
      isIndia: false,
      isInternational: true,
      workMode: 'HYBRID',
      description:
        'Illustrative sample role: Build geospatial vessel tracking APIs and predictive port congestion data pipelines in Singapore.',
      officialSourceUrl: 'https://example.org/harborgrid/graduates/backend-sg',
      compensationText: 'SGD 66,000 – 78,000 / year (Illustrative)',
      durationText: 'Full-Time Permanent',
      applicationDeadline: daysFromNow(31),
      postedAt: daysAgo(9),
      recruitmentStages: [
        'Technical Screening Assessment',
        'Live Coding & SQL Modeling',
        'System Design & Domain Interview',
      ],
      eligibility: {
        allowedAcademicYears: ['Final Year', 'Recent Graduate'],
        allowedDegrees: ['B.Tech', 'B.S.', 'B.E.', 'M.S.'],
        allowedBranches: ['Computer Science', 'Information Systems', 'Data Engineering'],
        allowedGraduationYears: [2026, 2027],
        minCgpa: null,
        cgpaScale: null,
        additionalNotes: 'Minimum GPA threshold is not publicly specified in the sample posting.',
      },
      requiredSkills: ['Python', 'PostgreSQL', 'Node.js', 'REST APIs'],
      preferredSkills: ['AWS', 'Docker', 'TypeScript'],
    },
    {
      companySlug: 'sample-kaveri-semiconductor',
      title: '[SAMPLE DATA] Embedded & Systems Software Intern — Pune',
      slug: 'sample-kaveri-systems-intern-pune',
      opportunityType: 'INTERNSHIP',
      roleCategory: 'Systems & Embedded',
      location: 'Pune, Maharashtra',
      country: 'India',
      isIndia: true,
      isInternational: false,
      workMode: 'ONSITE',
      description:
        'Illustrative sample role: Develop C++ firmware diagnostics, Linux kernel instrumentation tools, and automated hardware-in-the-loop test harnesses.',
      officialSourceUrl: 'https://example.org/kaveri-systems/careers/systems-intern',
      compensationText: 'INR 45,000 / month (Illustrative)',
      durationText: '6 Months (January–June or July–December)',
      applicationDeadline: daysFromNow(8),
      postedAt: daysAgo(1),
      recruitmentStages: [
        'C/C++ & Operating Systems Online Test',
        'Low-Level Debugging & Memory Model Interview',
        'Engineering Team Interview',
      ],
      eligibility: {
        allowedAcademicYears: ['3rd Year', 'Final Year'],
        allowedDegrees: ['B.Tech', 'B.E.', 'M.Tech'],
        allowedBranches: ['Computer Science', 'Electronics & Communication', 'Electrical Engineering'],
        allowedGraduationYears: [2027, 2028],
        minCgpa: 7.0,
        cgpaScale: '10.0',
        additionalNotes: 'Requires 6-month continuous availability for final-semester or summer+fall co-op.',
      },
      requiredSkills: ['C++', 'Linux', 'Data Structures & Algorithms'],
      preferredSkills: ['Python', 'System Design'],
    },
    {
      companySlug: 'sample-alpine-telemetry',
      title: '[SAMPLE DATA] Junior Full-Stack Engineer (Remote International)',
      slug: 'sample-alpine-telemetry-fullstack-remote',
      opportunityType: 'FULL_TIME',
      roleCategory: 'Full-Stack Web Engineering',
      location: 'Remote (Global / Europe Overlap)',
      country: 'Switzerland',
      isIndia: false,
      isInternational: true,
      workMode: 'REMOTE',
      description:
        'Illustrative sample role: Design and ship interactive telemetry dashboards and time-series REST APIs for environmental research stations. Remote across compatible CET overlap timezones.',
      officialSourceUrl: 'https://example.org/alpine-telemetry/jobs/junior-fullstack',
      compensationText: 'Compensation not publicly disclosed in sample listing',
      durationText: 'Full-Time Permanent',
      applicationDeadline: null,
      postedAt: daysAgo(5),
      recruitmentStages: [
        'Async Practical Take-Home Assignment',
        'Code Review & Frontend Architecture Session',
        'Team Collaboration Interview',
      ],
      eligibility: {
        allowedAcademicYears: ['Final Year', 'Recent Graduate'],
        allowedDegrees: ['B.Tech', 'B.S.', 'B.E.', 'M.S.', 'MCA'],
        allowedBranches: ['Computer Science', 'Software Engineering', 'All Engineering Branches'],
        allowedGraduationYears: [2025, 2026, 2027],
        minCgpa: null,
        cgpaScale: null,
        additionalNotes: 'Portfolio of shipped web applications preferred over formal GPA cutoffs.',
      },
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'SQL'],
      preferredSkills: ['TypeScript', 'PostgreSQL', 'Docker'],
    },
    {
      companySlug: 'sample-civicstack-digital',
      title: '[SAMPLE DATA] Frontend Product Engineering Intern — Remote India',
      slug: 'sample-civicstack-frontend-intern-india',
      opportunityType: 'INTERNSHIP',
      roleCategory: 'Frontend & Accessibility',
      location: 'Remote (India)',
      country: 'India',
      isIndia: true,
      isInternational: false,
      workMode: 'REMOTE',
      description:
        'Illustrative sample role: Build accessible React interfaces, multilingual form workflows, and WCAG-compliant component libraries for citizen-facing services.',
      officialSourceUrl: 'https://example.org/civicstack/fellowships/frontend-2027',
      compensationText: 'INR 40,000 / month (Illustrative)',
      durationText: '8–12 Weeks',
      applicationDeadline: daysFromNow(15),
      postedAt: daysAgo(3),
      recruitmentStages: [
        'Portfolio & GitHub Review',
        'Frontend UI Building & Accessibility Pairing Session',
        'Product Mindset Conversation',
      ],
      eligibility: {
        allowedAcademicYears: ['2nd Year', '3rd Year', 'Final Year'],
        allowedDegrees: ['B.Tech', 'B.E.', 'B.Sc.', 'BCA', 'M.Tech', 'MCA'],
        allowedBranches: ['All Branches'],
        allowedGraduationYears: [2027, 2028, 2029],
        minCgpa: null,
        cgpaScale: null,
        additionalNotes: 'Open across all undergraduate years with strong JavaScript and HTML/CSS fundamentals.',
      },
      requiredSkills: ['JavaScript', 'React', 'REST APIs'],
      preferredSkills: ['TypeScript', 'Node.js'],
    },
    {
      companySlug: 'sample-meridian-cloud-systems',
      title: '[SAMPLE DATA] Cloud Infrastructure & SRE Intern — Seattle / Remote',
      slug: 'sample-meridian-sre-intern-intl',
      opportunityType: 'INTERNSHIP',
      roleCategory: 'Cloud & Site Reliability',
      location: 'Seattle, WA',
      country: 'United States',
      isIndia: false,
      isInternational: true,
      workMode: 'HYBRID',
      description:
        'Illustrative sample role: Automate Kubernetes cluster provisioning, canary rollback checks, and multi-region failover drills.',
      officialSourceUrl: 'https://example.org/meridian-cloud/university/sre-intern',
      compensationText: 'USD 48 / hour (Illustrative)',
      durationText: '12 Weeks',
      applicationDeadline: daysFromNow(21),
      postedAt: daysAgo(7),
      recruitmentStages: [
        'Linux & Networking Fundamentals Screen',
        'Distributed Debugging & Coding Interview',
        'Infrastructure Design Discussion',
      ],
      eligibility: {
        allowedAcademicYears: ['3rd Year', 'Masters Student'],
        allowedDegrees: ['B.S.', 'B.Tech', 'M.S.'],
        allowedBranches: ['Computer Science', 'Computer Engineering', 'Information Technology'],
        allowedGraduationYears: [2027, 2028],
        minCgpa: 3.3,
        cgpaScale: '4.0',
        additionalNotes: 'Requires authorization to work in the United States or eligible university CPT.',
      },
      requiredSkills: ['Linux', 'Docker', 'Kubernetes', 'Python'],
      preferredSkills: ['Go', 'AWS', 'System Design'],
    },
  ];

  const opportunityMap = {};
  for (const opp of opportunityDefs) {
    const company = companyMap[opp.companySlug];
    const created = await prisma.opportunity.upsert({
      where: { slug: opp.slug },
      update: {
        companyId: company.id,
        title: opp.title,
        opportunityType: opp.opportunityType,
        roleCategory: opp.roleCategory,
        location: opp.location,
        country: opp.country,
        isIndia: opp.isIndia,
        isInternational: opp.isInternational,
        workMode: opp.workMode,
        description: opp.description,
        officialSourceUrl: opp.officialSourceUrl,
        compensationText: opp.compensationText,
        durationText: opp.durationText,
        applicationDeadline: opp.applicationDeadline,
        recruitmentStagesJson: JSON.stringify(opp.recruitmentStages),
        status: 'PUBLISHED',
        isSampleData: true,
        postedAt: opp.postedAt,
      },
      create: {
        companyId: company.id,
        title: opp.title,
        slug: opp.slug,
        opportunityType: opp.opportunityType,
        roleCategory: opp.roleCategory,
        location: opp.location,
        country: opp.country,
        isIndia: opp.isIndia,
        isInternational: opp.isInternational,
        workMode: opp.workMode,
        description: opp.description,
        officialSourceUrl: opp.officialSourceUrl,
        compensationText: opp.compensationText,
        durationText: opp.durationText,
        applicationDeadline: opp.applicationDeadline,
        recruitmentStagesJson: JSON.stringify(opp.recruitmentStages),
        status: 'PUBLISHED',
        isSampleData: true,
        postedAt: opp.postedAt,
      },
    });
    opportunityMap[opp.slug] = created;

    await prisma.opportunityEligibility.upsert({
      where: { opportunityId: created.id },
      update: {
        allowedAcademicYearsJson: JSON.stringify(opp.eligibility.allowedAcademicYears),
        allowedDegreesJson: JSON.stringify(opp.eligibility.allowedDegrees),
        allowedBranchesJson: JSON.stringify(opp.eligibility.allowedBranches),
        allowedGraduationYearsJson: JSON.stringify(opp.eligibility.allowedGraduationYears),
        minCgpa: opp.eligibility.minCgpa,
        cgpaScale: opp.eligibility.cgpaScale,
        additionalNotes: opp.eligibility.additionalNotes,
      },
      create: {
        opportunityId: created.id,
        allowedAcademicYearsJson: JSON.stringify(opp.eligibility.allowedAcademicYears),
        allowedDegreesJson: JSON.stringify(opp.eligibility.allowedDegrees),
        allowedBranchesJson: JSON.stringify(opp.eligibility.allowedBranches),
        allowedGraduationYearsJson: JSON.stringify(opp.eligibility.allowedGraduationYears),
        minCgpa: opp.eligibility.minCgpa,
        cgpaScale: opp.eligibility.cgpaScale,
        additionalNotes: opp.eligibility.additionalNotes,
      },
    });

    await prisma.opportunitySkill.deleteMany({ where: { opportunityId: created.id } });
    for (const sName of opp.requiredSkills) {
      if (skillMap[sName]) {
        await prisma.opportunitySkill.create({
          data: { opportunityId: created.id, skillId: skillMap[sName].id, requirementLevel: 'REQUIRED' },
        });
      }
    }
    for (const sName of opp.preferredSkills) {
      if (skillMap[sName]) {
        await prisma.opportunitySkill.create({
          data: { opportunityId: created.id, skillId: skillMap[sName].id, requirementLevel: 'PREFERRED' },
        });
      }
    }
  }

  // Clear existing sample analytics and sources to keep seed idempotent
  await prisma.aggregateSelectionAnalytics.deleteMany({ where: { isSampleData: true } });
  await prisma.researchSource.deleteMany({ where: { isSampleData: true } });

  // Sample Aggregate Analytics for 3 opportunities (explicitly labelled illustrative sample data)
  const analyticsSeeds = [
    {
      opportunitySlug: 'sample-verdantpay-swe-intern',
      reportingPeriod: '2025–2026 Illustrative Cohort (Sample Data)',
      sampleSize: 42,
      sourceCoverageNote:
        'Illustrative sample dataset reflecting 42 publicly self-reported or campus-placement-documented selected interns. Does not represent total applicants or official company selection rates.',
      dataLimitationsNote:
        'Applicant denominator is undisclosed; therefore selection rate cannot be calculated. Self-reported data may over-represent certain engineering campuses.',
      academicYearBreakdown: [
        { label: '3rd Year (Pre-Final)', count: 36 },
        { label: '4th Year (Dual Degree)', count: 6 },
      ],
      degreeBranchBreakdown: [
        { label: 'B.Tech Computer Science', count: 24 },
        { label: 'B.Tech Information Technology', count: 9 },
        { label: 'B.Tech Electronics & Comm.', count: 6 },
        { label: 'M.Tech / Dual Degree CS', count: 3 },
      ],
      collegeBreakdown: [
        { label: 'NIT / IIIT Campuses (Combined)', count: 18 },
        { label: 'IIT Campuses (Combined)', count: 14 },
        { label: 'State & Private Engineering Universities', count: 10 },
      ],
      graduationYearBreakdown: [
        { label: '2027 Batch', count: 38 },
        { label: '2026 Batch', count: 4 },
      ],
      cgpaDistribution: [
        { label: '9.0 – 10.0', count: 14 },
        { label: '8.0 – 8.99', count: 21 },
        { label: '7.5 – 7.99', count: 5 },
        { label: 'Not disclosed', count: 2 },
      ],
      topSkillsBreakdown: [
        { label: 'Data Structures & Algorithms', count: 39 },
        { label: 'Java', count: 27 },
        { label: 'SQL', count: 24 },
        { label: 'REST APIs', count: 22 },
        { label: 'Go', count: 11 },
      ],
      cpRatingsSummary: {
        documentedCount: 28,
        medianRange: '1450–1650 (Codeforces-equivalent, illustrative)',
        note: '14 selected candidates in this sample did not report competitive programming profiles; absence of a rating does not imply zero algorithmic skill.',
      },
      experienceBreakdown: [
        { label: 'Prior Tech Internship', count: 19 },
        { label: 'Open-Source / GSoC', count: 8 },
        { label: 'Hackathon Finalist', count: 15 },
        { label: 'Research Publication', count: 3 },
      ],
      historicalTrend: [
        { period: '2024 Sample', documentedSelected: 34 },
        { period: '2025 Sample', documentedSelected: 39 },
        { period: '2026 Sample', documentedSelected: 42 },
      ],
    },
    {
      opportunitySlug: 'sample-meridian-sde1-hyderabad',
      reportingPeriod: '2025–2026 Illustrative Graduate Cohort (Sample Data)',
      sampleSize: 28,
      sourceCoverageNote:
        'Illustrative sample dataset aggregated from 28 publicly documented campus and off-campus graduate offers. Not representative of all global hires.',
      dataLimitationsNote:
        'Total candidate applicant count is unavailable. CGPA was only disclosed for 20 of 28 documented entries.',
      academicYearBreakdown: [
        { label: 'Final Year Undergraduate', count: 22 },
        { label: 'Recent Graduate (<1 yr)', count: 6 },
      ],
      degreeBranchBreakdown: [
        { label: 'B.Tech / B.E. CS & IT', count: 21 },
        { label: 'M.Tech Computer Science', count: 5 },
        { label: 'Electrical Engineering', count: 2 },
      ],
      collegeBreakdown: [
        { label: 'IIT / BITS / NIT Campuses', count: 19 },
        { label: 'Other Accredited Universities', count: 9 },
      ],
      graduationYearBreakdown: [
        { label: '2026 Batch', count: 22 },
        { label: '2025 Batch', count: 6 },
      ],
      cgpaDistribution: [
        { label: '8.5 – 10.0', count: 11 },
        { label: '7.5 – 8.49', count: 7 },
        { label: '7.0 – 7.49', count: 2 },
        { label: 'Not disclosed', count: 8 },
      ],
      topSkillsBreakdown: [
        { label: 'Go', count: 19 },
        { label: 'Linux', count: 24 },
        { label: 'Distributed Systems', count: 18 },
        { label: 'Docker', count: 21 },
        { label: 'Kubernetes', count: 14 },
      ],
      cpRatingsSummary: null,
      experienceBreakdown: [
        { label: 'Prior SWE Internship', count: 24 },
        { label: 'Open-Source Systems Contribution', count: 11 },
        { label: 'Published Systems Project', count: 16 },
      ],
      historicalTrend: [
        { period: '2024 Sample', documentedSelected: 21 },
        { period: '2025 Sample', documentedSelected: 25 },
        { period: '2026 Sample', documentedSelected: 28 },
      ],
    },
    {
      opportunitySlug: 'sample-northstar-ml-intern-london',
      reportingPeriod: '2025–2026 Illustrative Research Cohort (Sample Data)',
      sampleSize: 16,
      sourceCoverageNote:
        'Illustrative sample dataset covering 16 publicly announced research interns across UK and international universities.',
      dataLimitationsNote:
        'CGPA and competitive programming distributions are unavailable in public sources for this cohort and are intentionally omitted rather than estimated.',
      academicYearBreakdown: [
        { label: 'Masters Student', count: 9 },
        { label: 'Ph.D. Candidate', count: 4 },
        { label: 'Final Year Undergraduate', count: 3 },
      ],
      degreeBranchBreakdown: [
        { label: 'M.S. / M.Tech AI & ML', count: 8 },
        { label: 'Computer Science', count: 6 },
        { label: 'Applied Mathematics', count: 2 },
      ],
      collegeBreakdown: [
        { label: 'UK Research Universities', count: 9 },
        { label: 'International Partner Universities', count: 7 },
      ],
      graduationYearBreakdown: [
        { label: '2026 Batch', count: 9 },
        { label: '2027 Batch', count: 7 },
      ],
      cgpaDistribution: null,
      topSkillsBreakdown: [
        { label: 'Python', count: 16 },
        { label: 'PyTorch', count: 15 },
        { label: 'Machine Learning', count: 16 },
        { label: 'Linux', count: 12 },
      ],
      cpRatingsSummary: null,
      experienceBreakdown: [
        { label: 'Peer-Reviewed Workshop/Conference Paper', count: 11 },
        { label: 'Prior Research Lab Assistantship', count: 13 },
        { label: 'Open-Source ML Tooling', count: 7 },
      ],
      historicalTrend: [
        { period: '2024 Sample', documentedSelected: 12 },
        { period: '2025 Sample', documentedSelected: 14 },
        { period: '2026 Sample', documentedSelected: 16 },
      ],
    },
  ];

  for (const a of analyticsSeeds) {
    const opp = opportunityMap[a.opportunitySlug];
    await prisma.aggregateSelectionAnalytics.create({
      data: {
        opportunityId: opp.id,
        reportingPeriod: a.reportingPeriod,
        sampleSize: a.sampleSize,
        sourceCoverageNote: a.sourceCoverageNote,
        dataLimitationsNote: a.dataLimitationsNote,
        isSampleData: true,
        academicYearBreakdownJson: JSON.stringify(a.academicYearBreakdown),
        degreeBranchBreakdownJson: JSON.stringify(a.degreeBranchBreakdown),
        collegeBreakdownJson: JSON.stringify(a.collegeBreakdown),
        graduationYearBreakdownJson: JSON.stringify(a.graduationYearBreakdown),
        cgpaDistributionJson: a.cgpaDistribution ? JSON.stringify(a.cgpaDistribution) : null,
        topSkillsBreakdownJson: JSON.stringify(a.topSkillsBreakdown),
        cpRatingsSummaryJson: a.cpRatingsSummary ? JSON.stringify(a.cpRatingsSummary) : null,
        experienceBreakdownJson: JSON.stringify(a.experienceBreakdown),
        historicalTrendJson: JSON.stringify(a.historicalTrend),
      },
    });
  }

  // Sample Research Sources & Research Records
  const sourceSeeds = [
    {
      companySlug: 'sample-verdantpay-technologies',
      opportunitySlug: 'sample-verdantpay-swe-intern',
      title: 'VerdantPay University Careers Portal (Sample Source)',
      sourceUrl: 'https://example.org/verdantpay/careers/swe-intern-2027',
      sourceType: 'OFFICIAL_CAREERS',
      reportingPeriod: '2026–2027',
      excerpt: 'Official illustrative eligibility criteria, internship duration, and interview stage overview.',
    },
    {
      companySlug: 'sample-verdantpay-technologies',
      opportunitySlug: 'sample-verdantpay-swe-intern',
      title: 'Campus Placement Cell Summary Archive (Sample Source)',
      sourceUrl: 'https://example.org/placement-archive/2026',
      sourceType: 'UNIVERSITY_PLACEMENT',
      reportingPeriod: '2025–2026',
      excerpt: 'Aggregate selected cohort counts across pre-final year undergraduate branches.',
    },
    {
      companySlug: 'sample-meridian-cloud-systems',
      opportunitySlug: 'sample-meridian-sde1-hyderabad',
      title: 'Meridian University Recruiting Guide (Sample Source)',
      sourceUrl: 'https://example.org/meridian-cloud/university/sde1-2027',
      sourceType: 'OFFICIAL_CAREERS',
      reportingPeriod: '2026–2027',
      excerpt: 'Graduate role description, required systems skills, and Hyderabad office details.',
    },
    {
      companySlug: 'sample-northstar-ai-lab',
      opportunitySlug: 'sample-northstar-ml-intern-london',
      title: 'Northstar Research Internship FAQ (Sample Source)',
      sourceUrl: 'https://example.org/northstar-ai/internships/ml-london',
      sourceType: 'OFFICIAL_CAREERS',
      reportingPeriod: '2026–2027',
      excerpt: 'Cohort dates, research focus areas, and application materials checklist.',
    },
  ];

  for (const src of sourceSeeds) {
    const company = companyMap[src.companySlug];
    const opp = opportunityMap[src.opportunitySlug];
    await prisma.researchSource.create({
      data: {
        companyId: company.id,
        opportunityId: opp.id,
        title: src.title,
        sourceUrl: src.sourceUrl,
        sourceType: src.sourceType,
        reportingPeriod: src.reportingPeriod,
        excerpt: src.excerpt,
        status: 'ACTIVE',
        isSampleData: true,
      },
    });
  }

  // Upsert sample ResearchRecords for Admin Portal
  const sampleRecordKey = 'sample-verdantpay-swe-intern-research-v1';
  await prisma.researchRecord.upsert({
    where: { cacheKey: sampleRecordKey },
    update: {},
    create: {
      companyId: companyMap['sample-verdantpay-technologies'].id,
      opportunityId: opportunityMap['sample-verdantpay-swe-intern'].id,
      providerName: 'noop',
      querySummary: 'Official careers & placement summary check for VerdantPay SWE Intern',
      cacheKey: sampleRecordKey,
      status: 'PUBLISHED',
      extractedPayloadJson: JSON.stringify({
        role: 'Software Engineering Intern — Core Payments',
        workMode: 'HYBRID',
        duration: '10–12 Weeks',
        minCgpa: 7.5,
      }),
      sourceUrlsJson: JSON.stringify(['https://example.org/verdantpay/careers/swe-intern-2027']),
      missingFieldsJson: JSON.stringify(['totalApplicantCount']),
      publishedAt: new Date(),
      adminNotes: 'Initial seeded sample research record.',
    },
  });

  console.log('Go4it seed completed successfully.');
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const prisma = new PrismaClient({
    datasources: { db: { url: seedDbUrl } },
  });
  seedDatabase(prisma)
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

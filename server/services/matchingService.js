/**
 * Deterministic Career Alignment Service
 * Evaluates a user's academic profile, skills, and preferences against an opportunity's
 * official requirements. Strictly outputs ONLY "Strong Match" or "Not a Strong Match".
 * Never computes match percentages or selection probability scores.
 */

function normalizeString(val) {
  return String(val || '').trim().toLowerCase();
}

function normalizeCgpaToTenScale(cgpa, scale) {
  if (cgpa === null || cgpa === undefined || Number.isNaN(Number(cgpa))) return null;
  const numeric = Number(cgpa);
  if (scale === '4.0') return numeric * 2.5;
  if (scale === 'percentage') return numeric / 10;
  return numeric;
}

function matchesAnyToken(userVal, allowedList) {
  if (!Array.isArray(allowedList) || allowedList.length === 0) return true;
  const u = normalizeString(userVal);
  if (!u) return false;
  return allowedList.some((item) => {
    const a = normalizeString(item);
    if (a.includes('all')) return true;
    return a === u || a.includes(u) || u.includes(a);
  });
}

export function evaluateOpportunityAlignment(profile, opportunity) {
  const eligibility = opportunity.eligibility || {};
  const requiredSkills = (opportunity.requiredSkills || []).map((s) => s.name);
  const preferredSkills = (opportunity.preferredSkills || []).map((s) => s.name);

  const userSkillNames = new Set(
    (profile?.skills || []).map((s) => normalizeString(typeof s === 'string' ? s : s.name))
  );

  // 1. Academic Year check
  const allowedYears = eligibility.allowedAcademicYears || [];
  let academicYearStatus = 'UNSPECIFIED';
  let academicYearNote = 'No specific academic year restriction is listed.';
  if (allowedYears.length > 0) {
    if (!profile?.academicYear) {
      academicYearStatus = 'MISSING_USER_DATA';
      academicYearNote = `Requires ${allowedYears.join(', ')}. Add your academic year to confirm eligibility.`;
    } else if (matchesAnyToken(profile.academicYear, allowedYears)) {
      academicYearStatus = 'ALIGNED';
      academicYearNote = `Your academic year (${profile.academicYear}) aligns with eligible cohorts (${allowedYears.join(', ')}).`;
    } else {
      academicYearStatus = 'MISMATCH';
      academicYearNote = `Eligible cohorts list ${allowedYears.join(', ')}, while your profile lists ${profile.academicYear}.`;
    }
  }

  // 2. Graduation Year check
  const allowedGradYears = eligibility.allowedGraduationYears || [];
  let graduationYearStatus = 'UNSPECIFIED';
  let graduationYearNote = 'No graduation year restriction specified.';
  if (allowedGradYears.length > 0) {
    if (!profile?.graduationYear) {
      graduationYearStatus = 'MISSING_USER_DATA';
      graduationYearNote = `Requires graduation year in ${allowedGradYears.join(', ')}. Add your graduation year.`;
    } else if (allowedGradYears.includes(Number(profile.graduationYear))) {
      graduationYearStatus = 'ALIGNED';
      graduationYearNote = `Your graduation year (${profile.graduationYear}) is eligible.`;
    } else {
      graduationYearStatus = 'MISMATCH';
      graduationYearNote = `Eligible graduation years are ${allowedGradYears.join(', ')}, compared to your ${profile.graduationYear}.`;
    }
  }

  // 3. Degree & Branch check
  const allowedDegrees = eligibility.allowedDegrees || [];
  const allowedBranches = eligibility.allowedBranches || [];
  let degreeBranchStatus =
    allowedDegrees.length === 0 && allowedBranches.length === 0 ? 'UNSPECIFIED' : 'ALIGNED';
  const degreeIssues = [];
  if (allowedDegrees.length > 0) {
    if (!profile?.degree) {
      degreeBranchStatus = 'MISSING_USER_DATA';
      degreeIssues.push(`Eligible degrees: ${allowedDegrees.join(', ')}.`);
    } else if (!matchesAnyToken(profile.degree, allowedDegrees)) {
      degreeBranchStatus = 'MISMATCH';
      degreeIssues.push(`Degree "${profile.degree}" does not match listed degrees (${allowedDegrees.join(', ')}).`);
    }
  }
  if (allowedBranches.length > 0) {
    if (!profile?.branch) {
      if (degreeBranchStatus !== 'MISMATCH') degreeBranchStatus = 'MISSING_USER_DATA';
      degreeIssues.push(`Eligible branches: ${allowedBranches.join(', ')}.`);
    } else if (!matchesAnyToken(profile.branch, allowedBranches)) {
      degreeBranchStatus = 'MISMATCH';
      degreeIssues.push(`Branch "${profile.branch}" is outside listed branches (${allowedBranches.join(', ')}).`);
    }
  }
  const degreeBranchNote =
    degreeBranchStatus === 'UNSPECIFIED'
      ? 'No specific degree or branch restriction is established for this opportunity.'
      : degreeIssues.length > 0
      ? degreeIssues.join(' ')
      : 'Your degree and branch align with the listed eligibility criteria.';

  // 4. CGPA check
  let cgpaStatus = 'UNSPECIFIED';
  let cgpaNote = 'Minimum CGPA is not specified for this opportunity.';
  if (eligibility.minCgpa !== null && eligibility.minCgpa !== undefined) {
    if (profile?.cgpa === null || profile?.cgpa === undefined || profile?.cgpa === '') {
      cgpaStatus = 'MISSING_USER_DATA';
      cgpaNote = `Listed requirement specifies minimum ${eligibility.minCgpa} / ${eligibility.cgpaScale || '10.0'}. Enter your CGPA to check.`;
    } else {
      const userNorm = normalizeCgpaToTenScale(profile.cgpa, profile.gradingScale || '10.0');
      const reqNorm = normalizeCgpaToTenScale(eligibility.minCgpa, eligibility.cgpaScale || '10.0');
      if (userNorm !== null && reqNorm !== null && userNorm >= reqNorm) {
        cgpaStatus = 'ALIGNED';
        cgpaNote = `Your CGPA (${profile.cgpa} / ${profile.gradingScale || '10.0'}) meets the minimum threshold (${eligibility.minCgpa} / ${eligibility.cgpaScale || '10.0'}).`;
      } else {
        cgpaStatus = 'MISMATCH';
        cgpaNote = `Minimum threshold is ${eligibility.minCgpa} / ${eligibility.cgpaScale || '10.0'}, while your profile lists ${profile.cgpa} / ${profile.gradingScale || '10.0'}.`;
      }
    }
  }

  // 5. Skills check
  const matchedRequiredSkills = requiredSkills.filter((s) => userSkillNames.has(normalizeString(s)));
  const missingRequiredSkills = requiredSkills.filter((s) => !userSkillNames.has(normalizeString(s)));
  const matchedPreferredSkills = preferredSkills.filter((s) => userSkillNames.has(normalizeString(s)));

  let skillsStatus = 'UNSPECIFIED';
  let skillsNote = '';
  if (requiredSkills.length === 0) {
    skillsStatus = 'UNSPECIFIED';
    skillsNote = 'No established required technical skills are listed for this opportunity.';
  } else if (missingRequiredSkills.length === 0) {
    skillsStatus = 'ALIGNED';
    skillsNote = `All ${requiredSkills.length} listed required skills are present in your profile.`;
  } else if (matchedRequiredSkills.length >= Math.ceil(requiredSkills.length * 0.6)) {
    skillsStatus = 'PARTIAL';
    skillsNote = `You cover ${matchedRequiredSkills.length} of ${requiredSkills.length} required skills; missing: ${missingRequiredSkills.join(', ')}.`;
  } else {
    skillsStatus = 'MISMATCH';
    skillsNote = `Missing established required skills: ${missingRequiredSkills.join(', ')}.`;
  }

  // 6. Location & Work Mode preferences
  const prefWorkModes = (profile?.preferredWorkModes || []).map(normalizeString);
  const prefLocations = (profile?.preferredLocations || []).map(normalizeString);
  let preferenceStatus = 'ALIGNED';
  const prefNotes = [];

  if (prefWorkModes.length > 0 && !prefWorkModes.includes(normalizeString(opportunity.workMode))) {
    preferenceStatus = 'PREFERENCE_DIFF';
    prefNotes.push(`Work mode is ${opportunity.workMode}, which differs from your preferred mode(s).`);
  }
  if (prefLocations.length > 0) {
    const oppLoc = `${normalizeString(opportunity.location)} ${normalizeString(opportunity.country)} ${opportunity.isIndia ? 'india' : 'international'}`;
    const locMatch = prefLocations.some((pl) => oppLoc.includes(pl) || pl.includes('any') || pl.includes('global'));
    if (!locMatch) {
      preferenceStatus = 'PREFERENCE_DIFF';
      const locLabel = [opportunity.location, opportunity.country].filter(Boolean).join(', ');
      prefNotes.push(`Location (${locLabel || 'Not specified'}) differs from your preferred regions.`);
    }
  }
  const preferenceNote =
    prefNotes.length > 0
      ? prefNotes.join(' ')
      : 'Location and work mode fit your stated preferences (or no conflicting preference set).';

  // Determine binary outcome strictly: "Strong Match" or "Not a Strong Match"
  // Unknown / unspecified opportunity requirements (UNSPECIFIED) are NEVER treated as mismatches.
  const hasHardEligibilityFailure =
    academicYearStatus === 'MISMATCH' ||
    graduationYearStatus === 'MISMATCH' ||
    degreeBranchStatus === 'MISMATCH' ||
    cgpaStatus === 'MISMATCH';

  const hasMissingCriticalEligibility =
    academicYearStatus === 'MISSING_USER_DATA' ||
    graduationYearStatus === 'MISSING_USER_DATA' ||
    degreeBranchStatus === 'MISSING_USER_DATA';

  const hasSkillGap = skillsStatus === 'MISMATCH' || skillsStatus === 'PARTIAL';

  const isStrongMatch = !hasHardEligibilityFailure && !hasMissingCriticalEligibility && !hasSkillGap;
  const label = isStrongMatch ? 'Strong Match' : 'Not a Strong Match';

  const hasAnySpecifiedAcademicCriteria =
    allowedYears.length > 0 ||
    allowedGradYears.length > 0 ||
    allowedDegrees.length > 0 ||
    allowedBranches.length > 0 ||
    (eligibility.minCgpa !== null && eligibility.minCgpa !== undefined);

  const summaryReasons = [];
  if (hasHardEligibilityFailure) {
    summaryReasons.push('One or more established eligibility criteria (academic year, graduation year, degree/branch, or minimum CGPA) do not currently align.');
  } else if (hasMissingCriticalEligibility) {
    summaryReasons.push('No eligibility mismatches detected; add your missing academic year, graduation year, or degree details to confirm alignment.');
  } else if (hasAnySpecifiedAcademicCriteria) {
    summaryReasons.push('Your academic profile satisfies the established eligibility criteria.');
  } else {
    summaryReasons.push('No restrictive academic eligibility criteria are currently established for this role.');
  }

  if (requiredSkills.length > 0) {
    if (missingRequiredSkills.length > 0) {
      summaryReasons.push(`Build proficiency in missing required skill(s): ${missingRequiredSkills.join(', ')}.`);
    } else {
      summaryReasons.push('Your technical skill set covers all listed required skills.');
    }
  }

  if (preferenceStatus === 'PREFERENCE_DIFF') {
    summaryReasons.push(preferenceNote);
  }

  return {
    opportunityId: opportunity.id,
    result: label, // Strictly "Strong Match" or "Not a Strong Match"
    factors: {
      academicYear: { status: academicYearStatus, note: academicYearNote },
      graduationYear: { status: graduationYearStatus, note: graduationYearNote },
      degreeBranch: { status: degreeBranchStatus, note: degreeBranchNote },
      cgpa: { status: cgpaStatus, note: cgpaNote },
      skills: {
        status: skillsStatus,
        note: skillsNote,
        matchedRequired: matchedRequiredSkills,
        missingRequired: missingRequiredSkills,
        matchedPreferred: matchedPreferredSkills,
      },
      preferences: { status: preferenceStatus, note: preferenceNote },
    },
    summaryReasons,
  };
}

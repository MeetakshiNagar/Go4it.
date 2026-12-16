import path from 'path';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { evaluateOpportunityAlignment } from '../services/matchingService.js';
import { serializeOpportunity, serializeUserProfile } from '../services/serializers.js';

const profileUpdateSchema = z.object({
  academicYear: z.string().max(60).optional().default(''),
  degree: z.string().max(80).optional().default(''),
  branch: z.string().max(100).optional().default(''),
  college: z.string().max(150).optional().default(''),
  graduationYear: z.union([z.number().int().min(2015).max(2035), z.null(), z.literal('')]).optional(),
  cgpa: z.union([z.number().min(0).max(100), z.null(), z.literal('')]).optional(),
  gradingScale: z.enum(['10.0', '4.0', 'percentage']).optional().default('10.0'),
  experienceSummary: z.string().max(2000).optional().default(''),
  internshipsCount: z.number().int().min(0).max(20).optional().default(0),
  projectsSummary: z.string().max(2000).optional().default(''),
  achievements: z.string().max(2000).optional().default(''),
  codeforcesHandle: z.string().max(80).optional().default(''),
  codeforcesRating: z.union([z.number().int().min(0).max(4500), z.null(), z.literal('')]).optional(),
  leetcodeHandle: z.string().max(80).optional().default(''),
  leetcodeSolved: z.union([z.number().int().min(0).max(5000), z.null(), z.literal('')]).optional(),
  preferredRoles: z.array(z.string().max(80)).optional().default([]),
  preferredLocations: z.array(z.string().max(80)).optional().default([]),
  preferredWorkModes: z.array(z.enum(['ONSITE', 'HYBRID', 'REMOTE'])).optional().default([]),
  careerGoals: z.string().max(1500).optional().default(''),
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional().default('INTERMEDIATE'),
      })
    )
    .optional()
    .default([]),
});

export async function getProfile(req, res) {
  try {
    let profile = await prisma.userProfile.findUnique({
      where: { userId: req.user.id },
      include: { skills: { include: { skill: true } } },
    });

    if (!profile) {
      profile = await prisma.userProfile.create({
        data: { userId: req.user.id, gradingScale: '10.0' },
        include: { skills: { include: { skill: true } } },
      });
    }

    const skillsCatalog = await prisma.skill.findMany({ orderBy: { name: 'asc' } });

    return res.json({
      profile: serializeUserProfile(profile),
      skillsCatalog,
    });
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ error: 'Failed to load profile.' });
  }
}

export async function updateProfile(req, res) {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile fields.' });
    }

    const d = parsed.data;
    const cleanGradYear = d.graduationYear === '' || d.graduationYear === undefined ? null : d.graduationYear;
    const cleanCgpa = d.cgpa === '' || d.cgpa === undefined ? null : Number(d.cgpa);
    const cleanCfRating = d.codeforcesRating === '' || d.codeforcesRating === undefined ? null : d.codeforcesRating;
    const cleanLcSolved = d.leetcodeSolved === '' || d.leetcodeSolved === undefined ? null : d.leetcodeSolved;

    const profile = await prisma.userProfile.upsert({
      where: { userId: req.user.id },
      update: {
        academicYear: d.academicYear,
        degree: d.degree,
        branch: d.branch,
        college: d.college,
        graduationYear: cleanGradYear,
        cgpa: cleanCgpa,
        gradingScale: d.gradingScale,
        experienceSummary: d.experienceSummary,
        internshipsCount: d.internshipsCount,
        projectsSummary: d.projectsSummary,
        achievements: d.achievements,
        codeforcesHandle: d.codeforcesHandle,
        codeforcesRating: cleanCfRating,
        leetcodeHandle: d.leetcodeHandle,
        leetcodeSolved: cleanLcSolved,
        preferredRoles: JSON.stringify(d.preferredRoles),
        preferredLocations: JSON.stringify(d.preferredLocations),
        preferredWorkModes: JSON.stringify(d.preferredWorkModes),
        careerGoals: d.careerGoals,
      },
      create: {
        userId: req.user.id,
        academicYear: d.academicYear,
        degree: d.degree,
        branch: d.branch,
        college: d.college,
        graduationYear: cleanGradYear,
        cgpa: cleanCgpa,
        gradingScale: d.gradingScale,
        experienceSummary: d.experienceSummary,
        internshipsCount: d.internshipsCount,
        projectsSummary: d.projectsSummary,
        achievements: d.achievements,
        codeforcesHandle: d.codeforcesHandle,
        codeforcesRating: cleanCfRating,
        leetcodeHandle: d.leetcodeHandle,
        leetcodeSolved: cleanLcSolved,
        preferredRoles: JSON.stringify(d.preferredRoles),
        preferredLocations: JSON.stringify(d.preferredLocations),
        preferredWorkModes: JSON.stringify(d.preferredWorkModes),
        careerGoals: d.careerGoals,
      },
    });

    await prisma.userSkill.deleteMany({ where: { userProfileId: profile.id } });
    for (const item of d.skills) {
      const skill = await prisma.skill.upsert({
        where: { name: item.name },
        update: {},
        create: { name: item.name, category: 'User Added' },
      });
      await prisma.userSkill.create({
        data: {
          userProfileId: profile.id,
          skillId: skill.id,
          proficiency: item.proficiency,
        },
      });
    }

    const updated = await prisma.userProfile.findUnique({
      where: { id: profile.id },
      include: { skills: { include: { skill: true } } },
    });

    return res.json({ profile: serializeUserProfile(updated) });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Failed to save profile.' });
  }
}

export async function analyzeCareerAlignment(req, res) {
  try {
    let profileInput = req.body?.profile || null;

    if (!profileInput && req.user) {
      const dbProfile = await prisma.userProfile.findUnique({
        where: { userId: req.user.id },
        include: { skills: { include: { skill: true } } },
      });
      profileInput = serializeUserProfile(dbProfile);
    }

    if (!profileInput) {
      profileInput = { skills: [] };
    }

    const opportunities = await prisma.opportunity.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        company: true,
        eligibility: true,
        skills: { include: { skill: true } },
        researchRecords: { orderBy: { updatedAt: 'desc' }, take: 2 },
      },
      orderBy: { postedAt: 'desc' },
    });

    const evaluations = opportunities.map((opp) => {
      const serialized = serializeOpportunity(opp, { includeAdminResearch: false });
      const evaluation = evaluateOpportunityAlignment(profileInput, serialized);
      return {
        opportunity: serialized,
        evaluation,
      };
    });

    return res.json({
      evaluations,
      strongMatchesCount: evaluations.filter((e) => e.evaluation.result === 'Strong Match').length,
      totalEvaluated: evaluations.length,
    });
  } catch (err) {
    console.error('Analyze career alignment error:', err);
    return res.status(500).json({ error: 'Failed to analyze career alignment.' });
  }
}

export async function uploadResume(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a PDF or DOCX resume file (max 5 MB).' });
    }

    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const resolvedFile = path.resolve(req.file.path);
    if (!resolvedFile.startsWith(uploadsRoot + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload destination.' });
    }

    const updated = await prisma.userProfile.upsert({
      where: { userId: req.user.id },
      update: {
        resumeFileName: req.file.originalname,
        resumeStoragePath: req.file.filename,
        resumeUpdatedAt: new Date(),
      },
      create: {
        userId: req.user.id,
        resumeFileName: req.file.originalname,
        resumeStoragePath: req.file.filename,
        resumeUpdatedAt: new Date(),
      },
      include: { skills: { include: { skill: true } } },
    });

    return res.json({
      profile: serializeUserProfile(updated),
      message: 'Resume file securely stored. Manual profile fields remain independently editable.',
    });
  } catch (err) {
    console.error('Upload resume error:', err);
    return res.status(500).json({ error: 'Failed to upload resume.' });
  }
}

export async function getSkillsCatalog(_req, res) {
  const skills = await prisma.skill.findMany({ orderBy: { name: 'asc' } });
  return res.json({ skills });
}

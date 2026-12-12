import { prisma } from "@project/db";
import type { CreateProfileInput, UpdateProfileInput } from "../schemas/profiles";

// list all profiles from oldest to newest
export function listProfiles() {
  return prisma.profile.findMany({ orderBy: { createdAt: "asc" } });
}

// gets a single profile by userId
export function getProfile(userId: string) {
  return prisma.profile.findUnique({ where: { studentId: userId } });
}

// Fields allowed on a public profile page. Keep this separate from getProfile,
// which the signed-in profile editor uses.
export function getPublicProfile(userId: string) {
  return prisma.profile.findUnique({
    where: { studentId: userId },
    select: {
      studentId: true,
      name: true,
      description: true,
      linkedin: true,
      github: true,
      profileUrl: true,
      collegeId: true,
    },
  });
}

// Minimal current-user read for the signed-in header avatar.
export function getProfileAvatar(userId: string) {
  return prisma.profile.findUnique({
    where: { studentId: userId },
    select: { profileUrl: true },
  });
}

// creates a profile with studentId
export function createProfile(userId: string, input: CreateProfileInput) {
  return prisma.profile.create({ data: { studentId: userId, ...input } });
}

export function updateProfile(userId: string, input: UpdateProfileInput) {
  const { name, description, linkedin, github, profileUrl, collegeId } = input;
  return prisma.profile.update({
    where: { studentId: userId },
    data: { name, description, linkedin, github, profileUrl, collegeId },
  });
}

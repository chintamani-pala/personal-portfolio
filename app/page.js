"use client"
import React, { useEffect, useMemo } from 'react';
import { usePortfolio } from '@/hooks/usePortfolio';

export const dynamic = 'force-dynamic';

import AboutSection from "./components/homepage/about";
import Blog from "./components/homepage/blog";
import ContactSection from "./components/homepage/contact";
import Education from "./components/homepage/education";
import Experience from "./components/homepage/experience";
import HeroSection from "./components/homepage/hero-section";
import Projects from "./components/homepage/projects";
import Skills from "./components/homepage/skills";
import Github from "./components/homepage/github";
import security from "./security"
import Chatbot from "./components/chatbot/Chatbot";
import { HeroShimmer, AboutShimmer, SkillsShimmer, ProjectsShimmer, ExperienceShimmer, EducationShimmer, ContactShimmer, GithubShimmer } from "./components/shimmer";

export default function Home() {
  const { portfolio, loading, error } = usePortfolio();

  const personalData = useMemo(() => {
    if (!portfolio) return null;
    const profile = portfolio.profile || {};
    const contact = portfolio.contact || {};
    const professions = portfolio.professions || [];
    const socialLinks = portfolio.social_links || [];

    const links = {};
    socialLinks.forEach((link) => {
      links[link.platform] = link.url;
    });

    return {
      name: profile.name || '',
      profile: profile.profile_image || '',
      profile2: profile.profile_image_2 || '',
      description: profile.description || '',
      profession: professions.length ? professions.map((p) => p.profession) : [],
      email: contact.email || '',
      phone: contact.phone || '',
      address: contact.address || '',
      github: links.github || '',
      linkedIn: links.linkedin || '',
      facebook: links.facebook || '',
      twitter: links.twitter || '',
      stackOverflow: links.stackoverflow || '',
      resume: profile.resume_url || '',
      leetcode: profile.leetcode_url || '',
      githubUserName: profile.github_username || '',
      devUsername: profile.dev_username || '',
    };
  }, [portfolio]);

  const skills = useMemo(() => {
    if (!portfolio?.skills?.length) return [];
    return portfolio.skills.map((s) => s.name);
  }, [portfolio]);

  const featuredProjects = useMemo(() => {
    if (!portfolio?.projects?.length) return [];
    return portfolio.projects
      .filter((p) => p.featured)
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description || "",
        tools: Array.isArray(p.tools) ? p.tools : [],
        role: p.role || "",
        links: (p.links || [])
          .filter((l) => l.url)
          .sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
      }));
  }, [portfolio]);

  const experiences = useMemo(() => {
    if (!portfolio?.experiences?.length) return [];
    return portfolio.experiences
      .filter((e) => !e.featured)
      .map((e) => ({
        id: e.id,
        title: e.title,
        company: e.company,
        duration: `${e.start_date || ""} - ${e.is_current ? "Present" : e.end_date || ""}`,
        description: e.descriptions?.map((d) => d.description) || [],
      }));
  }, [portfolio]);

  const featuredExperiences = useMemo(() => {
    if (!portfolio?.experiences?.length) return [];
    return portfolio.experiences
      .filter((e) => e.featured)
      .map((e) => ({
        id: e.id,
        title: e.title,
        company: e.company,
        duration: `${e.start_date || ""} - ${e.is_current ? "Present" : e.end_date || ""}`,
        description: e.descriptions?.map((d) => d.description) || [],
      }));
  }, [portfolio]);

  const educations = useMemo(() => {
    if (!portfolio?.education?.length) return [];
    return portfolio.education.map((e) => ({
      id: e.id,
      title: e.title,
      duration: `${e.start_year || ""} - ${e.end_year || ""}`,
      institution: e.institution,
      status: e.status,
    }));
  }, [portfolio]);

  useEffect(() => {
    security();
  }, []);

  if (loading) {
    return (
      <>
        <HeroShimmer />
        <AboutShimmer />
        <ProjectsShimmer />
        <SkillsShimmer />
        <ExperienceShimmer />
        <EducationShimmer />
        <GithubShimmer />
        <ContactShimmer />
      {/*<Chatbot />*/}
      </>
    );
  }

  if (error) {
    console.error("Portfolio load error:", error);
  }

  if (!personalData) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <p>No portfolio data available. Please sync from the backend.</p>
      </div>
    );
  }

  return (
    <>
      <HeroSection data={personalData} />
      <AboutSection data={personalData} />
      <Projects data={featuredProjects} />
      <Skills data={skills} />
      {featuredExperiences.length > 0 && <Experience data={featuredExperiences} title="Featured Experiences" />}
      <Experience data={experiences} />
      <Education data={educations} />
      <Blog data={personalData} />
      <Github data={personalData} />
      <ContactSection data={personalData} />
    {/*<Chatbot />*/}
    </>
  );
}

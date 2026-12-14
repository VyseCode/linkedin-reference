"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldLabel, Input, Textarea } from "@/components/ui/Input";
import { api } from "@/lib/api-client";
import type { ProfileDTO } from "@/lib/domain/types";

interface ExperienceDraft {
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

interface EducationDraft {
  school: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  description: string;
}

function toInputDate(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "";
}

function toIso(v: string): string | null {
  if (!v) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function EditProfileModal({
  open,
  profile,
  onClose,
  onSaved,
}: {
  open: boolean;
  profile: ProfileDTO | null;
  onClose: () => void;
  onSaved: (profile: ProfileDTO) => void;
}) {
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [about, setAbout] = useState("");
  const [location, setLocation] = useState("");
  const [avatarHue, setAvatarHue] = useState(210);
  const [bannerHue, setBannerHue] = useState(210);
  const [openToWork, setOpenToWork] = useState(false);
  const [experience, setExperience] = useState<ExperienceDraft[]>([]);
  const [education, setEducation] = useState<EducationDraft[]>([]);
  const [skillsText, setSkillsText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !profile) return;
    const t = setTimeout(() => {
    setName(profile.name);
    setHeadline(profile.headline);
    setAbout(profile.about);
    setLocation(profile.location);
    setAvatarHue(profile.avatarHue);
    setBannerHue(profile.bannerHue);
    setOpenToWork(profile.openToWork);
    setExperience(
      profile.experience.map((e) => ({
        title: e.title,
        company: e.company,
        location: e.location,
        startDate: toInputDate(e.startDate),
        endDate: toInputDate(e.endDate),
        current: e.current,
        description: e.description,
      })),
    );
    setEducation(
      profile.education.map((e) => ({
        school: e.school,
        degree: e.degree,
        field: e.field,
        startDate: toInputDate(e.startDate),
        endDate: toInputDate(e.endDate),
        description: e.description,
      })),
    );
    setSkillsText(profile.skills.map((s) => s.name).join(", "));
    setError("");
    }, 0);
    return () => clearTimeout(t);
  }, [open, profile]);

  if (!profile) return null;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 50);
      const data = await api.patch<{ profile: ProfileDTO }>("/api/profile/me", {
        name: name.trim(),
        headline: headline.trim(),
        about: about.trim(),
        location: location.trim(),
        avatarHue,
        bannerHue,
        openToWork,
        experience: experience
          .filter((e) => e.title.trim() && e.company.trim())
          .map((e) => ({
            title: e.title.trim(),
            company: e.company.trim(),
            location: e.location.trim(),
            startDate: toIso(e.startDate),
            endDate: e.current ? null : toIso(e.endDate),
            current: e.current,
            description: e.description.trim(),
          })),
        education: education
          .filter((e) => e.school.trim())
          .map((e) => ({
            school: e.school.trim(),
            degree: e.degree.trim(),
            field: e.field.trim(),
            startDate: toIso(e.startDate),
            endDate: toIso(e.endDate),
            description: e.description.trim(),
          })),
        skills,
      });
      onSaved(data.profile);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your profile");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit profile" wide>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel label="Full name" htmlFor="edit-name" />
            <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
          </div>
          <div>
            <FieldLabel label="Location" htmlFor="edit-location" />
            <Input id="edit-location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="City, Country" />
          </div>
        </div>

        <div>
          <FieldLabel label="Headline" htmlFor="edit-headline" hint="Appears under your name everywhere" />
          <Input id="edit-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={220} />
        </div>

        <div>
          <FieldLabel label="About" htmlFor="edit-about" />
          <Textarea id="edit-about" value={about} onChange={(e) => setAbout(e.target.value)} rows={4} maxLength={2600} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel label="Profile photo color" htmlFor="edit-avatar-hue" hint="Simulated avatar artwork" />
            <input id="edit-avatar-hue" type="range" min={0} max={360} value={avatarHue} onChange={(e) => setAvatarHue(Number(e.target.value))} className="w-full accent-[#0a66c2]" />
          </div>
          <div>
            <FieldLabel label="Banner color" htmlFor="edit-banner-hue" hint="Simulated banner artwork" />
            <input id="edit-banner-hue" type="range" min={0} max={360} value={bannerHue} onChange={(e) => setBannerHue(Number(e.target.value))} className="w-full accent-[#0a66c2]" />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border-subtle bg-bg-hover/50 px-3 py-2.5">
          <input
            type="checkbox"
            checked={openToWork}
            onChange={(e) => setOpenToWork(e.target.checked)}
            className="h-4 w-4 accent-[#0a66c2]"
          />
          <span className="text-sm">
            <span className="font-semibold text-text-primary">#OpenToWork</span>{" "}
            <span className="text-text-secondary">— show the green banner on your profile and posts</span>
          </span>
        </label>

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Experience</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setExperience((ex) => [
                  ...ex,
                  { title: "", company: "", location: "", startDate: "", endDate: "", current: false, description: "" },
                ])
              }
            >
              + Add role
            </Button>
          </div>
          <div className="mt-2 space-y-3">
            {experience.map((exp, i) => (
              <div key={i} className="rounded-lg border border-border-subtle p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel label="Title" htmlFor={`exp-title-${i}`} />
                    <Input id={`exp-title-${i}`} value={exp.title} onChange={(e) => setExperience((ex) => ex.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                  </div>
                  <div>
                    <FieldLabel label="Company" htmlFor={`exp-company-${i}`} />
                    <Input id={`exp-company-${i}`} value={exp.company} onChange={(e) => setExperience((ex) => ex.map((x, j) => (j === i ? { ...x, company: e.target.value } : x)))} />
                  </div>
                  <div>
                    <FieldLabel label="Start date" htmlFor={`exp-start-${i}`} />
                    <Input id={`exp-start-${i}`} type="date" value={exp.startDate} onChange={(e) => setExperience((ex) => ex.map((x, j) => (j === i ? { ...x, startDate: e.target.value } : x)))} />
                  </div>
                  <div>
                    <FieldLabel label="End date" htmlFor={`exp-end-${i}`} />
                    <Input id={`exp-end-${i}`} type="date" value={exp.endDate} disabled={exp.current} onChange={(e) => setExperience((ex) => ex.map((x, j) => (j === i ? { ...x, endDate: e.target.value } : x)))} />
                  </div>
                </div>
                <label className="mt-2 flex items-center gap-2 text-sm text-text-secondary">
                  <input
                    type="checkbox"
                    checked={exp.current}
                    onChange={(e) => setExperience((ex) => ex.map((x, j) => (j === i ? { ...x, current: e.target.checked } : x)))}
                    className="h-4 w-4 accent-[#0a66c2]"
                  />
                  I currently work in this role
                </label>
                <div className="mt-2">
                  <FieldLabel label="Description" htmlFor={`exp-desc-${i}`} />
                  <Textarea id={`exp-desc-${i}`} value={exp.description} rows={2} onChange={(e) => setExperience((ex) => ex.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                </div>
                <button
                  type="button"
                  className="mt-2 text-xs font-medium text-danger hover:underline"
                  onClick={() => setExperience((ex) => ex.filter((_, j) => j !== i))}
                >
                  Remove role
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Education</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setEducation((ed) => [...ed, { school: "", degree: "", field: "", startDate: "", endDate: "", description: "" }])
              }
            >
              + Add education
            </Button>
          </div>
          <div className="mt-2 space-y-3">
            {education.map((edu, i) => (
              <div key={i} className="rounded-lg border border-border-subtle p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel label="School" htmlFor={`edu-school-${i}`} />
                    <Input id={`edu-school-${i}`} value={edu.school} onChange={(e) => setEducation((ed) => ed.map((x, j) => (j === i ? { ...x, school: e.target.value } : x)))} />
                  </div>
                  <div>
                    <FieldLabel label="Degree" htmlFor={`edu-degree-${i}`} />
                    <Input id={`edu-degree-${i}`} value={edu.degree} onChange={(e) => setEducation((ed) => ed.map((x, j) => (j === i ? { ...x, degree: e.target.value } : x)))} />
                  </div>
                  <div>
                    <FieldLabel label="Field of study" htmlFor={`edu-field-${i}`} />
                    <Input id={`edu-field-${i}`} value={edu.field} onChange={(e) => setEducation((ed) => ed.map((x, j) => (j === i ? { ...x, field: e.target.value } : x)))} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <FieldLabel label="Start" htmlFor={`edu-start-${i}`} />
                      <Input id={`edu-start-${i}`} type="date" value={edu.startDate} onChange={(e) => setEducation((ed) => ed.map((x, j) => (j === i ? { ...x, startDate: e.target.value } : x)))} />
                    </div>
                    <div>
                      <FieldLabel label="End" htmlFor={`edu-end-${i}`} />
                      <Input id={`edu-end-${i}`} type="date" value={edu.endDate} onChange={(e) => setEducation((ed) => ed.map((x, j) => (j === i ? { ...x, endDate: e.target.value } : x)))} />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-2 text-xs font-medium text-danger hover:underline"
                  onClick={() => setEducation((ed) => ed.filter((_, j) => j !== i))}
                >
                  Remove education
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel label="Skills" htmlFor="edit-skills" hint="Comma-separated. Endorsements you have received are preserved." />
          <Textarea id="edit-skills" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} rows={2} placeholder="TypeScript, Product Strategy, Mentoring" />
        </div>

        {error ? (
          <p className="text-sm font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-border-subtle pt-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void save()} loading={busy}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}

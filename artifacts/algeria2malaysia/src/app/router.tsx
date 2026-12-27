import { lazy, useEffect } from "react";
import type { Page, PageState } from "@/types";
import { universityByPage } from "@/data/universities";
import HomePage from "@/pages/home/HomePage";

// Each page is its own file, downloaded when it is opened (or just before, see below).
const load = {
  universities: () => import("@/pages/universities/UniversitiesPage"),
  courses: () => import("@/pages/universities/UniversityCoursesPage"),
  compare: () => import("@/pages/universities/CompareUniversitiesPage"),
  search: () => import("@/pages/search/GlobalSearchPage"),
  institutes: () => import("@/pages/institutes/InstituteListPage"),
  cambright: () => import("@/pages/institutes/detail/CambrightPage"),
  apply: () => import("@/pages/apply/ApplyPage"),
};
const UniversitiesPage = lazy(load.universities);
const UniversityCoursesPage = lazy(load.courses);
const CompareUniversitiesPage = lazy(load.compare);
const GlobalSearchPage = lazy(load.search);
const InstituteListPage = lazy(load.institutes);
const CambrightPage = lazy(load.cambright);
const ApplyPage = lazy(load.apply);
const APUBrochurePage = lazy(() => import("@/pages/universities/APUBrochurePage"));
const StudentFormPage = lazy(() => import("@/pages/form/StudentFormPage"));
const ThankYouPage = lazy(() => import("@/pages/apply/ThankYouPage"));
const ConsultationPage = lazy(() => import("@/pages/consultation/ConsultationPage"));
const BlogPage = lazy(() => import("@/pages/blog/BlogPage"));
const NotFound = lazy(() => import("@/pages/not-found"));

const UNIVERSITY_PAGES: Page[] = [
  "upm", "apu", "taylors", "mmu", "unikl", "lincoln",
  "utp", "utm", "utem", "ucsi", "cityu-courses", "sunway",
];

export const PAGES_WITH_NAVBAR = new Set<Page>([
  "home", "universities", "institutes", "blog", ...UNIVERSITY_PAGES,
  "search", "compare", "consultation", "cambright-institute",
  "apply", "uni-apply", "thank-you", "apu-brochure", "student-form",
]);

export const PAGES_WITH_FOOTER = new Set<Page>([
  "home", "universities", "institutes", "blog", ...UNIVERSITY_PAGES,
  "search", "compare", "cambright-institute",
]);

/** These pages already carry their own WhatsApp / form buttons. */
export const PAGES_WITH_OWN_CONTACT = new Set<Page>([
  "apu-brochure", "student-form", "consultation", "uni-apply", "thank-you", "apply",
]);

interface RouterProps {
  page: Page;
  state: PageState;
}

export default function Router({ page, state }: RouterProps) {
  // Once the visitor is reading, fetch the main pages quietly so the next click opens at once.
  useEffect(() => {
    const t = setTimeout(() => Object.values(load).forEach((fn) => void fn().catch(() => {})), 4000);
    return () => clearTimeout(t);
  }, []);

  const university = universityByPage(page);
  if (university) return <UniversityCoursesPage university={university} />;

  switch (page) {
    case "home":                return <HomePage />;
    case "universities":        return <UniversitiesPage />;
    case "compare":             return <CompareUniversitiesPage />;
    case "apu-brochure":        return <APUBrochurePage />;
    case "student-form":        return <StudentFormPage />;
    case "institutes":          return <InstituteListPage />;
    case "cambright-institute": return <CambrightPage />;
    case "apply":               return <ApplyPage start={state} />;
    case "uni-apply":           return <ApplyPage start={{ ...state, type: "university" }} />;
    case "thank-you":           return <ThankYouPage failedFiles={state.failedFiles} />;
    case "search":              return <GlobalSearchPage />;
    case "consultation":        return <ConsultationPage />;
    case "blog":                return <BlogPage />;
    default:                    return <NotFound />;
  }
}

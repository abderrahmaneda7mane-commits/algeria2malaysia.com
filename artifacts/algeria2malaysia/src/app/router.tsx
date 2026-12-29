import { lazy, useEffect, type ComponentType } from "react";
import type { Page, PageState } from "@/types";
import HomePage from "@/pages/home/HomePage";

// Each page is its own file, downloaded when it is opened (or just before, see below).
const load = {
  universities: () => import("@/pages/universities/UniversitiesPage"),
  compare: () => import("@/pages/universities/CompareUniversitiesPage"),
  search: () => import("@/pages/search/GlobalSearchPage"),
  institutes: () => import("@/pages/institutes/InstituteListPage"),
  cambright: () => import("@/pages/institutes/detail/CambrightPage"),
  apply: () => import("@/pages/apply/ApplyPage"),
};
const UniversitiesPage = lazy(load.universities);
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

const COURSE_PAGES: Partial<Record<Page, ComponentType>> = {
  upm: lazy(() => import("@/pages/universities/courses/UPMCoursesPage")),
  apu: lazy(() => import("@/pages/universities/courses/APUCoursesPage")),
  taylors: lazy(() => import("@/pages/universities/courses/TaylorsCoursesPage")),
  mmu: lazy(() => import("@/pages/universities/courses/MMUCoursesPage")),
  unikl: lazy(() => import("@/pages/universities/courses/UniKLCoursesPage")),
  lincoln: lazy(() => import("@/pages/universities/courses/LincolnCoursesPage")),
  utp: lazy(() => import("@/pages/universities/courses/UTPCoursesPage")),
  utm: lazy(() => import("@/pages/universities/courses/UTMCoursesPage")),
  utem: lazy(() => import("@/pages/universities/courses/UTeMCoursesPage")),
  ucsi: lazy(() => import("@/pages/universities/courses/UCSICoursesPage")),
  "cityu-courses": lazy(() => import("@/pages/universities/courses/CityUCoursesPage")),
  sunway: lazy(() => import("@/pages/universities/courses/SunwayCoursesPage")),
};
const UNIVERSITY_PAGES = Object.keys(COURSE_PAGES) as Page[];

export const PAGES_WITH_NAVBAR = new Set<Page>([
  "home", "universities", "institutes", "blog", ...UNIVERSITY_PAGES,
  "search", "compare", "consultation", "cambright-institute",
  "apply", "uni-apply", "thank-you", "apu-brochure", "student-form",
]);

export const PAGES_WITH_FOOTER = new Set<Page>([
  "home", "universities", "institutes", "blog", ...UNIVERSITY_PAGES,
  "search", "compare", "cambright-institute",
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

  const CoursePage = COURSE_PAGES[page];
  if (CoursePage) return <CoursePage />;

  switch (page) {
    case "home":                return <HomePage />;
    case "universities":        return <UniversitiesPage />;
    case "compare":             return <CompareUniversitiesPage />;
    case "apu-brochure":        return <APUBrochurePage />;
    case "student-form":        return <StudentFormPage />;
    case "institutes":          return <InstituteListPage />;
    case "cambright-institute": return <CambrightPage />;
    case "apply":               return <div className="site"><ApplyPage start={state} /></div>;
    case "uni-apply":           return <div className="site"><ApplyPage start={{ ...state, type: "university" }} /></div>;
    case "thank-you":           return <div className="site"><ThankYouPage failedFiles={state.failedFiles} /></div>;
    case "search":              return <GlobalSearchPage />;
    case "consultation":        return <ConsultationPage />;
    case "blog":                return <BlogPage />;
    default:                    return <NotFound />;
  }
}

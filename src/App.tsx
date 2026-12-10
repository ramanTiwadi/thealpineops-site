import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import baseUrl from "./constants/baseUrl";
import Home from "./pages/Home/Home";
import Header from "./components/Header/Header";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import type { Program } from "./types/Program";
import type { BlogPost } from "./types/Blog";

const Programs = lazy(() => import("./pages/Programs/Programs"));
const ProgramDetail = lazy(() => import("./pages/Programs/ProgramDetail"));
const About = lazy(() => import("./pages/About/About"));
const Archives = lazy(() => import("./pages/Archives/Archives"));
const Contact = lazy(() => import("./pages/Contact/Contact"));
const Blogs = lazy(() => import("./pages/Blogs/Blogs"));
const BlogDetail = lazy(() => import("./pages/Blogs/BlogDetail"));
const MountainPro = lazy(() => import("./pages/MountainPro/MountainPro"));

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
};

const SITE_URL = "https://thealpineops.com";
const DEFAULT_TITLE = "The Alpine Ops | Alpine Operations and Expeditions";
const DEFAULT_DESCRIPTION =
  "The Alpine Ops, also known as Alpine Operations and Expeditions, offers guided Himalayan treks, expeditions, mountaineering training, and outdoor fitness programs.";

const SEO_ROUTES: Record<
  string,
  { title: string; description: string; path: string }
> = {
  "/": {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    path: "/",
  },
  "/programs": {
    title: "Programs | The Alpine Ops",
    description:
      "Explore upcoming treks, expeditions, and mountain training programs from The Alpine Ops.",
    path: "/programs",
  },
  "/about": {
    title: "About | The Alpine Ops",
    description:
      "Learn about The Alpine Ops, the philosophy behind Alpine Operations and Expeditions, and the team leading the mission.",
    path: "/about",
  },
  "/archives": {
    title: "Archives | The Alpine Ops",
    description:
      "Browse past programs, expeditions, and training journeys completed by The Alpine Ops.",
    path: "/archives",
  },
  "/blogs": {
    title: "Blogs | The Alpine Ops",
    description:
      "Read field notes, updates, and stories from The Alpine Ops and Alpine Operations and Expeditions.",
    path: "/blogs",
  },
  "/contact": {
    title: "Contact | The Alpine Ops",
    description:
      "Contact The Alpine Ops for guided treks, expeditions, Mountain Pro, and training inquiries.",
    path: "/contact",
  },
  "/mountain-pro": {
    title: "Mountain Pro | The Alpine Ops",
    description:
      "Discover Mountain Pro, the structured outdoor training system from The Alpine Ops.",
    path: "/mountain-pro",
  },
};

const upsertMetaTag = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector(selector) as HTMLMetaElement | null;

  if (!element) {
    element = document.createElement("meta");
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element?.setAttribute(key, value);
  });
};

const upsertCanonicalLink = (href: string) => {
  let link = document.head.querySelector(
    'link[rel="canonical"]',
  ) as HTMLLinkElement | null;

  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }

  link.href = href;
};

const SeoManager = () => {
  const location = useLocation();

  useEffect(() => {
    let isCurrent = true;

    const applySeo = (
      title: string,
      description: string,
      canonicalPath: string,
    ) => {
      if (!isCurrent) return;

      const canonicalUrl = new URL(canonicalPath, SITE_URL).toString();

      document.title = title;
      upsertMetaTag('meta[name="description"]', {
        name: "description",
        content: description,
      });
      upsertMetaTag('meta[property="og:title"]', {
        property: "og:title",
        content: title,
      });
      upsertMetaTag('meta[property="og:description"]', {
        property: "og:description",
        content: description,
      });
      upsertMetaTag('meta[property="og:url"]', {
        property: "og:url",
        content: canonicalUrl,
      });
      upsertMetaTag('meta[name="twitter:title"]', {
        name: "twitter:title",
        content: title,
      });
      upsertMetaTag('meta[name="twitter:description"]', {
        name: "twitter:description",
        content: description,
      });
      upsertCanonicalLink(canonicalUrl);
    };

    const updateSeo = async () => {
      const pathname = location.pathname || "/";
      const routeSeo = SEO_ROUTES[pathname];

      if (routeSeo) {
        applySeo(routeSeo.title, routeSeo.description, routeSeo.path);
        return;
      }

      if (pathname.startsWith("/programs/")) {
        const slug = pathname.replace("/programs/", "");
        const [{ default: programs }, { findProgramBySlug, getProgramPath }] =
          await Promise.all([
            import("./data/programs.json"),
            import("./utils/programs"),
          ]);
        const program = findProgramBySlug(programs as Program[], slug);

        if (program) {
          const snapshot = program.detail.snapshot;
          const description = typeof snapshot === "string"
            ? snapshot
            : snapshot[0] || program.summary;
          applySeo(
            `${program.title} | The Alpine Ops`,
            description,
            getProgramPath(program.slug),
          );
          return;
        }
      } else if (pathname.startsWith("/blogs/")) {
        const slug = pathname.replace("/blogs/", "");
        const [{ default: blogPosts }, { findBlogBySlug }] = await Promise.all([
          import("./data/blogs.json"),
          import("./utils/blogs"),
        ]);
        const blog = findBlogBySlug(blogPosts as BlogPost[], slug);

        if (blog) {
          applySeo(
            `${blog.title} | The Alpine Ops`,
            blog.excerpt,
            `/blogs/${slug}`,
          );
          return;
        }
      }

      applySeo(DEFAULT_TITLE, DEFAULT_DESCRIPTION, pathname);
    };

    void updateSeo().catch(() =>
      applySeo(DEFAULT_TITLE, DEFAULT_DESCRIPTION, location.pathname || "/"),
    );

    return () => {
      isCurrent = false;
    };
  }, [location.pathname]);

  return null;
};

const App = () => {
  const [collapsed, setCollapsed] = useState(true);
  const routerBase = baseUrl === "/" ? "/" : baseUrl.replace(/\/$/, "");

  return (
    <BrowserRouter basename={routerBase}>
      <ScrollToTop />
      <SeoManager />
      <div className="appShell">
        <Header />
        <Navbar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
        <div className="pageShell">
          <Suspense fallback={<div role="status">Loading page…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/programs" element={<Programs />} />
              <Route path="/programs/:slug" element={<ProgramDetail />} />
              <Route path="/archives" element={<Archives />} />
              <Route path="/about" element={<About />} />
              <Route path="/blogs" element={<Blogs />} />
              <Route path="/blogs/:slug" element={<BlogDetail />} />
              <Route path="/mountain-pro" element={<MountainPro />} />
              <Route path="/contact" element={<Contact />} />
            </Routes>
          </Suspense>
          <Footer />
        </div>
      </div>
    </BrowserRouter>
  );
};

export default App;

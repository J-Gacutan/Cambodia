import {
  Banner,
  Bullseye,
  Flex,
  FlexItem,
  Label,
  Masthead,
  MastheadBrand,
  MastheadContent,
  MastheadLogo,
  MastheadMain,
  MastheadToggle,
  Nav,
  NavItem,
  NavList,
  Page,
  PageSection,
  PageSidebar,
  PageSidebarBody,
  PageToggleButton,
  SkipToContent,
  Spinner
} from "@patternfly/react-core";
import { lazy, Suspense, useEffect, useState } from "react";
import { StepRail } from "./flow/StepRail";
import { hrefForStep, stepFromHash, type StepId } from "./flow/steps";
import { loadManifest } from "./lib/bundle";
import { BUNDLE_VERSION } from "./lib/env";
import { hashPath, useHash } from "./lib/hash";
import { useBundle } from "./lib/useBundle";

const HomePage = lazy(() => import("./pages/HomePage"));
const ChangePage = lazy(() => import("./pages/ChangePage"));
const MapPage = lazy(() => import("./pages/MapPage"));
const CasesPage = lazy(() => import("./pages/CasesPage"));
const LicencePage = lazy(() => import("./pages/LicencePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const AccountsPage = lazy(() => import("./pages/AccountsPage"));

function useBelowMd() {
  const [below, setBelow] = useState(() => window.matchMedia("(max-width: 47.9375rem)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 47.9375rem)");
    const on = () => setBelow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return below;
}

function route(hash: string) {
  const path = hashPath(hash);
  switch (path) {
    case "change":
      return <ChangePage />;
    case "map":
      return <MapPage />;
    case "cases":
      return <CasesPage />;
    case "act":
      return <LicencePage />;
    case "accounts":
      return <AccountsPage />;
    case "licence":
    case "law":
    case "about":
      // Masthead Licence / Law notes open the methods / pack notes page (AU spelling).
      // Act is only `#act` — `#licence` is no longer an Act alias.
      return <AboutPage />;
    case "home":
    default:
      return <HomePage />;
  }
}

export default function App() {
  const hash = useHash("#home");
  const belowMd = useBelowMd();
  const [navOpen, setNavOpen] = useState(false);
  const manifest = useBundle(loadManifest);
  const version = manifest.data?.version ?? BUNDLE_VERSION;
  const publicReady = manifest.data?.public_ready === true;
  const currentStep = stepFromHash(hash);
  const path = hashPath(hash);
  const onAbout = path === "about" || path === "licence" || path === "law";
  const onAccounts = path === "accounts";

  useEffect(() => {
    if (onAccounts) {
      document.title = publicReady
        ? "Cambodia Ocean Accounts"
        : "Cambodia Ocean Accounts, INTERNAL draft";
      return;
    }
    document.title = publicReady
      ? "Cambodia restoration screen"
      : "Cambodia restoration screen, INTERNAL prototype";
  }, [publicReady, onAccounts]);

  useEffect(() => {
    setNavOpen(false);
  }, [hash, belowMd]);

  const goStep = (step: StepId) => {
    window.location.hash = hrefForStep(step);
  };

  // Brand masthead — About / Licence are text links (module 11); steps stay in the rail elsewhere.
  const masthead = (
    <Masthead display={{ default: "inline" }}>
      <MastheadMain>
        {belowMd && (
          <MastheadToggle>
            <PageToggleButton
              aria-label="Main navigation"
              isSidebarOpen={navOpen}
              onSidebarToggle={() => setNavOpen((open) => !open)}
              isHamburgerButton
              hamburgerVariant={navOpen ? "collapse" : "expand"}
            />
          </MastheadToggle>
        )}
        <MastheadBrand>
          <MastheadLogo href={onAccounts ? "#accounts" : "#home"} className="khm-brand-link">
            <span className="khm-brand">
              <span className="khm-brand-name">
                {onAccounts ? "Cambodia Ocean Accounts" : "Cambodia restoration screen"}
              </span>
              <Label isCompact color={publicReady ? "blue" : "orange"}>
                {publicReady ? "Open-cleared" : "INTERNAL"}
              </Label>
            </span>
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent>
        <div className="khm-masthead-links">
          {onAccounts ? (
            <a href="#home">Restoration screen</a>
          ) : (
            <a href="#accounts">Ocean Accounts</a>
          )}
          <a href="#about">About</a>
          <a href="#licence">Licence</a>
        </div>
      </MastheadContent>
    </Masthead>
  );

  return (
    <Flex
      className={onAccounts ? "khm-shell khm-shell-accounts" : "khm-shell"}
      direction={{ default: "column" }}
      gap={{ default: "gapNone" }}
      spacer={{ default: "spacerNone" }}
      alignItems={{ default: "alignItemsStretch" }}
    >
      {!publicReady && (
        <FlexItem>
          <Banner color="red" className="khm-banner" role="status">
            This build is still an internal draft — not cleared for public sharing. See{" "}
            <a href="#about">About this pack</a> for notes.
          </Banner>
        </FlexItem>
      )}
      <FlexItem className="khm-shell-page" grow={{ default: "grow" }}>
        <Page
          masthead={masthead}
          sidebar={
            belowMd && navOpen ? (
              <PageSidebar isSidebarOpen>
                <PageSidebarBody>
                  <Nav aria-label="Restoration screen">
                    <NavList>
                      <NavItem
                        itemId="#home"
                        to="#home"
                        isActive={currentStep === "frame"}
                        onClick={() => setNavOpen(false)}
                      >
                        1. Frame
                      </NavItem>
                      <NavItem
                        itemId="#change"
                        to="#change"
                        isActive={currentStep === "locate"}
                        onClick={() => setNavOpen(false)}
                      >
                        2. Locate
                      </NavItem>
                      <NavItem
                        itemId="#cases"
                        to="#cases"
                        isActive={currentStep === "means"}
                        onClick={() => setNavOpen(false)}
                      >
                        3. Means
                      </NavItem>
                      <NavItem
                        itemId="#map"
                        to="#map"
                        isActive={currentStep === "read"}
                        onClick={() => setNavOpen(false)}
                      >
                        4. Read
                      </NavItem>
                      <NavItem
                        itemId="#act"
                        to="#act"
                        isActive={currentStep === "act"}
                        onClick={() => setNavOpen(false)}
                      >
                        5. Act
                      </NavItem>
                    </NavList>
                  </Nav>
                  <Nav aria-label="Separate products">
                    <NavList>
                      <NavItem
                        itemId="#accounts"
                        to="#accounts"
                        isActive={onAccounts}
                        onClick={() => setNavOpen(false)}
                      >
                        Ocean Accounts
                      </NavItem>
                      <NavItem itemId="#about" to="#about" isActive={onAbout} onClick={() => setNavOpen(false)}>
                        About
                      </NavItem>
                    </NavList>
                  </Nav>
                </PageSidebarBody>
              </PageSidebar>
            ) : null
          }
          onPageResize={() => undefined}
          skipToContent={<SkipToContent href="#main-content">Skip to content</SkipToContent>}
          mainContainerId="main-content"
        >
          {!onAccounts && (
            <PageSection
              padding={{ default: "noPadding" }}
              className="khm-rail-section"
              aria-label="Decision flow"
            >
              <StepRail current={currentStep} onSelect={goStep} />
            </PageSection>
          )}
          <Suspense
            fallback={
              <PageSection>
                <Bullseye>
                  <Spinner aria-label="Loading" />
                </Bullseye>
              </PageSection>
            }
          >
            {route(hash)}
          </Suspense>
        </Page>
      </FlexItem>
      <FlexItem>
        <footer className="khm-footer">
          <p className="khm-footer-quiet">
            Research prototype · not a product endorsement ·{" "}
            <a href="#about">About</a>
            {version ? ` · ${version}` : ""}
          </p>
        </footer>
      </FlexItem>
    </Flex>
  );
}

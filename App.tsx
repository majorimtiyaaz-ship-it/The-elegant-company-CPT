import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View } from './types';
import { Hero } from './components/Hero';
import { StatsCounter } from './components/StatsCounter';
import { Awards } from './components/Awards';
import { Services } from './components/Services';
import { TableStory } from './components/TableStory';
import { RestoreStory } from './components/RestoreStory';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { Testimonials } from './components/Testimonials';
import { FAQ } from './components/FAQ';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { StickyBookBar } from './components/BookCTA';
import { SketchCTA } from './components/SketchCTA';
import { CustomCursor } from './components/CustomCursor';
import { SEO } from './components/SEO';
import { CinematicLoader } from './components/CinematicLoader';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

// Register GSAP ScrollTrigger plugin safely once
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// Eleanor (VoiceAssistant) removed

function App() {
  // The hero text entrance waits for the loading screen. Repeat visits skip the intro, so start ready.
  const [introDone, setIntroDone] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('ec_intro_seen') === '1';
    } catch {
      return false;
    }
  });
  const handleIntroComplete = useCallback(() => setIntroDone(true), []);
  const [currentView, setCurrentView] = useState<View>(View.HOME);
  const [contactPrefill, setContactPrefill] = useState<{ details?: string; service?: string }>({});
  const lenisRef = useRef<any>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressTweenRef = useRef<((value: number) => void) | null>(null);

  const [activeSection, setActiveSection] = useState<'home' | 'portfolio' | 'contact'>('home');

  // Sync activeSection with currentView and scroll detection
  useEffect(() => {
    if (currentView === View.PORTFOLIO) {
      setActiveSection('portfolio');
    } else if (currentView === View.CONTACT) {
      setActiveSection('contact');
    }
  }, [currentView]);

  // Dynamic Scroll Section Tracker for Premium Real-Time SEO Tag Updates
  useEffect(() => {
    const sections = ['home', 'portfolio', 'contact'];
    const observers = sections.map(id => {
      const el = document.getElementById(id);
      if (!el) return null;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveSection(id as 'home' | 'portfolio' | 'contact');
          }
        },
        {
          rootMargin: '-30% 0px -30% 0px', // Trigger when section occupies the middle of the viewport
        }
      );
      observer.observe(el);
      return { observer, el };
    });

    return () => {
      observers.forEach(item => {
        if (item) {
          item.observer.unobserve(item.el);
        }
      });
    };
  }, []);

  // Butter Smooth Scroll with Lenis & GSAP ScrollTrigger Integration
  useEffect(() => {
    // Instantiate Native Lenis
    const lenisInstance = new Lenis({
      duration: 1.4,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // easeOutExpo inertia
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
    });

    lenisRef.current = lenisInstance;

    // Smoothed scroll-progress bar, replacing Framer Motion's useScroll/useSpring
    if (progressBarRef.current) {
      progressTweenRef.current = gsap.quickTo(progressBarRef.current, 'scaleX', {
        duration: 0.3,
        ease: 'power2.out',
      });
    }

    // Standard requestAnimationFrame loop for Lenis
    let rafId: number;
    function raf(time: number) {
      lenisInstance.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // On Lenis scroll, update ScrollTrigger and the progress bar
    lenisInstance.on('scroll', (e: any) => {
      ScrollTrigger.update();
      if (progressTweenRef.current) {
        progressTweenRef.current(e.progress);
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      lenisInstance.destroy();
      lenisRef.current = null;
    };
  }, [currentView]);

  // Premium Scroll-Triggered Section Fade-In/Out Transitions
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const sections = ['home', 'portfolio', 'finishes', 'behind-the-scenes', 'process', 'testimonials', 'contact'];
    
    const ctx = gsap.context(() => {
      sections.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        // Soft physical connection: fade & scale slightly as they enter/leave active focus area
        gsap.fromTo(el,
          { opacity: 0.82, scale: 0.99 },
          {
            opacity: 1,
            scale: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 95%", // starts entering from bottom
              end: "top 15%",   // fully visible
              toggleActions: "play reverse play reverse",
              scrub: 0.6,       // luxurious physical scrub
            }
          }
        );
      });
    });

    return () => {
      ctx.revert();
    };
  }, [currentView]);

  const handleNavigate = (view: View, sectionId?: string, prefillData?: { details?: string; service?: string }) => {
    if (prefillData) {
      setContactPrefill(prefillData);
    }

    if (sectionId) {
      if (['home', 'portfolio', 'contact'].includes(sectionId)) {
        setActiveSection(sectionId as 'home' | 'portfolio' | 'contact');
      }
    } else {
      if (view === View.PORTFOLIO) {
        setActiveSection('portfolio');
      } else if (view === View.CONTACT) {
        setActiveSection('contact');
      } else {
        setActiveSection('home');
      }
    }

    // Cinematic fade-out of main container to soften navigation jump
    const mainEl = document.querySelector('main');
    if (mainEl) {
      gsap.to(mainEl, { opacity: 0.35, duration: 0.25, ease: "power1.inOut" });
    }

    const performScrollAndFadeIn = () => {
      const completeTransition = () => {
        // Fade the container back in with luxury ease
        if (mainEl) {
          gsap.to(mainEl, { opacity: 1, duration: 0.6, ease: "power2.out" });
        }
        // Subtly highlight and draw focus to destination section with dynamic scale
        if (sectionId) {
          const destSection = document.getElementById(sectionId);
          if (destSection) {
            // Transform-only (no filter): filters repaint the whole section and can stutter on phones
            gsap.fromTo(destSection,
              { scale: 0.985 },
              { scale: 1, duration: 0.9, ease: "expo.out" }
            );
          }
        }
      };

      if (sectionId) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(`#${sectionId}`, { 
            duration: 1.4, 
            offset: -80,
            onComplete: completeTransition
          });
        } else {
          const element = document.getElementById(sectionId);
          element?.scrollIntoView({ behavior: 'smooth' });
          setTimeout(completeTransition, 300);
        }
      } else {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { 
            duration: 1.1,
            onComplete: completeTransition
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(completeTransition, 200);
        }
      }
    };
    
    if (currentView !== view) {
      setCurrentView(view);
      setTimeout(performScrollAndFadeIn, 150);
    } else {
      performScrollAndFadeIn();
    }
  };

  const renderView = () => {
    switch (currentView) {
      case View.HOME:
      default:
        return (
          <>
            <div id="home" className="scroll-mt-0">
              <Hero onNavigate={handleNavigate} introReady={introDone} />
            </div>
            <Services />
            <StatsCounter />
            <Awards />
            <RestoreStory onStart={() => handleNavigate(View.HOME, 'enquiry-form', { service: 'restoration' })} />
            <div id="portfolio" className="scroll-mt-20">
              <Portfolio onNavigate={handleNavigate} />
            </div>
            <SketchCTA onStart={(service) => handleNavigate(View.HOME, 'enquiry-form', { service })} />
            <div id="process" className="scroll-mt-20">
              <Process />
            </div>
            <TableStory />
            <div id="testimonials" className="scroll-mt-20">
              <Testimonials />
            </div>
            <div id="faq" className="scroll-mt-20">
              <FAQ />
            </div>
            <div id="contact" className="scroll-mt-20">
              <Contact prefillData={contactPrefill} />
            </div>
          </>
        );
    }
  };

  // Define dynamic SEO meta properties based on user location & section
  const getSEOProps = () => {
    switch (activeSection) {
      case 'portfolio':
        return {
          title: "Custom Furniture Collection | The Elegant Company Cape Town",
          description: "Browse our showcase of custom built-in cupboards, kitchens, bedroom cabinets, wardrobes, and handcrafted wood creations across Cape Town.",
          keywords: "custom furniture collection Cape Town, custom kitchens portfolio, custom wardrobes Cape Town, built in cupboards Cape Town",
          canonical: "/"
        };
      case 'contact':
        return {
          title: "Contact Us & Get a Quotation | The Elegant Company Cape Town",
          description: "Contact The Elegant Company, based in Mitchells Plain, Cape Town, for custom furniture design, kitchen installations, or to get a custom cupboards quotation today.",
          keywords: "contact custom furniture Cape Town, kitchen installation quote Cape Town, built in cupboards quotation Cape Town, carpentry consultation Cape Town",
          canonical: "/"
        };
      case 'home':
      default:
        return {
          title: "Custom Furniture & Kitchens Cape Town | The Elegant Company",
          description: "Handcrafted custom furniture, kitchen installations, bedroom and built-in cabinets, and furniture restoration. Based in Mitchells Plain, Cape Town. Message us on WhatsApp.",
          keywords: "custom furniture Cape Town, kitchen installations Cape Town, built in cupboards Cape Town, solid wood furniture Cape Town, bedroom cupboards Cape Town, TV units Cape Town, wardrobes Cape Town, cabinet makers Cape Town, home improvement Cape Town, custom kitchens Cape Town, furniture restoration Cape Town",
          canonical: "/"
        };
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans relative bg-white">
      <SEO {...getSEOProps()} />
      {/* Refined Branded Cinematic Loading & Entrance Overlay */}
      <CinematicLoader onComplete={handleIntroComplete} onReveal={handleIntroComplete} />
      {/* Dynamic Scroll Progress Bar */}
      <div
        ref={progressBarRef}
        className="fixed top-0 left-0 right-0 h-1 bg-elegant-gold z-[9999] origin-left"
        style={{ transform: 'scaleX(0)' }}
      />
      <CustomCursor />
      <WhatsAppButton />
      <StickyBookBar />
      <main className="flex-grow">
        {renderView()}
      </main>
      <div id="site-footer">
        <Footer />
      </div>
    </div>
  );
}

export default App;
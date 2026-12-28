/*
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft, ChevronRight, Building2, ArrowRight, Stethoscope,
  HeartPulse, Shield, User, Sparkles, Menu, X, ArrowUpRight, Phone, MapPin,
  Linkedin, Facebook, Instagram, Dna, Zap, Droplets, Brain, Heart, Wind, AlertTriangle
} from "lucide-react";
import { PORTAL_OPTIONS, SubSector } from "@/config/portals";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import HeroHeartbeat from "@/components/HeroHeartbeat";
import heroHealthImage from "@/assets/hero-health.png";
import monitoringImage from "@/assets/monitoring.png";
import aiAnalysisImage from "@/assets/ai-analysis.png";
import labImage from "@/assets/lab.png";
import wellnessImage from "@/assets/wellness.png";
import endometrialCancerImage from "@/assets/endomentral cancer.png";
import diagnosticPathwayImage from "@/assets/Diagnostic pathway.jpg";
import structuredClinicalImage from "@/assets/Structured clinical summaries.webp";
import passiveActiveImage from "@/assets/Passive, active & clinical data streams unified in one platform.jpg";

const featureSVGs: Record<string, ReactNode> = {
  triage: (
    <svg viewBox="0 0 80 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" fill="#f0fdfa"/>
      <rect x="10" y="35" width="60" height="8" rx="4" fill="#0d9488"/>
      <rect x="20" y="22" width="40" height="8" rx="4" fill="#14b8a6"/>
      <rect x="28" y="48" width="24" height="8" rx="4" fill="#5eead4"/>
      <circle cx="40" cy="62" r="5" fill="#0f766e"/>
      <path d="M35 62 L40 57 L45 62" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  cdss: (
    <svg viewBox="0 0 80 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" fill="#f0fdfa"/>
      <rect x="12" y="15" width="56" height="50" rx="6" fill="#ccfbf1" stroke="#0d9488" strokeWidth="1.5"/>
      <rect x="20" y="25" width="40" height="4" rx="2" fill="#0d9488"/>
      <rect x="20" y="33" width="30" height="3" rx="1.5" fill="#5eead4"/>
      <rect x="20" y="40" width="35" height="3" rx="1.5" fill="#5eead4"/>
      <rect x="20" y="47" width="25" height="3" rx="1.5" fill="#5eead4"/>
      <circle cx="58" cy="58" r="8" fill="#0f766e"/>
      <path d="M54 58 L57 61 L62 55" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  multisource: (
    <svg viewBox="0 0 80 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" fill="#f0fdfa"/>
      <circle cx="40" cy="40" r="10" fill="#0d9488"/>
      <circle cx="15" cy="20" r="7" fill="#14b8a6"/>
      <circle cx="65" cy="20" r="7" fill="#14b8a6"/>
      <circle cx="15" cy="60" r="7" fill="#14b8a6"/>
      <circle cx="65" cy="60" r="7" fill="#14b8a6"/>
      <line x1="22" y1="24" x2="33" y2="33" stroke="#5eead4" strokeWidth="1.5"/>
      <line x1="58" y1="24" x2="47" y2="33" stroke="#5eead4" strokeWidth="1.5"/>
      <line x1="22" y1="56" x2="33" y2="47" stroke="#5eead4" strokeWidth="1.5"/>
      <line x1="58" y1="56" x2="47" y2="47" stroke="#5eead4" strokeWidth="1.5"/>
      <circle cx="15" cy="20" r="3" fill="#fff"/>
      <circle cx="65" cy="20" r="3" fill="#fff"/>
      <circle cx="15" cy="60" r="3" fill="#fff"/>
      <circle cx="65" cy="60" r="3" fill="#fff"/>
    </svg>
  ),
};

const features = [
  { title: "Smart Monitoring", desc: "Daily health tracking via wearables, smartphones & user inputs", image: monitoringImage, svg: null },
  { title: "AI Risk Analysis", desc: "Personalized PMOS & MAMH risk scoring with SHAP explainability", image: aiAnalysisImage, svg: null },
  { title: "Clinically Validated", desc: "Evidence-based screening with lab, ultrasound & EHR integration", image: labImage, svg: null },
  { title: "Digital Triage", desc: "Diagnostic pathway operative even without laboratory data", image: diagnosticPathwayImage, svg: null },
  { title: "Clinical Decision Support", desc: "Structured clinical summaries with HL7 FHIR-compatible exports", image: structuredClinicalImage, svg: null },
  { title: "Multi-Source Integration", desc: "Passive, active & clinical data streams unified in one platform", image: passiveActiveImage, svg: null },
];

const conditions = [
  { name: "Infertility", description: "Reproductive challenges affecting conception", icon: <Dna className="w-7 h-7 text-orange-500" /> },
  { name: "Dysmenorrhea", description: "Severe menstrual pain and cramping", icon: <Zap className="w-7 h-7 text-red-500" /> },
  { name: "Type-2 Diabetes", description: "Metabolic complications and insulin resistance", icon: <Droplets className="w-7 h-7 text-blue-500" /> },
  { name: "PMDD", description: "Premenstrual dysphoric disorder and mood changes", icon: <Brain className="w-7 h-7 text-purple-500" /> },
  { name: "Cardiovascular Disease", description: "Heart health risks and circulation issues", icon: <Heart className="w-7 h-7 text-red-600" /> },
  { name: "Chronic Stress & Anxiety", description: "Mental health impacts of hormonal imbalance", icon: <Wind className="w-7 h-7 text-amber-500" /> },
  { name: "Endometrial Cancer", description: "Uterine health monitoring and cancer prevention", icon: <img src={endometrialCancerImage} alt="Endometrial Cancer" className="w-11 h-11 object-contain bg-white rounded-full p-1" /> },
];


const sectorIcons: Record<string, ReactNode> = {
  admin: <Shield className="w-5 h-5" />,
  grace: <HeartPulse className="w-5 h-5" />,
  government: <Building2 className="w-5 h-5" />,
  hmo: <HeartPulse className="w-5 h-5" />,
  private: <Stethoscope className="w-5 h-5" />,
  patient: <User className="w-5 h-5" />,
};

const sectorColors: Record<string, string> = {
  admin: "from-slate-50 to-gray-50 border-slate-200 hover:border-slate-400",
  government: "from-green-50 to-emerald-50 border-green-200 hover:border-green-400",
  hmo: "from-blue-50 to-indigo-50 border-blue-200 hover:border-blue-400",
  private: "from-orange-50 to-amber-50 border-orange-200 hover:border-orange-400",
  patient: "from-teal-50 to-cyan-50 border-teal-200 hover:border-teal-400",
  grace: "from-rose-50 to-pink-50 border-rose-200 hover:border-rose-400",
};

const sectorIconBg: Record<string, string> = {
  admin: "bg-slate-600",
  government: "bg-green-600",
  hmo: "bg-blue-600",
  private: "bg-orange-600",
  patient: "bg-teal-600",
  grace: "bg-rose-600",
};

const WelcomeScreen = () => {
  const navigate = useNavigate();
  const { user, accessToken, routeAfterLogin } = useAuth();
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedSector, setExpandedSector] = useState<string | null>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (user && accessToken) {
      const dashboardRoute = routeAfterLogin(user);
      navigate(dashboardRoute);
    }
  }, [user, accessToken, navigate, routeAfterLogin]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      const savedScrollY = sessionStorage.getItem("welcomeScrollY");
      if (savedScrollY) {
        window.scrollTo(0, parseInt(savedScrollY, 10));
      }
      return;
    }
  }, []);

  useEffect(() => {
    return () => {
      sessionStorage.setItem("welcomeScrollY", window.scrollY.toString());
    };
  }, []);

  const navBackground = useTransform(
    scrollY,
    [0, 100],
    ["rgba(0,0,0,0)", "rgba(0,0,0,0.75)"]
  );

  const navShadow = useTransform(
    scrollY,
    [0, 100],
    ["0px 0px 0px rgba(0,0,0,0)", "0px 4px 20px rgba(0,0,0,0.1)"]
  );

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsNavVisible(false);
      } else {
        setIsNavVisible(true);
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const handlePortalSelect = (portal: SubSector) => {
    navigate(portal.path);
  };

  const toggleSector = (sectorKey: string) => {
    setExpandedSector(expandedSector === sectorKey ? null : sectorKey);
  };

  const scrollMarquee = (direction: "left" | "right") => {
    if (marqueeRef.current) {
      const scrollAmount = 244;
      marqueeRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      setIsMobileMenuOpen(false);
    }
  };


  return (
    <div className="min-h-screen bg-background">
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: isNavVisible ? 0 : -100 }}
        transition={{ duration: 0.3 }}
        className="fixed top-0 left-0 right-0 z-50 h-16 backdrop-blur-xl border-b border-white/50 shadow-sm"
        style={{
          boxShadow: navShadow,
          background: navBackground,
        }}
      >
        <nav className="max-w-[1100px] mx-auto px-6 h-full flex items-center justify-between">
          <Logo />

          <div className="hidden md:flex items-center gap-8">
            {[
              { label: "Features", id: "features" },
              { label: "Conditions", id: "conditions" },
              { label: "Portals", id: "portals" },
            ].map((item) => (
              <motion.button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className="text-sm font-medium text-white hover:text-primary transition-colors"
                whileHover={{ y: -1 }}
              >
                {item.label}
              </motion.button>
            ))}
            <motion.button
              onClick={() => navigate("/about")}
              className="text-sm font-medium text-white hover:text-primary transition-colors"
              whileHover={{ y: -1 }}
            >
              About
            </motion.button>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <motion.button
              onClick={() => navigate("/login")}
              className="text-sm font-medium text-white hover:text-primary transition-colors"
              whileHover={{ x: 2 }}
            >
              Sign In
            </motion.button>
            <Button
              size="sm"
              onClick={() => navigate("/signup")}
              className="bg-primary hover:bg-primary/90"
            >
              Create Account
            </Button>
          </div>

          <button
            aria-label="Toggle menu"
            className="md:hidden flex items-center justify-center w-11 h-11 rounded-full border border-white/40 bg-white/15 text-white shadow-md backdrop-blur-sm hover:bg-white/25 active:scale-95 transition-all"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden absolute top-16 left-0 right-0 bg-background border-b border-border shadow-lg"
            >
              <div className="max-w-[1100px] mx-auto px-6 py-4 space-y-4">
                {[
                  { label: "Features", id: "features" },
                  { label: "Conditions", id: "conditions" },
                  { label: "Portals", id: "portals" },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => { scrollToSection(item.id); setIsMobileMenuOpen(false); }}
                    className="block w-full text-left py-2 text-sm font-medium text-gray-700 hover:text-primary"
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  onClick={() => { navigate("/about"); setIsMobileMenuOpen(false); }}
                  className="block w-full text-left py-2 text-sm font-medium text-gray-700 hover:text-primary"
                >
                  About
                </button>
                <div className="pt-4 border-t border-border space-y-3">
                  <button
                    onClick={() => { navigate("/login"); setIsMobileMenuOpen(false); }}
                    className="block w-full text-left py-2 text-sm font-medium text-gray-700"
                  >
                    Sign In
                  </button>
                  <Button
                    className="w-full bg-primary hover:bg-primary/90"
                    onClick={() => { navigate("/signup"); setIsMobileMenuOpen(false); }}
                  >
                    Create Account
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      <div className="pt-16">
        <section className="relative bg-[#1a1a1a] -mt-16 pt-16 pb-20 lg:pt-16 lg:pb-32 overflow-hidden min-h-[500px] lg:min-h-[600px]">
          <div className="absolute inset-0 z-0">
            <img
              src={heroHealthImage}
              alt=""
              className="w-full h-full object-cover opacity-30"
            />
          </div>
          
          <div className="relative z-10 max-w-[1100px] mx-auto px-6 pt-6 lg:pt-16">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="text-center"
            >
              <motion.div
                className="flex flex-wrap justify-center gap-3 mb-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <span className="px-4 py-1.5 bg-green-500/20 text-green-300 text-sm font-medium rounded-full backdrop-blur-sm">
                  PMHRS
                </span>
                <span className="px-4 py-1.5 bg-blue-500/20 text-blue-300 text-sm font-medium rounded-full backdrop-blur-sm">
                  MAMH (Men)
                </span>
                <span className="px-4 py-1.5 bg-pink-500/20 text-pink-300 text-sm font-medium rounded-full backdrop-blur-sm">
                  PMOS (Women)
                </span>
              </motion.div>

              <motion.h1
                className="text-3xl sm:text-4xl lg:text-5xl font-bold font-display text-white mb-6 leading-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                Artificial Intelligence for{" "}
                <br />
                <span className="text-[#1aff8c]">Monitoring Hormonal,</span>{" "}
                <br />      
                Endocrine & Reproductive Health
              </motion.h1>

              <motion.p
                className="text-gray-300 leading-relaxed text-base sm:text-lg max-w-3xl mx-auto mb-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                The AI-Driven Multi-Source Health Measurement System (AI-MSHM) is a clinical-grade,
                software-as-a-medical-device (SaMD) diagnostic platform engineered to provide
                early detection, risk stratification, and digital triage for Polyendocrine Metabolic
                Ovarian Syndrome (PMOS) and Metabolic Hypogonadism (MAMH).
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Button
                  variant="clinical"
                  size="xl"
                  onClick={() => navigate("/signup")}
                  className="min-w-[200px]"
                >
                  Create Patient Account
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
                <Button
                  variant="outline-clinical"
                  size="xl"
                  onClick={() => navigate("/login")}
                  className="min-w-[200px] border-white text-white hover:bg-white/10"
                >
                  Sign in or already have an account
                </Button>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section className="bg-white py-8">
          <div className="max-w-[1100px] mx-auto px-6">
            <HeroHeartbeat />
          </div>
        </section>

        <section id="conditions" className="bg-white py-10 border-y border-gray-200 overflow-hidden">
          <p className="text-xl uppercase tracking-[0.2em] text-black font-bold mb-8 text-center">
            Conditions We Monitor
          </p>
          <div className="max-w-[1100px] mx-auto px-6">
            <div className="flex items-center gap-2 md:gap-4">
              <button
                onClick={() => scrollMarquee("left")}
                aria-label="Scroll conditions left"
                className="shrink-0 w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm text-gray-700 hover:bg-gray-100 hover:border-primary/40 hover:text-primary active:scale-95 transition-all"
              >
                <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
              </button>
              <div
                ref={marqueeRef}
                className="relative flex-1 min-w-0 overflow-x-auto scrollbar-hide snap-x snap-mandatory md:snap-none scroll-smooth"
              >
                <div className="flex gap-6 animate-marquee">
                  {[...conditions, ...conditions].map((condition, idx) => (
                    <div
                      key={`${condition.name}-${idx}`}
                      className="flex-shrink-0 w-[220px] snap-start bg-white rounded-xl p-5 border-2 border-gray-200 hover:border-primary/60 hover:shadow-lg transition-all cursor-pointer"
                    >
                      <div className="mb-3">{condition.icon}</div>
                      <h3 className="font-extrabold text-black text-lg mb-1">{condition.name}</h3>
                      <p className="text-base text-gray-900 text-bold leading-relaxed">{condition.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => scrollMarquee("right")}
                aria-label="Scroll conditions right"
                className="shrink-0 w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm text-gray-700 hover:bg-gray-100 hover:border-primary/40 hover:text-primary active:scale-95 transition-all"
              >
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
              </button>
            </div>
          </div>
        </section>

        
        <section id="features" className="bg-white py-14">
          <div className="max-w-[1100px] mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <p className="text-sm uppercase tracking-[0.2em] text-black font-bold mb-2 text-center">
                Platform Capabilities
              </p>
              <h2 className="text-2xl lg:text-3xl font-bold font-display text-black mb-10 text-center">
                Why AIMHER Health
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 justify-items-center">
                {features.map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.15, duration: 0.5 }}
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    className="bg-white rounded-xl p-4 border-t-2 border-t-primary border border-border shadow-sm hover:shadow-md transition-shadow cursor-pointer w-full max-w-[280px]"
                  >
                    <div className="w-full h-32 mb-2 rounded-lg overflow-hidden flex items-center justify-center bg-gray-100">
                      {feature.image ? (
                        <img
                          src={feature.image}
                          alt={feature.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full">
                          {featureSVGs[feature.svg!]}
                        </div>
                      )}
                    </div>
                    <h3 className="font-bold text-lg text-black mb-1">{feature.title}</h3>
                    <p className="text-base md:text-lg text-gray-700 leading-relaxed">{feature.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        <section id="portals" className="bg-[#F8F9FA] py-14">
          <div className="max-w-[1100px] mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="text-center mb-10">
                <p className="text-sm uppercase tracking-[0.2em] text-back font-bold mb-2">
                  Healthcare Portals
                </p>
                <h2 className="text-2xl lg:text-3xl font-bold font-display text-black mb-3">
                  Choose Your Portal
                </h2>
                <p className="text-gray-700 text-sm max-w-2xl mx-auto text-center">
                  Access role-specific features and dashboards tailored to your healthcare setting
                </p>
              </div>

              <div className="space-y-4">
                {PORTAL_OPTIONS.map((sector, index) => (
                  <motion.div
                    key={sector.sectorKey}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1, duration: 0.4 }}
                  >
                    <AnimatePresence mode="wait">
                      {expandedSector === sector.sectorKey ? (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="overflow-hidden"
                        >
                          <div
                            className={`p-4 rounded-xl border-2 mb-2 bg-gradient-to-br ${sectorColors[sector.sectorKey]}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-10 h-10 ${sectorIconBg[sector.sectorKey]} rounded-full flex items-center justify-center flex-shrink-0 text-black`}>
                                {sectorIcons[sector.sectorKey]}
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-black text-sm">{sector.description}</p>
                              </div>
                              <button
                                onClick={() => toggleSector(sector.sectorKey)}
                                className="p-1 hover:bg-black/5 rounded transition-colors"
                              >
                                <ChevronLeft className="w-4 h-4 text-black-400" />
                              </button>
                            </div>
                          </div>
                          <div className="space-y-2 pl-4 border-l-2 border-muted ml-5">
                            {sector.subSectors.map((portal) => (
                              <motion.div
                                key={portal.key}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.2 }}
                                onClick={() => handlePortalSelect(portal)}
                                className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                              >
                                <div>
                                  <p className="font-medium text-black text-sm">{portal.name}</p>
                                  <p className="text-xs text-black-400">{portal.description}</p>
                                </div>
                                <motion.div
                                  whileHover={{ x: 3 }}
                                  className="text-sm text-primary font-medium flex items-center gap-1"
                                >
                                  Login
                                  <ArrowRight className="w-3 h-3" />
                                </motion.div>
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      ) : (
                        <motion.button
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => toggleSector(sector.sectorKey)}
                          whileHover={{ x: 4 }}
                          transition={{ duration: 0.2 }}
                          className={`w-full p-4 rounded-xl border-2 bg-gradient-to-br ${sectorColors[sector.sectorKey]} transition-all hover:shadow-md`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 ${sectorIconBg[sector.sectorKey]} rounded-full flex items-center justify-center flex-shrink-0 text-white`}>
                              {sectorIcons[sector.sectorKey]}
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-medium text-black">{sector.sector}</p>
                              <p className="text-xs text-black-400 line-clamp-1">{sector.description}</p>
                            </div>
                            <ArrowUpRight className="w-4 h-4 text-gray-400" />
                          </div>
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        <section id="about" className="bg-primary py-20 relative overflow-hidden">
          <div className="absolute inset-0 z-0">
            <img
              src={wellnessImage}
              alt=""
              className="w-full h-full object-cover opacity-20"
            />
          </div>
          <motion.div
            className="relative z-10 max-w-[1100px] mx-auto px-6 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-2xl lg:text-3xl font-bold font-display text-white mb-4">
              Start monitoring your health with AI today
            </h2>
            <p className="text-white/80 text-base mb-8 whitespace-nowrap mx-auto">
              Create your patient account in minutes. No wearable required to get started.
            </p>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button
                size="xl"
                onClick={() => navigate("/signup")}
                className="bg-white text-primary hover:bg-white/90 font-semibold px-8"
              >
                Create Patient Account
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </motion.div>
          </motion.div>
        </section>

        <footer className="bg-teal-900 text-white">
          <div className="max-w-[1100px] mx-auto px-6 py-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <div className="flex items-center gap-2 mb-4 bg-white rounded-xl px-3 py-2 w-fit">
                  <Logo variant="compact" />
                </div>
                <p className="text-teal-200 text-base mb-6 leading-relaxed">
                  AI-MSHM Clinical Decision Support System for early detection of PMHRS (PMOS & MAMH) and associated cardiometabolic risks.
                </p>
                <div className="flex items-center gap-4">
                  <motion.a
                    href="#"
                    whileHover={{ y: -2 }}
                    className="p-2 bg-teal-800 rounded-lg hover:bg-teal-700 transition-colors"
                    aria-label="Twitter"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                  </motion.a>
                  <motion.a
                    href="#"
                    whileHover={{ y: -2 }}
                    className="p-2 bg-teal-800 rounded-lg hover:bg-teal-700 transition-colors"
                    aria-label="LinkedIn"
                  >
                    <Linkedin className="w-4 h-4" />
                  </motion.a>
                  <motion.a
                    href="#"
                    whileHover={{ y: -2 }}
                    className="p-2 bg-teal-800 rounded-lg hover:bg-teal-700 transition-colors"
                    aria-label="Facebook"
                  >
                    <Facebook className="w-4 h-4" />
                  </motion.a>
                  <motion.a
                    href="#"
                    whileHover={{ y: -2 }}
                    className="p-2 bg-teal-800 rounded-lg hover:bg-teal-700 transition-colors"
                    aria-label="Instagram"
                  >
                    <Instagram className="w-4 h-4" />
                  </motion.a>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider text-teal-300">Platform</h4>
                <ul className="space-y-3">
                  {[
                    { label: "Features", action: () => scrollToSection("features") },
                    { label: "Conditions", action: () => scrollToSection("conditions") },
                    { label: "Portals", action: () => scrollToSection("portals") },
                    { label: "FAQ", action: () => navigate("/faq") },
                  ].map((link) => (
                    <li key={link.label}>
                      <motion.button
                        onClick={link.action}
                        whileHover={{ x: 4 }}
                        className="text-teal-100 hover:text-white text-base transition-colors flex items-center gap-2"
                      >
                        <ArrowRight className="w-3 h-3" />
                        {link.label}
                      </motion.button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider text-teal-300">Company</h4>
                <ul className="space-y-3">
                  {[
                    { label: "About Us", action: () => navigate("/about") },
                    { label: "Blog", action: () => navigate("/blog") },
                    { label: "Careers", action: () => navigate("/careers") },
                    { label: "Contact Us", action: () => navigate("/contact") },
                  ].map((link) => (
                    <li key={link.label}>
                      <motion.button
                        onClick={link.action}
                        whileHover={{ x: 4 }}
                        className="text-teal-100 hover:text-white text-base transition-colors flex items-center gap-2"
                      >
                        <ArrowRight className="w-3 h-3" />
                        {link.label}
                      </motion.button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider text-teal-300">Stay Updated</h4>
                <p className="text-teal-200 text-base mb-4">
                  Get the latest AI health insights and updates
                </p>
                <div className="flex gap-2 mb-6">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    className="flex-1 px-4 py-2 rounded-lg bg-teal-800 border border-teal-700 text-white placeholder-teal-400 text-sm focus:outline-none focus:border-teal-500"
                  />
                  <Button size="sm" className="bg-white text-teal-900 hover:bg-teal-100">
                    Subscribe
                  </Button>
                </div>
                <div className="space-y-3 text-base text-teal-200">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>hello@aimherhealth.com</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    <span>+234 812 9524 692</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 mt-0.5" />
                    <span>Lagos, Nigeria</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-teal-800">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="text-teal-400 text-base" >
                  &copy; 2025 AIMHER Health. All rights reserved.
                </p>
                <div className="flex items-center gap-6 text-sm">
                  {["Privacy Policy", "Terms of Use", "Cookie Notice"].map((link) => (
                    <motion.a
                      key={link}
                      href="#"
                      whileHover={{ y: -1 }}
                      className="text-teal-400 hover:text-white transition-colors"
                    >
                      {link}
                    </motion.a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default WelcomeScreen;

*/

// ─────────────────────────────────────────────────────────────────────────────
// New implementation — AIMHER Health landing page (Stitch design)
// The previous implementation is preserved in the comment block above.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HeroThreeBackdrop } from "@/components/welcome/HeroThreeBackdrop";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Brain,
  BrainCog,
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cloudy,
  Dna,
  Droplets,
  Frown,
  FlaskConical,
  Flower2,
  Gauge,
  Heart,
  HeartHandshake,
  HeartPulse,
  Hospital,
  Info,
  Lightbulb,
  Menu,
  Microscope,
  Moon,
  Network,
  Play,
  Route,
  Settings2,
  ShieldPlus,
  Smile,
  Sparkles,
  Stethoscope,
  Sun,
  Upload,
  User,
  UtensilsCrossed,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/Logo";

import heroBandBg from "@/assets/welcome/hero-band-bg.png";
import heroImage from "@/assets/welcome/image_1.png";
import vitalsImage from "@/assets/welcome/image_2.png";
import condImg3 from "@/assets/welcome/image_3.png";
import condImg4 from "@/assets/welcome/image_4.png";
import condImg5 from "@/assets/welcome/image_5.png";
import condImg6 from "@/assets/welcome/image_6.png";
import condImg7 from "@/assets/welcome/image_7.png";
import condImg8 from "@/assets/welcome/image_8.png";
import condImg9 from "@/assets/welcome/image_9.png";
import condImg10 from "@/assets/welcome/image_10.png";
import condImg11 from "@/assets/welcome/image_11.png";
import condImg12 from "@/assets/welcome/image_12.png";
import condImg13 from "@/assets/welcome/image_13.png";
import condImg14 from "@/assets/welcome/image_14.png";
import condImg15 from "@/assets/welcome/image_15.png";
import condImg16 from "@/assets/welcome/image_16.png";
import condImg17 from "@/assets/welcome/image_17.png";
import condImg18 from "@/assets/welcome/image_18.png";
import condImg19 from "@/assets/welcome/image_19.png";
import condImg20 from "@/assets/welcome/image_20.png";
import condImg21 from "@/assets/welcome/image_21.png";
import condImg22 from "@/assets/welcome/image_22.png";
import condImg23 from "@/assets/welcome/image_23.png";
import condImg24 from "@/assets/welcome/image_24.png";
import portalImage from "@/assets/welcome/image_25.png";
import videoImage from "@/assets/welcome/image_26.png";
import ctaBgImage from "@/assets/welcome/cta-bg.png";

const NAV_LINKS = [
  { label: "Features", href: "#overview" },
  { label: "Conditions", href: "#conditions" },
  { label: "Portals", href: "#portals" },
  { label: "About", href: "#about" },
];

const CAPABILITIES = [
  { icon: HeartPulse, title: "Smart Monitoring", desc: "Daily health tracking via wearables, smartphones & user inputs." },
  { icon: Brain, title: "AI Risk Analysis", desc: "Personalized PMOS & MAMH risk scoring with SHAP explainability." },
  { icon: BadgeCheck, title: "Clinically Validated", desc: "Evidence-based screening with lab, ultrasound & EHR integration." },
  { icon: Route, title: "Digital Triage", desc: "Diagnostic pathway operative even without laboratory data." },
  { icon: ClipboardList, title: "Clinical Decision Support", desc: "Structured clinical summaries with HL7 FHIR-compatible exports." },
  { icon: Network, title: "Multi-Source Integration", desc: "Passive, active & clinical data streams unified in one platform." },
];

const PHONE_SLIDES = [
  {
    title: "Measurements at a glance",
    body: "An intuitive, easy-to-follow dashboard that displays your daily, weekly, or monthly vitals with clear status indicators so you can spot changes early.",
  },
  {
    title: "Personalized AI risk scoring",
    body: "Early PMOS and MAMH risk stratification backed by transparent SHAP explainability—helping you understand what drives every insight.",
  },
  {
    title: "Downloadable reports to share",
    body: "Customisable PDF, CSV, and HL7 FHIR-compatible clinical summaries ready to download and share with your doctor at any time.",
  },
  {
    title: "Daily health tips",
    body: "Actionable daily guidance on sleep, nutrition, hydration, and stress recovery tailored to your vitals and hormonal rhythm.",
  },
];

const CONDITION_FILTERS = [
  { key: "all", label: "All Conditions (23)" },
  { key: "mental", label: "Mental (9)" },
  { key: "metabolic", label: "Metabolic (2)" },
  { key: "cardiovascular", label: "Cardiovascular (3)" },
  { key: "reproductive", label: "Reproductive (3)" },
  { key: "male-endocrine", label: "Male Endocrine (6)" },
];

const CONDITION_CATEGORY_LABELS: Record<string, string> = {
  mental: "Mental",
  metabolic: "Metabolic",
  cardiovascular: "Cardiovascular",
  reproductive: "Reproductive",
  "male-endocrine": "Male Endocrine",
};

const CONDITIONS = [
  { category: "mental", img: condImg3, icon: Smile, title: "Mood", desc: "Daily emotional balance and affective pattern tracking across cycle phases." },
  { category: "mental", img: condImg4, icon: Moon, title: "Sleep Quality", desc: "Restorative sleep duration, latency, and overnight HRV recovery insights." },
  { category: "mental", img: condImg5, icon: Brain, title: "Focus & Memory", desc: "Cognitive clarity, attention span, and brain-fog trend tracking." },
  { category: "mental", img: condImg6, icon: Sparkles, title: "Mental Wellness", desc: "Holistic psychological resilience and daily emotional wellbeing checks." },
  { category: "mental", img: condImg3, icon: Frown, title: "Mood Disorder", desc: "Early detection of cyclical or persistent mood shifts linked to hormones." },
  { category: "mental", img: condImg7, icon: Wind, title: "Anxiety", desc: "Autonomic arousal, restlessness, and worry pattern stratification." },
  { category: "mental", img: condImg8, icon: Cloudy, title: "Depression", desc: "Longitudinal mood, energy, and behavioral risk screening for early care." },
  { category: "mental", img: condImg9, icon: BrainCog, title: "PMDD", desc: "Premenstrual dysphoric disorder and luteal-phase mood monitoring." },
  { category: "mental", img: condImg10, icon: Flower2, title: "Chronic Stress", desc: "Allostatic load, cortisol rhythm, and HRV stress resilience markers." },
  { category: "metabolic", img: condImg11, icon: Droplets, title: "Type 2 Diabetes", desc: "Glycemic variability and early insulin resistance stratification." },
  { category: "metabolic", img: condImg12, icon: Activity, title: "Metabolic Syndrome", desc: "Combined cardiometabolic, lipid, and insulin-sensitivity profiling." },
  { category: "cardiovascular", img: condImg13, icon: HeartPulse, title: "Stroke", desc: "Vascular risk stratification and blood pressure trend alerts." },
  { category: "cardiovascular", img: condImg14, icon: HeartHandshake, title: "Heart Failure", desc: "Resting heart rate, fluid-shift, and cardiac load surveillance." },
  { category: "cardiovascular", img: condImg15, icon: Heart, title: "Cardiovascular Conditions", desc: "Autonomic HRV, vascular load, and heart rhythm monitoring." },
  { category: "reproductive", img: condImg16, icon: Dna, title: "Infertility", desc: "Ovulatory pattern tracking and reproductive conception insights." },
  { category: "reproductive", img: condImg17, icon: ShieldPlus, title: "Endometrial Cancer", desc: "Uterine health monitoring and preventative cancer risk screening." },
  { category: "reproductive", img: condImg18, icon: Zap, title: "Dysmenorrhoea", desc: "Severe menstrual pain, cramping, and cycle symptom logging." },
  { category: "male-endocrine", img: condImg19, icon: Gauge, title: "Metabolic Phenotype", desc: "Male insulin sensitivity and visceral metabolic risk profiling." },
  { category: "male-endocrine", img: condImg20, icon: FlaskConical, title: "Functional Hypogonadism", desc: "MAMH testosterone-metabolic axis risk stratification and triage." },
  { category: "male-endocrine", img: condImg21, icon: HeartHandshake, title: "Sexual Dysfunction", desc: "Vascular, hormonal, and stress-linked function monitoring." },
  { category: "male-endocrine", img: condImg22, icon: Info, title: "Prostate Condition", desc: "Preventative urinary and prostate health risk screening." },
  { category: "male-endocrine", img: condImg23, icon: Microscope, title: "Male Subfertility", desc: "Endocrine and metabolic factors impacting male reproductive health." },
  { category: "male-endocrine", img: condImg24, icon: Activity, title: "Metabolic Hypogonadism", desc: "Metabolic-associated hypogonadism (MAMH) insulin and androgen axis tracking." },
];

const PORTAL_CATEGORIES: Record<string, { title: string; subtitle: string; icon: typeof User; items: { name: string; desc: string; to: string }[] }> = {
  "direct-patient": {
    title: "Direct Patient Portal",
    subtitle: "For individuals seeking health tracking, risk assessment, and wellness monitoring",
    icon: User,
    items: [{ name: "Patient Portal", desc: "Personal health dashboard and risk tracking", to: "/direct-register" }],
  },
  "private-healthcare": {
    title: "Private Healthcare Portal",
    subtitle: "Private clinics, hospitals, and teaching hospitals serving patients directly",
    icon: Stethoscope,
    items: [
      { name: "Specialist Clinic", desc: "Private specialist outpatient clinics", to: "/clinic/login" },
      { name: "Private Hospital", desc: "Privately operated medical facilities", to: "/pvt/login" },
      { name: "Private Teaching Hospital", desc: "Teaching hospitals under private management", to: "/ptth/login" },
    ],
  },
  "insurance-hmo": {
    title: "Health Insurance & HMOs Portal",
    subtitle: "Health Management Organizations and Insurance providers for healthcare coverage",
    icon: HeartPulse,
    items: [
      { name: "Health Management Organization (HMO)", desc: "Managed care organizations coordinating healthcare", to: "/hmo/login" },
      { name: "Health Insurance", desc: "Health insurance providers and schemes", to: "/hmo/login" },
    ],
  },
  "public-health": {
    title: "Government & Public Health Portal",
    subtitle: "Primary, State, and Federal healthcare facilities serving communities nationwide",
    icon: Building2,
    items: [
      { name: "Government Admin Portal", desc: "LGA/LCDA, State, and Federal admin management for public health facilities", to: "/gov-admin/login" },
      { name: "Primary Health Centre (PHC)", desc: "State-run community healthcare centers", to: "/phc/login" },
      { name: "State General Hospital", desc: "Secondary care state-run hospitals", to: "/sth/login" },
      { name: "State Teaching Hospital", desc: "Teaching hospitals affiliated with state universities", to: "/stth/login" },
      { name: "Federal Medical Centre (FMC)", desc: "Federal tertiary healthcare facilities", to: "/fmc/login" },
      { name: "Federal Teaching Hospital", desc: "Teaching hospitals affiliated with federal universities", to: "/fth/login" },
    ],
  },
  "system-admin": {
    title: "System Administration Portal",
    subtitle: "Manage system-wide settings, users, analytics, and security policies",
    icon: Settings2,
    items: [
      { name: "System Admin Console", desc: "Platform configuration, user roles, audit logs, and security policies", to: "/system-admin/login" },
      { name: "Analytics & Monitoring", desc: "Cross-facility telemetry, model performance, and system health", to: "/system-admin/login" },
    ],
  },
};

const LINKEDIN_ICON =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z";

const INSTAGRAM_ICON =
  "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 0 1-2.88 0 1.44 1.44 0 0 1 2.88 0z";

const TIKTOK_ICON =
  "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z";

const WHATSAPP_ICON =
  "M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.08c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07s.76-2.18 1.03-2.48c.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.83 2.04.9 2.19.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.14 1.01 2.1 1.33 2.4 1.48.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.07.13.07.75-.17 1.43Z";

const SOCIAL_LINKS: { label: string; href: string; svg: string }[] = [
  {
    label: "AIMHER Health on LinkedIn",
    href: "https://www.linkedin.com/company/aimher-health/",
    svg: LINKEDIN_ICON,
  },
  {
    label: "AIMHER Health on Instagram",
    href: "https://www.instagram.com/aimherhealth/",
    svg: INSTAGRAM_ICON,
  },
  {
    label: "Chat with AIMHER Health on WhatsApp",
    href: "https://wa.me/2348129524692",
    svg: WHATSAPP_ICON,
  },
  {
    label: "AIMHER Health on TikTok",
    href: "https://www.tiktok.com/@aimherhealth",
    svg: TIKTOK_ICON,
  },
];

type PlanPhoneRow = {
  kind: "row" | "card" | "cta";
  label?: string;
  sub?: string;
  title?: string;
  body?: string;
  icon?: typeof Sun;
  accent?: boolean;
  cta?: string;
};

const PLANS = [
  {
    key: "basic",
    pill: "Basic Plan",
    phoneBadge: "Basic",
    phoneTitle: "Basic · Core Monitoring",
    phoneRows: [
      { kind: "row", label: "Daily Check-Ins", sub: "Morning & evening", icon: Sun, accent: true },
      { kind: "row", label: "Period & Cycle", sub: "Personal dashboard", icon: Calendar },
      { kind: "row", label: "Daily Health Tips", sub: "Health profile guidance", icon: Lightbulb },
      { kind: "card", label: "Focus", sub: "Individuals" },
    ] as PlanPhoneRow[],
    cardBadge: "Basic Plan",
    popular: false,
    cardTitle: "Core health monitoring for individuals",
    cardFeatures: [
      "Daily check-ins (morning & evening)",
      "Period & cycle tracking",
      "Personal dashboard & health profile",
      "Daily health tips",
    ],
    cta: "Choose Basic Plan",
    summary: "Daily check-ins, period & cycle tracking, personal dashboard, health profile, and daily health tips.",
  },
  {
    key: "classic",
    pill: "Classic Plan",
    phoneBadge: "Classic",
    phoneTitle: "Classic · Guided Care",
    phoneRows: [
      { kind: "row", label: "Lab & Ultrasound Upload", sub: "Laboratory documents", icon: Upload },
      { kind: "row", label: "Nutrition Advice", sub: "Hormonal meal guidance", icon: UtensilsCrossed },
      { kind: "card", label: "Weekly Tools", title: "Mood, sleep & focus" },
      { kind: "card", label: "Includes", sub: "Everything in Basic" },
    ] as PlanPhoneRow[],
    cardBadge: "Popular · Classic Plan",
    popular: true,
    cardTitle: "Guided tracking, lab uploads & nutrition advice",
    cardFeatures: [
      "Everything in Basic",
      "Weekly tools (mood, sleep, focus)",
      "Upload of laboratory documents & ultrasound",
      "Nutrition advice & meal guidance",
    ],
    cta: "Choose Classic Plan",
    summary: "Everything in Basic plus weekly mood/sleep/focus tools, laboratory document uploads, and nutrition advice.",
  },
  {
    key: "premium",
    pill: "Premium Plan",
    phoneBadge: "Premium",
    phoneTitle: "Premium · Popular",
    phoneRows: [
      { kind: "card", label: "Condition Severity Analysis", title: "AI risk & SHAP insights" },
      { kind: "cta", label: "Clinician Consultation", body: "Direct consultation with clinicians plus triage & clinical summary.", icon: Stethoscope, cta: "Full AI-Powered Care" },
    ] as PlanPhoneRow[],
    cardBadge: "Premium Plan",
    popular: false,
    cardTitle: "Full AI-powered monitoring & clinician care",
    cardFeatures: [
      "Everything in Classic",
      "AI risk score, trend & SHAP explainability",
      "Analysis of the severity conditions & triage",
      "Direct consultation with the Clinicians",
    ],
    cta: "Choose Premium Plan",
    summary: "Everything in Classic plus AI risk & SHAP analysis, condition severity analysis, and direct clinician consultation.",
  },
];

const ECG_PATH =
  "M0 40 L28 40 Q34 33 40 40 L48 40 L52 44 L58 10 L63 48 L68 40 L76 40 Q84 29 92 40 L120 40 Q126 33 132 40 L140 40 L144 44 L150 9 L155 48 L160 40 L168 40 Q176 29 184 40 L212 40 Q218 33 224 40 L232 40 L236 44 L242 10 L247 48 L252 40 L260 40 Q268 29 276 40 L304 40 Q310 33 316 40 L324 40 L328 44 L334 8 L339 48 L344 40 L352 40 Q360 29 368 40 L396 40 Q402 33 408 40 L416 40 L420 44 L426 10 L431 48 L436 40 L444 40 Q452 29 460 40 L488 40 Q494 33 500 40 L508 40 L512 44 L518 9 L523 48 L528 40 L536 40 Q544 29 552 40 L600 40";

gsap.registerPlugin(ScrollTrigger);

const CarouselControls = ({
  count,
  active,
  onPrev,
  onNext,
  onDot,
  ariaLabel,
  tone = "light",
}: {
  count: number;
  active: number;
  onPrev: () => void;
  onNext: () => void;
  onDot: (i: number) => void;
  ariaLabel: string;
  tone?: "light" | "teal";
}) => {
  const teal = tone === "teal";
  return (
    <div className="flex items-center justify-center gap-gutter-md" aria-label={ariaLabel}>
      <button
        type="button"
        aria-label="Previous slide"
        onClick={onPrev}
        className={
          teal
            ? "w-10 h-10 rounded-lg border border-teal-700 bg-teal-800 text-white inline-flex items-center justify-center hover:bg-teal-700 transition-colors duration-state-change ease-state-change"
            : "w-10 h-10 rounded-lg border border-light-on-primary-container/50 text-light-on-primary inline-flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
        }
      >
        <ChevronLeft className="text-title-md" />
      </button>
      <div className="flex items-center gap-gutter-sm" role="tablist">
        {Array.from({ length: count }).map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Slide ${i + 1} of ${count}`}
            aria-selected={i === active}
            onClick={() => onDot(i)}
            className={`w-2.5 h-2.5 rounded-full transition-opacity duration-state-change ${
              i === active ? "bg-light-on-primary" : "bg-light-on-primary/40"
            }`}
          />
        ))}
      </div>
      <button
        type="button"
        aria-label="Next slide"
        onClick={onNext}
        className={
          teal
            ? "w-10 h-10 rounded-lg border border-teal-700 bg-teal-800 text-white inline-flex items-center justify-center hover:bg-teal-700 transition-colors duration-state-change ease-state-change"
            : "w-10 h-10 rounded-lg border border-light-on-primary-container/50 text-light-on-primary inline-flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
        }
      >
        <ChevronRight className="text-title-md" />
      </button>
    </div>
  );
};

const WelcomeScreen = () => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  const [slide, setSlide] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);
  const [premium, setPremium] = useState(0);
  const [premiumPaused, setPremiumPaused] = useState(false);
  const [filter, setFilter] = useState("all");
  const [activeCond, setActiveCond] = useState(0);
  const [condHovered, setCondHovered] = useState(false);
  const [portalModal, setPortalModal] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const visibleConditions = CONDITIONS.filter((c) => filter === "all" || c.category === filter);
  const condCount = visibleConditions.length;

  useEffect(() => {
    setActiveCond(0);
  }, [filter]);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? el.scrollTop / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (condHovered || condCount <= 1) return;
    const t = setInterval(() => setActiveCond((a) => (a + 1) % condCount), 4500);
    return () => clearInterval(t);
  }, [condHovered, condCount]);

  useEffect(() => {
    if (slidePaused) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % PHONE_SLIDES.length), 5000);
    return () => clearInterval(t);
  }, [slidePaused]);

  useEffect(() => {
    if (premiumPaused) return;
    const t = setInterval(() => setPremium((p) => (p + 1) % PLANS.length), 5000);
    return () => clearInterval(t);
  }, [premiumPaused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPortalModal(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // GSAP scroll animations: hero intro, staggered reveals, parallax
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from("[data-hero-anim]", {
        opacity: 0,
        y: 28,
        duration: 0.8,
        stagger: 0.12,
        ease: "power3.out",
        delay: 0.2,
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
        gsap.from(group.querySelectorAll("[data-reveal-item]"), {
          opacity: 0,
          y: 24,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: { trigger: group, start: "top 85%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });
    });
    return () => ctx.revert();
  }, []);

  const scrollTo = (href: string) => {
    setMenuOpen(false);
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const condCardStyle = (idx: number) => {
    const n = condCount;
    let diff = idx - activeCond;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    const abs = Math.abs(diff);
    if (abs === 0)
      return { transform: "translateX(-50%) translateZ(0px) rotateY(0deg) scale(1)", zIndex: 30, opacity: 1, pointerEvents: "auto" as const };
    if (abs === 1)
      return { transform: `translateX(calc(-50% + ${diff * 250}px)) translateZ(-90px) rotateY(${-diff * 22}deg) scale(0.88)`, zIndex: 20, opacity: 0.85, pointerEvents: "auto" as const };
    if (abs === 2)
      return { transform: `translateX(calc(-50% + ${diff * 440}px)) translateZ(-180px) rotateY(${-diff * 34}deg) scale(0.75)`, zIndex: 10, opacity: 0.45, pointerEvents: "auto" as const };
    return { transform: `translateX(calc(-50% + ${diff * 520}px)) translateZ(-260px) rotateY(${-diff * 40}deg) scale(0.65)`, zIndex: 1, opacity: 0, pointerEvents: "none" as const };
  };

  const modalData = portalModal ? PORTAL_CATEGORIES[portalModal] : null;
  const ModalIcon = modalData?.icon ?? Hospital;

  return (
    <div className="welcome-screen min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased">
      <div
        className="fixed top-0 left-0 right-0 h-[3px] bg-light-primary z-50 pointer-events-none origin-left"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <div className="bg-light-surface-container-low border-b border-light-outline-variant/40">
        <div className="max-w-7xl mx-auto px-page-margin py-2 flex items-center justify-between gap-gutter-md">
          <span className="font-label text-label-md text-light-on-surface-variant">AIMHER Health Clinical Decision Support Platform</span>
          <div className="flex items-center gap-gutter-lg">
            <a href="#patient-portal" onClick={(e) => { e.preventDefault(); scrollTo("#patient-portal"); }} className="font-label text-label-md text-light-primary border-b-2 border-light-primary pb-0.5">
              For Patients
            </a>
            <a href="#portals" onClick={(e) => { e.preventDefault(); scrollTo("#portals"); }} className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change">
              Healthcare Professionals
            </a>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant/40">
        <div className="max-w-7xl mx-auto px-3 sm:px-page-margin h-16 flex items-center justify-between gap-1 sm:gap-4">
          <Logo
            variant="full"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="shrink-0 [&>div]:gap-1 [&_img]:h-3 [&_img:first-child]:h-5 sm:[&>div]:gap-2 sm:[&_img]:h-6 sm:[&_img:first-child]:h-8"
          />

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-gutter-xl whitespace-nowrap">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => { e.preventDefault(); scrollTo(l.href); }}
                className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-gutter-sm whitespace-nowrap">
            <button
              onClick={() => navigate("/login")}
              className="hidden sm:inline-flex items-center justify-center px-gutter-md py-2 rounded-lg bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate("/signup")}
              className="inline-flex min-h-11 items-center justify-center px-2 sm:px-gutter-md py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-sm sm:text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
            >
              Create Account
            </button>
            <button
              className="lg:hidden inline-flex h-11 w-11 shrink-0 items-center justify-center text-light-on-surface"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              aria-controls="welcome-mobile-menu"
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="welcome-mobile-menu" className="lg:hidden border-t border-light-outline-variant/40 px-4 sm:px-page-margin py-3 flex flex-col gap-1 bg-light-surface-container-lowest" aria-label="Mobile">
            {NAV_LINKS.map((l) => (
              <button
                key={l.href}
                onClick={() => scrollTo(l.href)}
                className="text-left font-label text-label-lg text-light-on-surface-variant hover:text-light-primary py-2"
              >
                {l.label}
              </button>
            ))}
            <button onClick={() => { setMenuOpen(false); navigate("/login"); }} className="text-left font-label text-label-lg text-light-on-surface py-2">
              Sign In
            </button>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        <section className="relative bg-[#1a1a1a] py-12 lg:py-16 overflow-hidden">
          <img
            src={heroBandBg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
          />
          <div className="relative z-10 max-w-5xl mx-auto px-page-margin text-center flex flex-col items-center">
            <h1 data-hero-anim className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight text-balance">
              Artificial Intelligence for
              <br />
              <span className="text-[#1aff8c]">Monitoring Hormonal,</span>
              <br />
              Endocrine &amp; Reproductive Health
            </h1>
            <p data-hero-anim className="font-body text-gray-300 leading-relaxed text-base sm:text-lg max-w-3xl mx-auto text-pretty">
              The AIMHER Health is an AI-Driven Multi-Source Health Measurement (AI-MSHM) System Software-as-a-Medical-Device (SaaMD) Digital Health platform
            </p>
          </div>
        </section>

        <section className="relative overflow-hidden bg-light-inverse-surface">
          <img src={heroImage} alt="Woman checking her daily hormonal and reproductive health metrics on her smartphone in a sunlit living room" data-parallax className="absolute inset-0 w-full h-full object-cover object-center" />
          <HeroThreeBackdrop />
          <div className="absolute inset-0 bg-gradient-to-r from-light-inverse-surface/90 via-light-inverse-surface/70 to-light-inverse-surface/20" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-page-margin py-16 md:py-24">
            <div className="max-w-2xl flex flex-col gap-gutter-lg">
              <div className="flex flex-wrap items-center gap-gutter-sm" data-hero-anim>
                {["PMHRS", "PMOS (Women)", "MAMH (Men)"].map((b) => (
                  <span key={b} className="inline-flex items-center px-3 py-1 rounded-full bg-light-surface-container-lowest/90 text-light-primary font-label text-label-md">
                    {b}
                  </span>
                ))}
              </div>
              <h1 data-hero-anim className="font-display text-display-lg-mobile md:text-display-lg text-light-on-primary text-balance">
                Clearer insights into your hormonal, endocrine, reproductive &amp; Mental health
              </h1>
              <p data-hero-anim className="font-body text-body-lg text-light-inverse-on-surface max-w-prose text-pretty">
                Clinical-grade AI monitoring for early detection, risk stratification, and digital triage of Polyendocrine Metabolic Ovarian Syndrome (PMOS) for Women and Metabolic Associated Hypogonadism (MAMH) for Men—right from your smartphone or wearable.
              </p>
              <div data-hero-anim className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <button
                  onClick={() => navigate("/signup")}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
                >
                  Create Patient Account <ArrowRight className="text-title-md" />
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="inline-flex items-center justify-center px-gutter-lg py-3 rounded-lg bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
                >
                  Sign in to your account
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="overview" className="relative overflow-hidden py-section bg-gradient-to-br from-light-secondary-container/45 via-light-surface-container-lowest to-light-tertiary-container/25">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-light-inverse-primary/25 blur-3xl" />
            <div className="absolute top-1/3 right-0 w-96 h-96 rounded-full bg-light-tertiary-container/20 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-light-secondary-container/40 blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
            <div data-reveal className="lg:col-span-6 flex flex-col gap-gutter-md h-full">
              <div className="flex-1 min-h-72 overflow-hidden rounded-xl border border-light-outline-variant/40 bg-light-surface-container-lowest">
                <img src={vitalsImage} alt="Smiling Black woman holding her smartphone showing the health vitals dashboard app while wearing a smartwatch" className="w-full h-full object-cover object-top" />
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-label-md text-light-on-surface">AI-MSHM · Lead II · 25mm/s</span>
                  <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary">
                    <span className="w-2 h-2 rounded-full bg-light-primary animate-pulse" aria-hidden="true" />
                    Recording
                  </span>
                </div>
                <div className="relative h-14 w-full overflow-hidden rounded-md border border-light-outline-variant/60 bg-light-surface-container-lowest ecg-grid" aria-hidden="true">
                  <div className="ecg-track flex w-[200%] h-full">
                    {[0, 1].map((i) => (
                      <svg key={i} className="w-1/2 h-full shrink-0" viewBox="0 0 600 56" preserveAspectRatio="none" fill="none">
                        <defs>
                          <filter id="ecg-glow-1" x="-5%" y="-20%" width="110%" height="140%">
                            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#15803D" floodOpacity="0.45" />
                          </filter>
                        </defs>
                        <path d={ECG_PATH} stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" filter="url(#ecg-glow-1)" />
                        <circle cx="552" cy="40" r="3" fill="#15803D" filter="url(#ecg-glow-1)" />
                      </svg>
                    ))}
                  </div>
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-light-surface-container-lowest to-transparent" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-light-surface-container-lowest to-transparent" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                  {([
                    ["Heart Rate", "72 bpm", "Normal sinus", true],
                    ["RMSSD", "38.2 ms", "HRV index", false],
                    ["SpO₂", "98%", "rPPG derived", false],
                    ["QRS", "94 ms", "Within limits", true],
                  ] as const).map(([label, value, sub, accent]) => (
                    <div key={label} className="bg-light-surface-container-low rounded-md p-3 border border-light-outline-variant">
                      <p className="font-label text-label-md text-light-on-surface">{label}</p>
                      <p className="font-mono text-title-lg text-light-on-surface tabular-nums">{value}</p>
                      <p className={`font-body text-body-sm ${accent ? "text-light-primary font-medium" : "text-light-on-surface-variant"}`}>{sub}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-gutter-lg h-full">
              <div data-reveal className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-light-primary uppercase tracking-wider">Platform Capabilities</span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                  All your vitals and risk insights at a glance
                </h2>
                <p className="font-body text-body-lg text-light-on-surface max-w-prose text-pretty">
                  Connect wearables, smartphone readings, and laboratory results in one calm dashboard so you and your doctor can spot patterns early.
                </p>
              </div>
              <div data-reveal-group className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm flex-1">
                {CAPABILITIES.map((c) => (
                  <div
                    key={c.title}
                    data-reveal-item
                    className="flex items-start gap-gutter-sm p-3.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-sm"
                  >
                    <div className="p-2 rounded-md bg-light-secondary-container text-light-primary shrink-0">
                      <c.icon className="text-title-lg" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-headline text-title-md text-light-on-surface">{c.title}</h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{c.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="app-features"
          className="py-section bg-light-primary text-light-on-primary"
          onMouseEnter={() => setSlidePaused(true)}
          onMouseLeave={() => setSlidePaused(false)}
        >
          <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div data-reveal className="lg:col-span-4 flex flex-col gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-primary-container">Special Offer</span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-primary text-balance">
                What you get with AIMHER Health, for free
              </h2>
              <p className="font-body text-body-md text-light-on-primary-container text-pretty">
                Explore full AIMHER Health vitals monitoring, risk stratification, and clinical reports for free—no wearable required.
              </p>
            </div>

            <div data-reveal className="lg:col-span-4 flex justify-center">
              <div className="w-64 bg-light-inverse-surface rounded-xl p-2 border-2 border-light-outline/40 shadow-lg">
                <div className="bg-light-surface-container-lowest text-light-on-surface rounded-lg overflow-hidden flex flex-col min-h-[380px]">
                  <div className="px-3 py-2.5 bg-light-surface border-b border-light-outline-variant/40 flex items-center justify-between">
                    <span className="font-headline text-label-lg text-light-primary">AIMHER</span>
                    <div className="flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                      <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-container">Day</span>
                      <span className="px-1.5 py-0.5 rounded-sm bg-light-primary text-light-on-primary">Month</span>
                    </div>
                  </div>

                  {slide === 0 && (
                    <div className="p-3 flex flex-col gap-3 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface-variant">29 May – 27 Jun</span>
                        <span className="font-label text-label-sm text-light-primary">Normal</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          ["Heart Rate", "72 bpm"],
                          ["HRV (RMSSD)", "38.2 ms"],
                          ["SpO₂", "98%"],
                          ["Cycle Day", "Day 14"],
                        ] as const).map(([l, v], i) => (
                          <div key={l} className="p-2.5 rounded-md bg-light-surface border border-light-outline-variant/40">
                            <p className="font-label text-label-sm text-light-on-surface-variant">{l}</p>
                            <p className={`font-mono text-title-md tabular-nums ${i === 3 ? "text-light-primary" : "text-light-on-surface"}`}>{v}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-auto p-2.5 rounded-md bg-light-secondary-container/50 flex items-center justify-between">
                        <span className="font-label text-label-sm text-light-on-secondary-container">30-Day Trend</span>
                        <span className="font-label text-label-sm text-light-primary">Stable</span>
                      </div>
                    </div>
                  )}

                  {slide === 1 && (
                    <div className="p-3 flex flex-col gap-3 flex-1">
                      <div className="p-3 rounded-md bg-light-secondary-container/60 flex items-center justify-between">
                        <div>
                          <p className="font-label text-label-sm text-light-on-secondary-container">PMOS Risk Index</p>
                          <p className="font-headline text-title-lg text-light-primary tabular-nums">Low · 14%</p>
                        </div>
                        <BadgeCheck className="text-light-primary text-headline-md" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <p className="font-label text-label-sm text-light-on-surface-variant uppercase">Key SHAP Drivers</p>
                        {([
                          ["HRV Stability", "+0.42"],
                          ["Resting Heart Rate", "+0.28"],
                          ["Cycle Regularity", "+0.19"],
                        ] as const).map(([l, v]) => (
                          <div key={l} className="p-2 rounded-md bg-light-surface border border-light-outline-variant/40 flex items-center justify-between">
                            <span className="font-body text-body-sm text-light-on-surface">{l}</span>
                            <span className="font-mono text-label-sm text-light-primary tabular-nums">{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {slide === 2 && (
                    <div className="p-3 bg-light-surface-dim/50 flex flex-col justify-center flex-1">
                      <div className="bg-light-surface-container-lowest rounded-md p-3 border border-light-outline-variant shadow-sm flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-headline text-label-lg text-light-on-surface">Export Clinical Report</span>
                          <X className="text-body-md text-light-on-surface-variant" />
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Share structured vitals and PMOS/MAMH screening summaries with your doctor.
                        </p>
                        {([
                          ["Format", "PDF + HL7 FHIR"],
                          ["Range", "Last 30 days"],
                        ] as const).map(([l, v]) => (
                          <div key={l} className="p-2 rounded-sm bg-light-surface border border-light-outline-variant/40 flex items-center justify-between">
                            <span className="font-label text-label-sm text-light-on-surface-variant">{l}</span>
                            <span className="font-mono text-label-sm text-light-on-surface">{v}</span>
                          </div>
                        ))}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <span className="text-center py-1.5 rounded-sm bg-light-surface-container text-light-on-surface font-label text-label-sm">Cancel</span>
                          <span className="text-center py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm">Download</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {slide === 3 && (
                    <div className="p-3 flex flex-col gap-2.5 flex-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Daily Health Tip</span>
                      <div className="p-3 rounded-md bg-light-secondary-container/60 flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <Lightbulb className="text-light-primary text-title-md" />
                          <span className="font-headline text-label-lg text-light-on-surface">Luteal Phase Recovery</span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Aim for 7.5+ hours of sleep tonight and magnesium-rich greens to support steady overnight HRV.
                        </p>
                      </div>
                      <div className="p-2.5 rounded-md bg-light-surface border border-light-outline-variant/40 flex items-center justify-between">
                        <span className="font-label text-label-sm text-light-on-surface-variant">Daily Streak</span>
                        <span className="font-mono text-label-sm text-light-primary tabular-nums">12 Days</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div data-reveal className="lg:col-span-4 flex flex-col gap-gutter-lg">
              <div className="bg-light-primary-container text-light-on-primary rounded-tl-sm rounded-bl-sm rounded-tr-xl rounded-br-xl p-gutter-xl min-h-48 flex flex-col justify-center">
                <div key={slide} className="flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-title-lg text-light-on-primary">{PHONE_SLIDES[slide].title}</h3>
                  <p className="font-body text-body-md text-light-on-primary-container text-pretty">{PHONE_SLIDES[slide].body}</p>
                </div>
              </div>
              <CarouselControls
                count={PHONE_SLIDES.length}
                active={slide}
                onPrev={() => setSlide((s) => (s - 1 + PHONE_SLIDES.length) % PHONE_SLIDES.length)}
                onNext={() => setSlide((s) => (s + 1) % PHONE_SLIDES.length)}
                onDot={setSlide}
                ariaLabel="Feature carousel controls"
              />
            </div>
          </div>
        </section>

        <section id="conditions" className="py-section bg-light-surface">
          <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-sm max-w-2xl">
                <span className="font-label text-label-md text-light-primary uppercase tracking-wider">Health Conditions monitored by AIMHER Health</span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                  Focused screening across hormonal and metabolic health
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Filter condition domains">
                {CONDITION_FILTERS.map((f) => {
                  const selected = filter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setFilter(f.key)}
                      className={`inline-flex items-center px-3 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ease-state-change ${
                        selected
                          ? "bg-light-primary text-light-on-primary"
                          : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="relative w-full min-h-[430px] overflow-hidden py-2"
              style={{ perspective: "1200px" }}
              onMouseEnter={() => setCondHovered(true)}
              onMouseLeave={() => setCondHovered(false)}
            >
              {visibleConditions.map((c, idx) => {
                const style = condCardStyle(idx);
                const Icon = c.icon;
                return (
                  <article
                    key={`${c.category}-${c.title}`}
                    onClick={() => setActiveCond(idx)}
                    className="absolute top-0 left-1/2 w-72 overflow-hidden bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg shadow-md flex flex-col cursor-pointer transition-all duration-[550ms] ease-[cubic-bezier(0.2,0,0,1)]"
                    style={{ ...style, transformStyle: "preserve-3d", backfaceVisibility: "hidden" }}
                  >
                    <img src={c.img} alt={c.title} className="w-full h-36 object-cover object-top" />
                    <div className="p-gutter-md flex flex-col gap-gutter-sm">
                      <span className="w-fit px-2 py-0.5 rounded-full bg-light-secondary-container/70 text-light-on-secondary-container font-label text-label-sm">
                        {CONDITION_CATEGORY_LABELS[c.category]}
                      </span>
                      <header className="flex items-center gap-gutter-xs">
                        <Icon className="text-light-primary text-title-lg shrink-0" />
                        <h3 className="font-headline text-title-md text-light-on-surface">{c.title}</h3>
                      </header>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{c.desc}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-gutter-md" aria-label="Conditions 3D carousel controls">
              <button
                type="button"
                aria-label="Previous condition"
                onClick={() => setActiveCond((a) => (a - 1 + condCount) % condCount)}
                className="w-10 h-10 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
              >
                <ChevronLeft className="text-title-md" />
              </button>
              <div className="flex items-center gap-gutter-sm" role="tablist" aria-label="Select condition">
                {visibleConditions.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Condition ${i + 1}`}
                    aria-selected={i === activeCond}
                    onClick={() => setActiveCond(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-colors duration-state-change ${i === activeCond ? "bg-light-primary" : "bg-light-outline-variant"}`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next condition"
                onClick={() => setActiveCond((a) => (a + 1) % condCount)}
                className="w-10 h-10 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
              >
                <ChevronRight className="text-title-md" />
              </button>
            </div>
          </div>
        </section>

        <section id="portals" className="relative py-section bg-light-surface-container-lowest">
          <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <div data-reveal className="lg:col-span-6 overflow-hidden rounded-xl border border-light-outline-variant/40">
                <img src={portalImage} alt="Black female physician reviewing health insights on a tablet with a smiling Black patient in a bright clinic" data-parallax className="w-full h-72 md:h-96 object-cover object-top" />
              </div>
              <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
                <div data-reveal className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-md text-light-primary uppercase tracking-wider">Healthcare Portals</span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                    Choose the portal built for your care setting
                  </h2>
                  <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                    Whether you are tracking your own wellness at home or managing screening across a hospital network, start in the right workspace.
                  </p>
                </div>

                <article
                  data-reveal
                  id="patient-portal"
                  onClick={() => setPortalModal("direct-patient")}
                  className="cursor-pointer bg-light-surface border border-light-primary/30 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <header className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-headline text-title-lg text-light-on-surface">Direct Patient Portal</h3>
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                        Most Popular
                      </span>
                    </header>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      For individuals seeking daily health tracking, personalized risk assessment, and hormonal wellness monitoring.
                    </p>
                  </div>
                  <footer>
                    <span className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:underline">
                      Open Direct Patient Portal <ArrowRight className="text-title-md" />
                    </span>
                  </footer>
                </article>
              </div>
            </div>

            <div data-reveal-group className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
              {(
                [
                  ["private-healthcare", "Private Healthcare Portal", "Private clinics, hospitals, and teaching hospitals serving patients directly."],
                  ["insurance-hmo", "Health Insurance & HMOs Portal", "Health Management Organizations and insurers supporting preventative coverage."],
                  ["public-health", "Government & Public Health Portal", "Primary, State, and Federal healthcare facilities serving communities nationwide."],
                  ["system-admin", "System Administration Portal", "Manage system-wide settings, users, analytics, and security policies."],
                ] as const
              ).map(([key, title, desc]) => (
                <button
                  key={key}
                  type="button"
                  data-reveal-item
                  onClick={() => setPortalModal(key)}
                  className="text-left h-full bg-light-surface border border-light-outline-variant/40 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
                >
                  <div className="flex flex-col gap-gutter-xs w-full">
                    <header className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-headline text-title-lg text-light-on-surface">{title}</h3>
                      <ArrowUpRight className="text-light-primary text-title-lg shrink-0" />
                    </header>
                    <p className="font-body text-body-md text-light-on-surface-variant">{desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {portalModal && modalData && (
            <div
              className="fixed inset-0 z-40 flex items-center justify-center p-gutter-lg bg-light-scrim/60 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="portal-modal-title"
              onClick={() => setPortalModal(null)}
            >
              <div
                className="modal-pop-in w-full max-w-2xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-gutter-md p-gutter-lg border-b border-light-outline-variant/40 bg-light-surface-container-low">
                  <div className="flex items-center gap-gutter-md">
                    <div className="w-11 h-11 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center shrink-0">
                      <ModalIcon className="text-title-lg" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <h3 id="portal-modal-title" className="font-headline text-title-lg text-light-on-surface">{modalData.title}</h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{modalData.subtitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close portal modal"
                    onClick={() => setPortalModal(null)}
                    className="w-9 h-9 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface inline-flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change shrink-0"
                  >
                    <X className="text-title-md" />
                  </button>
                </div>
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  {modalData.items.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => { setPortalModal(null); navigate(item.to); }}
                      className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant/50 hover:border-light-primary/60 hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change text-left"
                    >
                      <span className="flex flex-col gap-0.5">
                        <span className="font-headline text-title-md text-light-on-surface">{item.name}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">{item.desc}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-label text-label-lg text-light-primary shrink-0">
                        Login <ArrowRight className="text-title-md" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        <section
          id="premium-features"
          className="py-section bg-teal-900 text-white"
          onMouseEnter={() => setPremiumPaused(true)}
          onMouseLeave={() => setPremiumPaused(false)}
        >
          <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <div data-reveal className="lg:col-span-4 flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-teal-300 uppercase tracking-wider">AIMHER Health Plans</span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-white text-balance">
                  Basic, Classic &amp; Premium plans for every stage
                </h2>
                <p className="font-body text-body-md text-teal-200 text-pretty">
                  Choose the level of hormonal, metabolic, and clinical support that fits your needs—from daily check-ins and health tips to severity analysis and direct clinician consultations.
                </p>
                <div className="flex flex-wrap items-center gap-gutter-xs pt-2" role="tablist" aria-label="Select AIMHER Health plan">
                  {PLANS.map((p, i) => (
                    <button
                      key={p.key}
                      type="button"
                      role="tab"
                      aria-selected={premium === i}
                      onClick={() => setPremium(i)}
                      className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ease-state-change ${
                        premium === i
                          ? "bg-white text-teal-900"
                          : "bg-teal-800 border border-teal-700 text-teal-100 hover:bg-teal-700"
                      }`}
                    >
                      {p.pill}
                    </button>
                  ))}
                </div>
              </div>

              <div data-reveal className="lg:col-span-4 flex justify-center">
                <div className="w-64 bg-teal-800 rounded-xl p-2 border-2 border-teal-700 shadow-lg">
                  <div className="bg-light-surface-container-lowest text-light-on-surface rounded-lg overflow-hidden flex flex-col min-h-[380px]">
                    <div className="px-3 py-2.5 bg-light-surface border-b border-light-outline-variant/40 flex items-center justify-between">
                      <span className="font-headline text-label-lg text-light-primary">AIMHER+</span>
                      <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                        {PLANS[premium].phoneBadge}
                      </span>
                    </div>

                    <div key={premium} className="p-3 flex flex-col gap-2.5 flex-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant uppercase">{PLANS[premium].phoneTitle}</span>
                      {PLANS[premium].phoneRows.map((row, i) => {
                        if (row.kind === "cta") {
                          const RowIcon = row.icon ?? Stethoscope;
                          return (
                            <div key={i} className="p-3 rounded-md bg-light-surface border border-light-outline-variant flex flex-col gap-2">
                              <div className="flex items-center gap-2">
                                <RowIcon className="text-light-primary text-title-lg" />
                                <span className="font-headline text-label-lg text-light-on-surface">{row.label}</span>
                              </div>
                              <p className="font-body text-body-sm text-light-on-surface-variant">{row.body}</p>
                              <span className="inline-flex items-center justify-center py-1.5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm">
                                {row.cta}
                              </span>
                            </div>
                          );
                        }
                        if (row.kind === "card" && row.title) {
                          return (
                            <div key={i} className="p-2.5 rounded-md bg-light-secondary-container/60 flex flex-col gap-0.5">
                              <span className="font-label text-label-sm text-light-on-secondary-container">{row.label}</span>
                              <p className="font-headline text-title-md text-light-primary">{row.title}</p>
                            </div>
                          );
                        }
                        if (row.kind === "card") {
                          return (
                            <div key={i} className="mt-auto p-2.5 rounded-md bg-light-secondary-container/50 flex items-center justify-between">
                              <span className="font-label text-label-sm text-light-on-secondary-container">{row.label}</span>
                              <span className="font-label text-label-sm text-light-primary">{row.sub}</span>
                            </div>
                          );
                        }
                        const RowIcon = row.icon ?? Sun;
                        return (
                          <div
                            key={i}
                            className={`p-2.5 rounded-md flex items-center justify-between ${
                              row.accent
                                ? "bg-light-secondary-container/60"
                                : "bg-light-surface border border-light-outline-variant/40"
                            }`}
                          >
                            <div>
                              <p className="font-label text-label-md text-light-on-surface">{row.label}</p>
                              <p className={`font-mono text-label-sm tabular-nums ${row.accent ? "text-light-primary" : "text-light-on-surface-variant"}`}>{row.sub}</p>
                            </div>
                            <RowIcon className="text-light-primary text-title-lg" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div data-reveal className="lg:col-span-4 flex flex-col gap-gutter-lg">
                <div className="bg-teal-800 border border-teal-700 rounded-tl-sm rounded-bl-sm rounded-tr-xl rounded-br-xl overflow-hidden min-h-60">
                  <div
                    className="flex transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)]"
                    style={{ transform: `translateX(-${premium * 100}%)` }}
                  >
                    {PLANS.map((p) => (
                      <div key={p.key} className="w-full shrink-0 p-gutter-xl flex flex-col justify-center gap-gutter-sm min-h-60">
                        <span
                          className={`w-fit px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                            p.popular
                              ? "inline-flex items-center gap-1 bg-white text-teal-900"
                              : "bg-teal-900 border border-teal-700 text-teal-300"
                          }`}
                        >
                          {p.popular && <Sparkles className="text-body-sm" aria-hidden="true" />}
                          {p.cardBadge}
                        </span>
                        <h3 className="font-headline text-title-lg text-white">{p.cardTitle}</h3>
                        <ul className="flex flex-col gap-1.5 pt-1 font-body text-body-sm text-teal-100">
                          {p.cardFeatures.map((f) => (
                            <li key={f} className="flex items-center gap-2">
                              <Check className="text-teal-300 text-title-md shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => navigate("/subscription/upgrade")}
                          className="mt-2 w-fit inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-teal-900 font-label text-label-md hover:bg-teal-100 transition-colors duration-state-change ease-state-change"
                        >
                          {p.cta}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <CarouselControls
                  count={PLANS.length}
                  active={premium}
                  onPrev={() => setPremium((p) => (p - 1 + PLANS.length) % PLANS.length)}
                  onNext={() => setPremium((p) => (p + 1) % PLANS.length)}
                  onDot={setPremium}
                  ariaLabel="Plan carousel controls"
                  tone="teal"
                />
              </div>
            </div>

            <div data-reveal-group className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {PLANS.map((p, i) => (
                <button
                  key={p.key}
                  type="button"
                  data-reveal-item
                  onClick={() => setPremium(i)}
                  className={`text-left p-gutter-lg rounded-xl hover:bg-teal-800 transition-colors duration-state-change ease-state-change flex flex-col gap-2 ${
                    premium === i
                      ? "bg-teal-800/80 border-2 border-white/80"
                      : "bg-teal-800/50 border border-teal-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-title-md text-white">{p.pill}</span>
                    {p.popular && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white font-label text-label-sm text-teal-900">
                        <Sparkles className="text-body-sm" aria-hidden="true" /> Popular
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-teal-200 text-pretty">{p.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-section bg-light-surface text-light-on-surface">
          <div data-reveal className="max-w-5xl mx-auto px-page-margin flex flex-col items-center gap-gutter-xl text-center">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">See the Video</h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">How it works</p>
            </div>
            <div className="relative w-full overflow-hidden rounded-xl border border-light-outline-variant/50 bg-light-inverse-surface shadow-md">
              <video
                ref={videoRef}
                src="https://res.cloudinary.com/dhabs8z5m/video/upload/v1797946389/video_2026-12-22_13-49-16_rkft7y.mp4"
                poster={videoImage}
                playsInline
                controls={videoPlaying}
                preload="metadata"
                className="w-full h-full object-contain bg-light-inverse-surface"
                onPlay={() => setVideoPlaying(true)}
                onPause={() => setVideoPlaying(false)}
                onEnded={() => setVideoPlaying(false)}
              />
              {!videoPlaying && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-gutter-md p-gutter-lg bg-gradient-to-t from-light-inverse-surface/90 via-light-inverse-surface/65 to-light-inverse-surface/40">
                  <button
                    type="button"
                    aria-label="Play video: How AIMHER Health works"
                    onClick={() => videoRef.current?.play()}
                    className="w-16 h-16 rounded-full bg-light-surface-container-lowest/95 text-light-primary inline-flex items-center justify-center shadow-lg transition-transform duration-state-change ease-state-change hover:scale-105"
                  >
                    <Play className="text-headline-lg fill-current" />
                  </button>
                  <p className="font-headline text-title-lg text-light-on-primary max-w-md text-balance">
                    On top of daily wellness, get early clinical insights from home
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="create-account" className="relative overflow-hidden py-10 md:py-12 bg-light-primary text-light-on-primary">
          <img
            src={ctaBgImage}
            alt="Happy family running together in a sunlit field representing everyday health and wellness"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-light-primary/90 via-light-primary/80 to-light-primary/65" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-page-margin flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-xl">
            <div className="flex flex-col gap-gutter-sm max-w-2xl">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-primary text-balance">
                Start monitoring your health with AI today
              </h2>
              <p className="font-body text-body-lg text-light-on-primary-container text-pretty">
                Create your patient account in minutes. No wearable required to get started.
              </p>
            </div>
            <button
              onClick={() => navigate("/signup")}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-DEFAULT bg-light-surface-container-lowest text-light-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low shrink-0"
            >
              Create Patient Account <ArrowRight className="text-title-md" />
            </button>
          </div>
        </section>
      </main>

      <footer id="about" className="bg-teal-900 text-white border-t border-teal-800 py-8">
        <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
          <div className="md:col-span-5 flex flex-col gap-gutter-sm">
            <a
              href="#top"
              onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              className="inline-flex items-center w-fit bg-white rounded-full px-4 py-2 shadow-sm"
              aria-label="Back to top"
            >
              <Logo variant="full" />
            </a>
            <p className="font-body text-body-sm text-teal-200 max-w-sm leading-relaxed">
              AI-MSHM Clinical Decision Support System for early detection of PMHRS (PMOS &amp; MAMH) and associated cardiometabolic risks.
            </p>
            <p className="font-body text-body-sm text-teal-200">
              hello@aimherhealth.com · +234 812 9524 692 · Lagos, Nigeria
            </p>
            <div className="flex flex-wrap items-center gap-gutter-xs pt-2" aria-label="AIMHER Health social media">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="w-9 h-9 rounded-lg border border-teal-700 bg-teal-800 text-teal-100 hover:text-white hover:bg-teal-700 transition-colors duration-state-change ease-state-change inline-flex items-center justify-center"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d={s.svg} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-teal-300 uppercase tracking-wider">Platform</h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-teal-100">
              {NAV_LINKS.slice(0, 3).map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={(e) => { e.preventDefault(); scrollTo(l.href); }} className="hover:text-white transition-colors">{l.label}</a>
                </li>
              ))}
              <li>
                <a href="#premium-features" onClick={(e) => { e.preventDefault(); scrollTo("#premium-features"); }} className="hover:text-white transition-colors">Plans</a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-teal-300 uppercase tracking-wider">Company</h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-teal-100">
              {["About Us", "Blog", "Careers", "Contact Us"].map((l) => (
                <li key={l}><a href="#about" className="hover:text-white transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-teal-300 uppercase tracking-wider">Stay Updated</h3>
            <p className="font-body text-body-sm text-teal-200">Get the latest AI health insights and updates.</p>
            <form
              className="flex items-center gap-gutter-xs"
              onSubmit={(e) => e.preventDefault()}
            >
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="Enter your email"
                className="w-full px-3 py-2 rounded-DEFAULT bg-teal-800 border border-teal-700 font-body text-body-sm text-white placeholder-teal-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus:border-teal-500"
              />
              <button
                type="submit"
                className="px-gutter-md py-2 rounded-DEFAULT bg-white text-teal-900 font-label text-label-md hover:bg-teal-100 transition-colors duration-state-change ease-state-change shrink-0"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-page-margin mt-6 pt-5 border-t border-teal-800 flex flex-col sm:flex-row items-center justify-between gap-gutter-md font-body text-body-sm text-teal-400">
          <span>© 2025 AIMHER Health. All rights reserved.</span>
          <div className="flex items-center gap-gutter-lg">
            {["Privacy Policy", "Terms of Use", "Cookie Notice"].map((l) => (
              <a key={l} href="#about" className="hover:text-white transition-colors">{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WelcomeScreen;

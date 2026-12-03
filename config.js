/**
 * ============================================================================
 * AUTHZEN INTELLIGENCE — SOFTWARE DEMO BOOKING FORM CONFIGURATION
 * ============================================================================
 * Reference: https://authzeni.in/products.html
 *
 * Edit this file to:
 *   1. Connect your SMTP server (via EmailJS) or Web3Forms / FormSubmit
 *   2. Customize Authzen Intelligence's 5 enterprise software products
 *
 * NOTE: No Node.js, backend server, or database is required.
 * ============================================================================
 */

window.DEMO_FORM_CONFIG = {
  // --------------------------------------------------------------------------
  // 1. BRAND & COMPANY DETAILS
  // --------------------------------------------------------------------------
  brand: {
    name: "Product Demo Book",
    logoMark: "AZ",
    websiteUrl: "https://authzeni.in/products.html",
    headline: "Book a Live Product Demo",
    subheadline:
      "Choose any of Authzen Intelligence's software platforms or select General for custom work-related demos. Our solutions team will confirm a tailored 1-on-1 walkthrough.",
    responseTimeText: "Direct reply from Authzen Solutions Team",
    receiverName: "Authzen Solutions Team",
    contactEmail: ["info@authzeni.in", "niteshmehta616@gmail.com"]
  },

  // --------------------------------------------------------------------------
  // 2. EMAIL / SMTP CONFIGURATION (No Node.js, No Database Required)
  // --------------------------------------------------------------------------
  // Choose your delivery provider:
  //   - "php_smtp"   (Recommended for cPanel — enter your direct SMTP host,
  //                   port, username & password securely inside smtp-config.php)
  //   - "emailjs"    (Static hosting without PHP — connects SMTP via EmailJS)
  //   - "web3forms"  (Simple 1-key option — sends directly to your email)
  //   - "formsubmit" (Zero signup — confirms email on 1st submission)
  email: {
    provider: "php_smtp",

    // Option A: Direct Custom SMTP on cPanel (Recommended — Unlimited, No 3rd-party)
    // SECURITY NOTE: Enter your SMTP host, port, username & password inside
    //                smtp-config.php (server-side), NOT here in config.js!
    phpSmtp: {
      endpoint: "send-demo.php"
    },

    // Option B: EmailJS (Supports Custom SMTP, Gmail, Outlook, Zoho, Brevo)
    // Free setup (200 emails/mo): https://www.emailjs.com/
    emailjs: {
      publicKey: "YOUR_EMAILJS_PUBLIC_KEY",   // Account -> API Keys -> Public Key
      serviceId: "YOUR_EMAILJS_SERVICE_ID",   // Email Services -> Service ID (your SMTP)
      templateId: "YOUR_EMAILJS_TEMPLATE_ID", // Email Templates -> Template ID
      toEmail: "info@authzeni.in"             // Recipient inbox
    },

    // Option C: Web3Forms (Free Access Key: https://web3forms.com/)
    web3forms: {
      accessKey: "YOUR_WEB3FORMS_ACCESS_KEY"
    },

    // Option D: FormSubmit (No account needed — confirms email on 1st submit)
    formsubmit: {
      toEmail: "info@authzeni.in"          // Replace with info@authzeni.in to activate
    }
  },

  // --------------------------------------------------------------------------
  // 3. AUTHZEN INTELLIGENCE — 5 PROPRIETARY SOFTWARE PRODUCTS
  // --------------------------------------------------------------------------
  // Deep-link support: index.html?product=altishub (or rayops, primehost, etc.)
  products: [
    {
      id: "altishub",
      name: "AltisHub",
      category: "PropTech & ERP",
      tagline: "Housing Society Management Software & 100X Billing ERP",
      description:
        "The sovereign operating system for elite gated communities and RWAs in India — featuring deterministic double-entry billing, gate chime loop, RFID boom-barrier automation, and zero-reconciliation UPI.",
      duration: "30 min live demo",
      accent: "#2563EB",
      accentSoft: "#EFF6FF",
      icon: "altishub",
      url: "https://www.altishub.in",
      tags: ["100X Billing ERP", "Pre-Flight Simulation", "Gate Chime Loop", "RFID Radar", "UPI Direct Settlement"],
      highlights: [
        "Deterministic 100X double-entry billing with pre-flight simulation",
        "Walk-in gate chime loop & RFID boom-barrier automation",
        "Zero-reconciliation UPI payment gateway & member living app"
      ]
    },
    {
      id: "transnational-voyages",
      name: "Transnational Voyages",
      category: "Travel Tech",
      tagline: "Travel Agency Operating Desk & AI Itinerary Platform",
      description:
        "Sell the journey from one desk — draft day-by-day itineraries with AI, send single branded quote & payment links, collect advances via Razorpay/PayPal, and enforce 4-seat team governance.",
      duration: "25 min live demo",
      accent: "#0D9488",
      accentSoft: "#F0FDFA",
      icon: "voyages",
      url: "https://authzeni.in/product-transnational-voyages.html",
      tags: ["Plan → Quote → Pay → Book", "AI Itineraries", "Razorpay & PayPal", "4-Seat Governance", "Named Activity Log"],
      highlights: [
        "AI-assisted day-by-day itinerary drafting & branded client quotes",
        "Unified payment links supporting Razorpay & PayPal advances",
        "4-seat team governance backed by an immutable named activity log"
      ]
    },
    {
      id: "rayops",
      name: "RayOps",
      category: "CloudOps & Infra",
      tagline: "CloudOps & Infrastructure Intelligence Platform",
      description:
        "End-to-end Kubernetes cluster automation, distributed OpenTelemetry tracing, eBPF observability, and predictive anomaly remediation for engineering teams with sub-10ms alerting.",
      duration: "30 min live demo",
      accent: "#7C3AED",
      accentSoft: "#F5F3FF",
      icon: "rayops",
      url: "https://www.rayops.in",
      tags: ["K8s Topology Graph", "OTel Distributed Tracing", "eBPF Observability", "Sub-10ms Alerts", "OPA Policy Gate"],
      highlights: [
        "Live Kubernetes topology graph & low-overhead eBPF observability",
        "OpenTelemetry distributed tracing & predictive anomaly detection",
        "Sub-10ms alerting workflows with automated OPA policy gates"
      ]
    },
    {
      id: "primehost",
      name: "PrimeHost",
      category: "CloudOps & Infra",
      tagline: "Enterprise Managed Cloud Infrastructure & Web Hosting",
      description:
        "High-availability managed hosting powered by PCIe Gen4 NVMe arrays, redundant Tier-IV data centers, multi-layer L3–L7 DDoS scrubbing, and 24/7 SysOps backed by a 99.99% uptime SLA.",
      duration: "25 min live demo",
      accent: "#0284C7",
      accentSoft: "#F0F9FF",
      icon: "primehost",
      url: "https://primehost.infotechdreams.com/",
      tags: ["99.99% Uptime SLA", "Gen4 NVMe Arrays", "Multi-Tier DDoS Shield", "Offsite Snapshots", "24/7 SysOps"],
      highlights: [
        "PCIe Gen4 NVMe arrays hosted in redundant Indian Tier-IV datacenters",
        "Multi-layer L3–L7 DDoS scrubbing & automated offsite snapshots",
        "Dedicated 24/7 SysOps engineers backed by a 99.99% uptime SLA"
      ]
    },
    {
      id: "authzen-portal",
      name: "Authzen Portal",
      category: "Identity & Gateways",
      tagline: "Zero-Trust Enterprise Gateway & Client Workspace",
      description:
        "Unified client and partner workspace featuring zero-knowledge identity verification, ephemeral session token issuance, granular RBAC access controls, and tamper-evident compliance audit ledgers.",
      duration: "30 min live demo",
      accent: "#059669",
      accentSoft: "#ECFDF5",
      icon: "portal",
      url: "https://portal.authzeni.in/",
      tags: ["Zero-Trust Access", "Ephemeral Tokens", "RBAC Studio", "Tamper-Evident Ledger", "SAML / OIDC SSO"],
      highlights: [
        "Zero-knowledge identity verification & ephemeral session tokens",
        "Granular RBAC Studio with enterprise SAML / OIDC Single Sign-On",
        "Tamper-evident audit ledgers built for DPDP Act & ISO 27001 readiness"
      ]
    },
    {
      id: "general",
      name: "General",
      category: "Custom & Consulting",
      tagline: "General inquiry, custom software development, or other work-related demo.",
      description:
        "Looking for custom software development, enterprise integrations, architecture consulting, or another work-related walkthrough? Schedule a general discovery session with our solutions team.",
      duration: "30 min live demo",
      accent: "#475569",
      accentSoft: "#F1F5F9",
      icon: "general",
      url: "https://authzeni.in/contact.html",
      tags: ["Custom Software", "Consulting", "Enterprise Integrations", "Work-Related Inquiry"],
      highlights: [
        "Open discovery discussion tailored to your business or project needs",
        "Custom software, integration, and security architecture guidance",
        "Clear roadmap, timeline estimate, and next steps for your team"
      ]
    }
  ]
};

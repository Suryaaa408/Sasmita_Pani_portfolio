export const artist = {
  name: "Sasmita Pani",
  eyebrow: "3D Artist · Portfolio 2025",
  headline: "Shaping quiet worlds, one polygon at a time.",
  intro:
    "A visual artist turns ideas and emotions into images and forms, using imagination and skill to inspire and connect people.",
  status: "Available for freelance & studio collaborations",
  portrait: "/About_Image.png",
  portraitAlt: "Studio portrait of Sasmita Pani",
  portraitCaption: "Personal archive, 2025",
  bio: [
    "Design is thinking made visual." – Saul Bass,
    "I am a 3D visual artist dedicated to crafting immersive, believable digital worlds that connect with audiences. Driven by curiosity and creativity, I transform concepts into polished, high-quality visuals, with careful thought behind every creative choice.",
    "My National Academic Award for Creative Illustration strengthened my confidence and inspired me to pursue new challenges, including competing in MAAC 24FPS as part of a team. The experience taught me to collaborate effectively, exchange ideas and contribute towards a shared creative vision.",
  ],
  email: "sasmita.pani048@gmail.com",
  socials: [
    { name: "Behance", href: "https://www.behance.net/sasmitapani2", handle: "sasmitapani2" },
    { name: "LinkedIn", href: "https://www.linkedin.com/in/sasmita-pani-b3536033b/", handle: "Sasmita Pani" },
    {
      name: "Instagram",
      href: "https://www.instagram.com/unico_iuova?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
      handle: "@unico_iuova",
    },
  ],
};

export const navLinks = [
  { label: "Home", href: "#home", id: "home" },
  { label: "About", href: "#about", id: "about" },
  { label: "Work", href: "#work", id: "work" },
  { label: "Contact", href: "#contact", id: "contact" },
];

export const skills = [
  "3D Modeling and Texturing",
  "Lighting",
  "Environment Design",
];

export const tools = [
  { name: "Photoshop", icon: "/tools/photoshop.svg" },
  { name: "3ds Max", icon: "/tools/3ds-max.svg" },
  { name: "Maya", icon: "/tools/maya.svg" },
  { name: "Substance", icon: "/tools/substance.svg" },
  { name: "Blender", icon: "/tools/blender.svg" },
  { name: "ZBrush", icon: "/tools/zbrush.svg" },
];

export const education = [
  {
    years: "2024 - 2026",
    title: "Advanced Design in 3D Edge Plus",
    institution: "MAAC Institute",
  },
  {
    years: "2022 - 2024",
    title: "Higher Secondary Education",
    institution: "Loyola School",
  },
];

export const projectCategories = [
  "All",
  "Character Modeling",
  "Environment & Scenes",
  "Product Visualization",
  "Sculpting",
] as const;

export type ProjectCategory = (typeof projectCategories)[number];

export type Project = {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, "All">;
  image: string;
  alt: string;
  frame?: string;
  detailImages: string[];
  detailFrame?: string;
  writeup: string;
  toolsUsed: string[];
};

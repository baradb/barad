/** Work experience, from the resume (public/resume.pdf), in the order shown on the site. */
export type Entry = {
  title: string;
  org: string;
  location: string;
  period: string;
  summary?: string;
  highlights?: string[];
  /** The company's own logo, in public/logos/. */
  logo: { src: string; width: number; height: number };
  /** Tools named in the highlights, shown as tags. */
  tools: string[];
};

export const work: Entry[] = [
  {
    title: "Mechanical Team Lead",
    org: "Waterloo Underwater Technology Team (WUTT)",
    location: "Waterloo, ON",
    period: "Sep 2026 – Present",
    logo: { src: "/logos/wutt.png", width: 678, height: 234 },
    tools: ["SOLIDWORKS", "ESP32", "Arduino", "Raspberry Pi"],
    highlights: [
      "Leading the mechanical development of an underwater robotic vehicle for the international MATE ROV competition",
      "Designing mechanical assemblies and structural components in SOLIDWORKS, considering manufacturability, component integration and underwater operating conditions",
      "Collaborating on the integration of ESP32, Arduino and Raspberry Pi hardware within the vehicle's mechanical architecture",
      "Developing a minimum viable prototype focused on waterproofing, electronics protection and system reliability",
    ],
  },
  {
    title: "Architectural Assistant",
    org: "ArchiFad Architecture and Interior Design",
    location: "Aurora, ON",
    period: "Jan 2025 – Jun 2025",
    logo: { src: "/logos/archifad.png", width: 250, height: 99 },
    tools: ["AutoCAD", "SOLIDWORKS", "Fusion 360"],
    highlights: [
      "Developed technical drawings, floor plans and mechanical designs using AutoCAD, SOLIDWORKS and Fusion 360",
      "Evaluated materials, components and fabrication methods to support design feasibility and prototype development",
      "Collaborated directly with clients to translate project requirements into practical design solutions and refine deliverables based on feedback",
    ],
  },
];

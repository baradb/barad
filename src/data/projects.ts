/**
 * Projects, newest first. `current` is shown first on /projects under "Currently
 * working on" (and is peeked at on the About page); `projects` are the finished ones.
 *
 * Media: files live in public/projects/. Each project lists its photos and videos in
 * `media` (see src/data/media.ts for the shape and the rules), and the page lays them
 * out in one row at a shared height, uncropped. With no media, two empty photo slots show.
 */
import type { Media } from "@/data/media";

export type Project = {
  name: string;
  period: string;
  description: string;
  tools?: string[];
  highlights?: string[];
  href?: string;
  media?: Media[];
};

export const current: Project[] = [
  {
    name: "Autonomous Underwater Robot",
    period: "In progress",
    description:
      "As Mechanical Team Lead on the Waterloo Underwater Technology Team, I'm leading the mechanical development of an underwater robotic vehicle for the international MATE ROV competition.",
    tools: ["SOLIDWORKS", "ESP32", "Arduino", "Raspberry Pi"],
    highlights: [
      "Designing mechanical assemblies and structural components in SOLIDWORKS for manufacturability and underwater operating conditions",
      "Integrating ESP32, Arduino and Raspberry Pi hardware into the vehicle's mechanical architecture",
      "Building a minimum viable prototype focused on waterproofing, electronics protection and system reliability",
    ],
    media: [
      {
        type: "image",
        src: "/projects/wutt-robot.jpg",
        alt: "The underwater robot's aluminium-extrusion frame on a workshop floor, with blue thrusters, a sealed electronics tube and wiring",
        width: 1600,
        height: 2133,
      },
      {
        type: "video",
        src: "/projects/wutt-video.mp4",
        poster: "/projects/wutt-video-poster.jpg",
        label: "Video of the underwater robot build in the workshop",
        width: 568,
        height: 320,
      },
    ],
  },
];

export const projects: Project[] = [
  {
    name: "Automated Track Switching System",
    period: "Dec 2026",
    description:
      "A servo-actuated track switching mechanism compatible with commercial Hot Wheels track, built for Spin Master.",
    tools: ["ESP32", "CAD", "C++"],
    highlights: [
      "Programmed an ESP32 to coordinate two servo motors through timed, button-triggered control sequences",
      "Tuned the track geometry through iterative prototyping: zero derailments across 7 validation trials, ~89% average velocity retention",
      "Co-authored an engineering design report for Spin Master covering methodology, CAD models, prototype iterations and results",
    ],
  },
  {
    name: "Electromechanical Pinball Machine",
    period: "Jan 2026",
    description:
      "A fully functional pinball machine with electromechanical actuators, interactive obstacles and an electronic scoring system.",
    tools: ["SOLIDWORKS", "Arduino", "AutoCAD"],
    highlights: [
      "Built an Arduino control system coordinating solenoids, game components and dynamic LED lighting in response to gameplay",
      "Fabricated structural and mechanical parts with 3D printing, woodworking and metal fabrication",
    ],
    media: [
      {
        type: "image",
        src: "/projects/pinball.jpg",
        alt: "The pinball machine in the dark, lit by rainbow LEDs, with solenoids, bumpers and flippers on the playfield",
        width: 1200,
        height: 1600,
      },
      {
        type: "video",
        src: "/projects/pinball-video.mp4",
        poster: "/projects/pinball-video-poster.jpg",
        label: "Video of the pinball machine prototype",
        width: 640,
        height: 488,
      },
    ],
  },
  {
    name: "Pneumatic Piston Engine Prototype",
    period: "Jun 2025",
    description:
      "A functional two-cylinder pneumatic piston engine built from LEGO components, fabricated metal parts and a vacuum-driven pressure system.",
    tools: ["AutoCAD", "Mechanical Design"],
    highlights: [
      "Designed supplementary mechanical components in AutoCAD to improve how the moving assemblies fit together",
      "Implemented a multi-gear transmission to demonstrate variable torque and rotational speed through gear ratios",
    ],
  },
  {
    name: "High School Yearbook",
    period: "Sep 2025 – Jun 2026",
    description:
      "Led a team of 30 to create a yearbook that captures our school spirit.",
    tools: ["Photoshop", "Friesens CONNECTME"],
    highlights: [
      "Managed a $30,000 budget: labour allocation, financial planning and project execution alongside Friesens",
      "Delegated tasks across the team to meet deadlines",
    ],
    media: [
      {
        type: "image",
        src: "/projects/yearbook.jpg",
        alt: "The 2025–26 yearbook cover, titled Spiral Staircase, in orange, white and grey on charcoal",
        width: 1200,
        height: 1600,
      },
    ],
  },
];

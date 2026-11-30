import React from 'react';
import { X, ArrowRight } from 'lucide-react';
import { ReportType, ToneType, DepthType } from '../types';

interface Template {
  title: string;
  category: string;
  description: string;
  query: string;
  reportType: ReportType;
  tone: ToneType;
  depth: DepthType;
}

const RESEARCH_TEMPLATES: Template[] = [
  {
    title: "Post-Quantum Cryptography & NIST Standards",
    category: "Cybersecurity & Standards",
    description: "In-depth review of ML-KEM, ML-DSA, SLH-DSA algorithms, performance benchmarks, and enterprise migration timelines.",
    query: "NIST post-quantum cryptography standardization FIPS 203 204 205 implementation challenges and hardware acceleration",
    reportType: "comprehensive",
    tone: "analytical",
    depth: "exhaustive",
  },
  {
    title: "Solid-State vs. Sodium-Ion Battery Scaling",
    category: "Clean Tech & Hardware",
    description: "Detailed techno-economic comparison of energy densities (Wh/kg), supply chain risks, cycle lives, and gigafactory rollout roadmaps.",
    query: "Solid-state battery vs sodium-ion battery commercial production scaling, cost per kWh, and automotive adoption 2025 2026",
    reportType: "market",
    tone: "analytical",
    depth: "deep",
  },
  {
    title: "Humanoid Robotics & Actuator Design Landscape",
    category: "Robotics & AI",
    description: "State-of-the-art analysis of rotary actuators, quasi-direct drives, tactile sensors, and commercial pilot deployments.",
    query: "Humanoid robotics commercial deployment warehouse logistics actuator torque density and embodied AI foundation models",
    reportType: "comprehensive",
    tone: "analytical",
    depth: "deep",
  },
  {
    title: "Autonomous Agent Orchestration Architectures",
    category: "Software & AI",
    description: "Comparison of multi-agent frameworks, consensus protocols, self-reflection loops, memory architectures, and production latency.",
    query: "Multi-agent LLM systems production architecture context window management memory graphs and evaluation benchmarks",
    reportType: "academic",
    tone: "academic",
    depth: "exhaustive",
  },
  {
    title: "Advanced Semiconductor Packaging (CoWoS)",
    category: "Hardware & Compute",
    description: "Evaluation of TSMC CoWoS packaging capacity expansion, glass substrates, HBM3e/HBM4 integration, and wafer fab constraints.",
    query: "Advanced semiconductor packaging TSMC CoWoS capacity glass substrates and HBM4 roadmap through 2026",
    reportType: "market",
    tone: "executive",
    depth: "deep",
  },
  {
    title: "Global Central Bank Digital Currencies (CBDC)",
    category: "Fintech & Policy",
    description: "Macro-level assessment of wholesale and retail CBDC implementations, cross-border settlement pilots, and privacy architectures.",
    query: "Central bank digital currencies wholesale cross border settlement BIS Project mBridge architecture and privacy",
    reportType: "executive",
    tone: "executive",
    depth: "deep",
  },
];

interface TemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: Template) => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  isOpen,
  onClose,
  onSelectTemplate,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-paper-card border-[1.5px] border-ink-border shadow-brutal rounded-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-5 border-b border-ink-border-subtle flex items-center justify-between bg-paper">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-accent font-bold">
              CURATED INQUIRIES
            </span>
            <h2 className="font-serif font-bold text-xl text-ink">Research Templates</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-paper-subtle transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-paper-card">
          {RESEARCH_TEMPLATES.map((tmpl, idx) => (
            <div
              key={idx}
              onClick={() => {
                onSelectTemplate(tmpl);
                onClose();
              }}
              className="p-4 rounded-xl bg-paper border border-ink-border-subtle hover:border-ink hover:shadow-brutal-xs cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div>
                <span className="font-mono text-[9px] uppercase tracking-wider text-accent font-bold block mb-1">
                  {tmpl.category}
                </span>

                <h4 className="font-serif font-bold text-sm text-ink group-hover:text-accent transition-colors leading-snug">
                  {tmpl.title}
                </h4>
                <p className="font-sans text-xs text-ink-muted mt-1 leading-relaxed line-clamp-2">
                  {tmpl.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-ink-border-subtle flex items-center justify-between font-mono text-[10px] text-ink-muted">
                <span className="capitalize">{tmpl.depth} depth</span>
                <span className="text-accent font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Launch &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';

const PILLARS = [
  {
    num: '01',
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    title: 'Pattern-Based DSA Mastery',
    desc: 'Learn data structures and algorithms structured by reusable patterns (Sliding Window, Two Pointers, Dynamic Programming) rather than overwhelming question dumps.'
  },
  {
    num: '02',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    title: 'ATS-Optimized Resume Engine',
    desc: 'Real-time keyword matching and format validation that guarantees your resume passes Workday, Greenhouse, and Lever enterprise screening algorithms.'
  },
  {
    num: '03',
    badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    title: 'System Design & Core CS Prep',
    desc: 'Master Operating Systems, DBMS, Computer Networks, and System Architecture with curated interview drill sheets.'
  },
  {
    num: '04',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    title: 'Campus Placement Tracker',
    desc: 'Stay ahead of college TPO deadlines, CGPA eligibility thresholds, backlog filters, and multi-stage hiring pipeline statuses.'
  }
];

const RADAR_SKILLS = [
  { label: 'Data Structures & Algorithms', pct: '92%', barClass: 'bg-blue-600 w-[92%]', textClass: 'text-blue-500' },
  { label: 'System Design & Architecture', pct: '78%', barClass: 'bg-blue-500 w-[78%]', textClass: 'text-blue-500' },
  { label: 'Resume ATS Verification', pct: '95%', barClass: 'bg-emerald-500 w-[95%]', textClass: 'text-emerald-500' },
  { label: 'Core CS & Technical Speed', pct: '88%', barClass: 'bg-purple-500 w-[88%]', textClass: 'text-purple-500' }
];

const PARTNERS = ['Google', 'Microsoft', 'Amazon', 'Atlassian', 'Uber', 'Adobe', 'Flipkart', 'Swiggy'];

const TESTIMONIALS = [
  {
    initials: 'AR',
    avatarClass: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
    name: 'Aarav Sharma',
    college: "IIT Bombay • CSE '25",
    quote: '"The DSA roadmaps and ATS resume generator were game changers. I cleared Google SDE-1 with a 32.5 LPA package after fixing my resume keyword gaps."',
    company: 'Google (32.5 LPA)'
  },
  {
    initials: 'PK',
    avatarClass: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
    name: 'Priya Kulkarni',
    college: "BITS Pilani • ECE '25",
    quote: '"Practicing with the System Design sheets and DSA roadmaps gave me the confidence to answer technical questions clearly. Landed my dream offer at Atlassian."',
    company: 'Atlassian (52.0 LPA)'
  },
  {
    initials: 'RV',
    avatarClass: 'bg-amber-500/20 text-amber-600 dark:text-amber-400',
    name: 'Rohan Verma',
    college: "VIT Vellore • IT '25",
    quote: '"The Campus Placement Tracker kept me on top of 18+ application deadlines. I received 3 offers and accepted Microsoft Security!"',
    company: 'Microsoft (45.0 LPA)'
  }
];

const FAQS = [
  {
    id: 'faq_1',
    question: 'Is TechPrep AI free for engineering students?',
    answer: 'Yes! TechPrep AI offers a comprehensive free tier that includes access to the core 350 DSA roadmap, 5 ATS resume scans per month, and campus placement application tracking. Advanced features are unlocked with TechPrep Pro.'
  },
  {
    id: 'faq_2',
    question: 'How does the ATS Resume Scoring engine work?',
    answer: 'Our ATS engine simulates parsing algorithms used by Enterprise ATS software (Workday, Greenhouse, Lever). It extracts technical skills, verifies bullet structure impact, measures keyword density against job descriptions, and checks for unparseable columns or tables.'
  },
  {
    id: 'faq_3',
    question: 'Can I track college campus placement eligibility?',
    answer: 'Absolutely. You can input your branch, CGPA, and backlog history to filter companies that meet your specific college placement office eligibility rules.'
  },
  {
    id: 'faq_4',
    question: 'How is the DSA roadmap structured?',
    answer: 'The DSA roadmap is grouped by pattern rather than topic order. It covers Arrays, Strings, Hashing, Two Pointers, Sliding Window, Stacks/Queues, Trees, Graphs, Heap/Priority Queue, and Dynamic Programming with complexity analysis.'
  }
];

export default function Sections() {
  const { showToast } = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', type: 'student', message: '' });

  const handleContactSubmit = (e) => {
    e.preventDefault();
    showToast('Thank you for reaching out! A TechPrep AI representative will contact you shortly.', 'success');
    setContactForm({ name: '', email: '', type: 'student', message: '' });
  };

  return (
    <>
      <section id="about" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <h2 className="text-xs font-mono font-bold tracking-widest text-blue-600 dark:text-blue-500 uppercase">
              About TechPrep AI
            </h2>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
              Built By Engineers, For Engineering Placement Success
            </p>
            <p className="text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Traditional college placement preparation is fragmented and outdated. TechPrep AI brings coding practice, resume parsing, and placement analytics into a single intelligent workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 text-left">
              {PILLARS.map((p) => (
                <div key={p.num} className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-elevated flex items-start space-x-3.5">
                  <div className={`w-9 h-9 rounded-md flex items-center justify-center font-bold text-sm shrink-0 ${p.badgeClass}`}>
                    {p.num}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-neutral-900 dark:text-white">{p.title}</h3>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">{p.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-lg space-y-5 text-left">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono font-semibold text-neutral-500 uppercase tracking-wider">PLACEMENT READINESS RADAR</div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">READY • 91.2%</span>
                </div>

                <div className="space-y-3.5 text-xs">
                  {RADAR_SKILLS.map((s) => (
                    <div key={s.label}>
                      <div className="flex justify-between font-semibold mb-1">
                        <span>{s.label}</span>
                        <span className={`font-mono ${s.textClass}`}>{s.pct}</span>
                      </div>
                      <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${s.barClass}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-left">
                {[
                  { val: '50,000+', sub: 'Active Engineering Students' },
                  { val: '400+', sub: 'College Campus Partners' },
                  { val: '1,200+', sub: 'Hiring Partners' },
                  { val: '₹18.4 LPA', sub: 'Avg. Tier-1 Package' }
                ].map((stat) => (
                  <div key={stat.sub} className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
                    <div className="text-2xl font-bold font-mono text-neutral-900 dark:text-white">{stat.val}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{stat.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="testimonials" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-4">
            <div className="text-xs font-mono font-semibold text-neutral-500 uppercase tracking-widest">
              STUDENTS HIRED AT TOP TECH ENTERPRISES & PRODUCT UNICORNS
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 pt-1">
              {PARTNERS.map((p) => (
                <span key={p} className="px-3.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-surface-elevated font-mono font-bold text-xs text-neutral-700 dark:text-neutral-300">
                  {p}
                </span>
              ))}
            </div>
          </div>

          <div className="text-center max-w-3xl mx-auto space-y-3 pt-6">
            <h2 className="text-xs font-mono font-bold tracking-widest text-blue-600 dark:text-blue-500 uppercase">
              Testimonials & Success Stories
            </h2>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
              Engineers Who Cracked Tier-1 Offers
            </p>
            <p className="text-base text-neutral-600 dark:text-neutral-400">
              Read real stories from students who used TechPrep AI to land top engineering packages.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4 text-left">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${t.avatarClass}`}>
                    {t.initials}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-neutral-900 dark:text-white">{t.name}</div>
                    <div className="text-xs text-neutral-500">{t.college}</div>
                  </div>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">{t.quote}</p>
                <div className="pt-2 flex items-center justify-between border-t border-neutral-200 dark:border-neutral-800 text-xs font-mono">
                  <span className="text-neutral-500">PLACED AT</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{t.company}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-12">
            <h2 className="text-xs font-mono font-bold tracking-widest text-blue-600 dark:text-blue-500 uppercase">
              Frequently Asked Questions
            </h2>
            <p className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">Everything You Need To Know</p>
          </div>

          <div className="space-y-4">
            {FAQS.map((f, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={f.id} className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <span className="font-semibold text-sm sm:text-base text-neutral-900 dark:text-white">{f.question}</span>
                    <svg
                      className={`w-5 h-5 text-neutral-400 shrink-0 ml-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed border-t border-neutral-100 dark:border-neutral-800/60 pt-3 text-left">
                      {f.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="contact" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <h2 className="text-xs font-mono font-bold tracking-widest text-blue-600 dark:text-blue-500 uppercase">
              Contact Us & Support
            </h2>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
              Get In Touch With The TechPrep AI Team
            </p>
            <p className="text-base text-neutral-600 dark:text-neutral-400">
              Have questions about student access, college campus partnerships, or platform features? We're here to help.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
                <div className="flex items-center space-x-3 text-blue-600 dark:text-blue-500">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="font-bold text-sm text-neutral-900 dark:text-white">Student & General Support</span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Reach our support team for platform help, feature requests, or technical assistance.
                </p>
                <a href="mailto:support@techprep.ai" className="inline-block text-xs font-mono text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  support@techprep.ai →
                </a>
              </div>

              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
                <div className="flex items-center space-x-3 text-emerald-600 dark:text-emerald-500">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span className="font-bold text-sm text-neutral-900 dark:text-white">College TPO & Campus Partners</span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Bring TechPrep AI to your engineering college or placement office with custom student analytics.
                </p>
                <a href="mailto:tpo@techprep.ai" className="inline-block text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
                  tpo@techprep.ai →
                </a>
              </div>

              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
                <div className="flex items-center space-x-3 text-purple-600 dark:text-purple-500">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                  </svg>
                  <span className="font-bold text-sm text-neutral-900 dark:text-white">Developer Community</span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Join 50,000+ engineers discussing daily DSA problems, system design, and placement experiences.
                </p>
                <button
                  type="button"
                  onClick={() => showToast('Connecting to TechPrep AI community channels...', 'info')}
                  className="inline-block text-xs font-mono text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                >
                  discord.gg/techprep-ai →
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-xl space-y-6 text-left">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Send Us A Message</h3>
                  <p className="text-xs text-neutral-500 mt-1">Fill out the form below and our team will get back to you within 24 hours.</p>
                </div>

                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-neutral-700 dark:text-neutral-300 font-medium mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Aarav Sharma"
                        className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-700 dark:text-neutral-300 font-medium mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="student@college.edu"
                        className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-neutral-700 dark:text-neutral-300 font-medium mb-1">Inquiry Type</label>
                    <select
                      value={contactForm.type}
                      onChange={(e) => setContactForm((p) => ({ ...p, type: e.target.value }))}
                      className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="student">Student Account / Free Trial</option>
                      <option value="tpo">College Placement Officer (TPO)</option>
                      <option value="recruiter">Corporate Recruiter</option>
                      <option value="support">Technical Support</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-700 dark:text-neutral-300 font-medium mb-1">Message</label>
                    <textarea
                      rows="4"
                      required
                      value={contactForm.message}
                      onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                      placeholder="How can we help your placement prep..."
                      className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold text-xs hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-sm"
                  >
                    Send Message &amp; Get Started
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
